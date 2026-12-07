import { useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, type RefObject, useEffect, useRef } from 'react';
import { Euler, type Group, MathUtils, Quaternion, Vector3 } from 'three';

import {
  dampAngularVelocity,
  dragRotation,
  dragVelocity,
  easeInOut,
  flipRotation,
  hoverTilt,
  IDLE_SPIN,
  integrateSpin,
  MAX_SPIN,
  restOrientation,
  turnAboutSpinAxis,
  uprightOrientation,
} from './trackball';

/** What the stage's keyboard handler can do to the card. */
export type CardControlsApi = {
  /** Turns the card as a drag of (dx, dy) screen pixels would. */
  nudge: (dx: number, dy: number) => void;
  flip: () => void;
};

/** The idle turntable and sway fade in this long after the last input. */
const IDLE_DELAY_MS = 1200;
const FLIP_MS = 750;
/** Two taps this close in time and space are a double-tap. */
const DOUBLE_TAP = { ms: 320, px: 28 };
/** A press that moves less than this and lifts within TAP_MS is a tap, not a drag. */
const TAP = { px: 8, ms: 260 };
/** A release after the pointer rested this long carries no momentum. */
const RELEASE_STILL_MS = 90;
const ZOOM = { min: 0.85, max: 1.4 };

type Pointer = { x: number; y: number; type: string };

/** Frame-rate independent exponential approach: the share of the gap to close this frame. */
const approach = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/**
 * Turns the card group in response to the pointer, the wheel and the
 * keyboard; the camera and lights never move. Listens on the canvas
 * element itself, so nothing outside the stage is captured: the canvas
 * carries `touch-action: none`, and the wheel only zooms while the pointer
 * is over a card the visitor has touched (or on a trackpad pinch, which
 * arrives as a ctrl-wheel), so the page still scrolls past it.
 *
 * - Drag: a quaternion trackball, so it never gimbal-locks; a flick keeps
 *   spinning and damps down (`trackball.ts`).
 * - Double-click / double-tap: an eased half turn to the other side.
 * - Pinch / wheel: zoom within a tight range.
 * - Mouse hover: a slight lean toward the cursor, so the foil plays.
 * - Idle: once nothing holds it, the card stands back upright, angled up,
 *   and turns slowly about its vertical axis (`IDLE_SPIN`), with a gentle sway. It
 *   fades in after `IDLE_DELAY_MS` and stops the moment it's grabbed;
 *   a hovering mouse doesn't stop it.
 *
 * With `isReducedMotion` there is no turntable, sway or momentum, and a flip
 * swaps sides through `onCrossfade` (the stage fades it) instead of turning.
 */
export const CardRig = ({
  children,
  apiRef,
  isReducedMotion,
  onCrossfade,
}: {
  children: ReactNode;
  apiRef: RefObject<CardControlsApi | null>;
  isReducedMotion: boolean;
  onCrossfade: (swap: () => void) => void;
}) => {
  const group = useRef<Group>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);

  // Everything per-frame lives in one mutable object: no React state, no re-renders.
  const rig = useRef({
    orientation: restOrientation(true),
    omega: new Vector3(),
    pointers: new Map<number, Pointer>(),
    isEngaged: false,
    lastInput: 0,
    lastMove: 0,
    press: { x: 0, y: 0, time: 0, travel: 0 },
    lastTap: { x: 0, y: 0, time: -Infinity },
    pinch: { distance: 0, zoom: 1 },
    flip: null as { from: Quaternion; start: number } | null,
    hover: new Quaternion(),
    hoverTarget: new Quaternion(),
    sway: new Quaternion(),
    idleBlend: 0,
    zoom: 1,
  });
  const motion = useRef({ isReducedMotion, onCrossfade });
  motion.current = { isReducedMotion, onCrossfade };

  useEffect(() => {
    const state = rig.current;
    const element = gl.domElement;
    const now = () => performance.now();

    const flip = () => {
      state.omega.set(0, 0, 0);
      state.lastInput = now();
      if (motion.current.isReducedMotion) {
        motion.current.onCrossfade(() => {
          state.orientation.copy(flipRotation(state.orientation, 1));
          state.flip = null;
        });
        return;
      }
      state.flip = { from: state.orientation.clone(), start: now() };
    };

    const nudge = (dx: number, dy: number) => {
      state.lastInput = now();
      state.flip = null;
      if (motion.current.isReducedMotion) {
        state.orientation.premultiply(dragRotation(dx, dy)).normalize();
      } else {
        state.omega.add(dragVelocity(dx, dy, 0.25));
      }
    };

    apiRef.current = { flip, nudge };

    const pinchDistance = () => {
      const [a, b] = [...state.pointers.values()];
      return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
    };

    const onPointerDown = (event: PointerEvent) => {
      element.setPointerCapture(event.pointerId);
      state.pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
        type: event.pointerType,
      });
      state.isEngaged = true;
      state.lastInput = now();
      state.lastMove = now();
      state.omega.set(0, 0, 0);
      // Grabbing the card mid-flip stops it where it is.
      state.flip = null;
      if (state.pointers.size === 1) {
        state.press = { x: event.clientX, y: event.clientY, time: now(), travel: 0 };
      } else if (state.pointers.size === 2) {
        state.pinch = { distance: pinchDistance(), zoom: state.zoom };
        state.press.travel = Infinity; // a pinch is never a tap
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      const pointer = state.pointers.get(event.pointerId);
      if (!pointer) {
        if (event.pointerType === 'mouse') {
          const rect = element.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          const y = 1 - ((event.clientY - rect.top) / rect.height) * 2; // up is +
          state.hoverTarget.copy(hoverTilt(x, y));
        }
        return;
      }
      const dx = event.clientX - pointer.x;
      const dy = event.clientY - pointer.y;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const time = now();
      const dt = (time - state.lastMove) / 1000;
      state.lastMove = time;
      state.lastInput = time;

      if (state.pointers.size >= 2) {
        if (state.pinch.distance > 0) {
          state.zoom = MathUtils.clamp(
            (state.pinch.zoom * pinchDistance()) / state.pinch.distance,
            ZOOM.min,
            ZOOM.max
          );
        }
        return;
      }
      state.press.travel += Math.hypot(dx, dy);
      state.hoverTarget.identity();
      state.orientation.premultiply(dragRotation(dx, dy)).normalize();
      // Smooth the velocity estimate over the last few samples.
      state.omega.lerp(dragVelocity(dx, dy, dt), 0.6);
    };

    const onPointerUp = (event: PointerEvent) => {
      if (!state.pointers.delete(event.pointerId)) return;
      const time = now();
      state.lastInput = time;
      const remaining = [...state.pointers.values()][0];
      if (remaining) {
        // Back from a pinch to one finger: keep turning from here, no fling.
        state.omega.set(0, 0, 0);
        state.lastMove = time;
        return;
      }

      const isTap = state.press.travel < TAP.px && time - state.press.time < TAP.ms;
      if (isTap) {
        state.omega.set(0, 0, 0);
        const { lastTap } = state;
        const isDouble =
          time - lastTap.time < DOUBLE_TAP.ms &&
          Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < DOUBLE_TAP.px;
        state.lastTap = isDouble
          ? { x: 0, y: 0, time: -Infinity }
          : { x: event.clientX, y: event.clientY, time };
        if (isDouble) flip();
        return;
      }

      const isFling =
        !motion.current.isReducedMotion &&
        event.type === 'pointerup' &&
        time - state.lastMove < RELEASE_STILL_MS;
      if (isFling) {
        if (state.omega.length() > MAX_SPIN) state.omega.setLength(MAX_SPIN);
      } else {
        state.omega.set(0, 0, 0);
      }
    };

    const onPointerLeave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') state.hoverTarget.identity();
      if (state.pointers.size === 0) state.isEngaged = false;
    };

    const onWheel = (event: WheelEvent) => {
      // A trackpad pinch arrives as ctrl-wheel; a plain wheel zooms only a
      // card the visitor has grabbed, so scrolling past the stage still scrolls.
      if (!event.ctrlKey && !state.isEngaged) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      const rate = event.ctrlKey ? 0.01 : 0.0015;
      state.zoom = MathUtils.clamp(state.zoom * Math.exp(-delta * rate), ZOOM.min, ZOOM.max);
      state.lastInput = now();
    };

    const onContextMenu = (event: Event) => event.preventDefault();

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', onPointerUp);
    element.addEventListener('pointercancel', onPointerUp);
    element.addEventListener('pointerleave', onPointerLeave);
    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('contextmenu', onContextMenu);
    return () => {
      apiRef.current = null;
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', onPointerUp);
      element.removeEventListener('pointercancel', onPointerUp);
      element.removeEventListener('pointerleave', onPointerLeave);
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('contextmenu', onContextMenu);
    };
  }, [gl, apiRef]);

  const swayEuler = useRef(new Euler());

  useFrame(({ clock }, delta) => {
    const state = rig.current;
    const target = group.current;
    if (!target) return;
    // A paused stage resumes with one long frame; never integrate across it.
    const dt = Math.min(delta, 1 / 20);
    const time = performance.now();
    const { isReducedMotion: isReduced } = motion.current;
    const isHeld = state.pointers.size > 0;
    const idleFor = time - state.lastInput;

    if (state.flip) {
      const t = Math.min((time - state.flip.start) / FLIP_MS, 1);
      state.orientation.copy(flipRotation(state.flip.from, easeInOut(t)));
      if (t === 1) {
        state.flip = null;
        state.lastInput = time;
      }
    } else if (!isHeld && state.omega.lengthSq() > 0) {
      integrateSpin(state.orientation, state.omega, dt);
      dampAngularVelocity(state.omega, dt);
    }

    // Idle turntable and sway: fade in once the card is left alone (a fling
    // spins down first), out the moment it's touched.
    const isSettled = !isHeld && !state.flip && state.omega.lengthSq() === 0;
    const idleTarget = !isReduced && isSettled && idleFor > IDLE_DELAY_MS ? 1 : 0;
    state.idleBlend += (idleTarget - state.idleBlend) * approach(idleTarget ? 0.8 : 6, dt);
    const blend = state.idleBlend;
    if (isSettled && blend > 1e-3) {
      // Stand it back up wherever it was left, then turn it about its axis.
      state.orientation.slerp(uprightOrientation(state.orientation), approach(1.8, dt) * blend);
      turnAboutSpinAxis(state.orientation, IDLE_SPIN * blend * dt);
    }
    const t = clock.elapsedTime;
    swayEuler.current.set(
      Math.sin(t * 0.7) * 0.03 * blend,
      Math.sin(t * 0.5 + 1) * 0.05 * blend,
      Math.sin(t * 0.4) * 0.01 * blend
    );
    state.sway.setFromEuler(swayEuler.current);
    target.position.y = Math.sin(t * 0.8) * 0.08 * blend;

    state.hover.slerp(state.hoverTarget, approach(6, dt));
    target.quaternion.copy(state.hover).multiply(state.sway).multiply(state.orientation);

    if (Math.abs(camera.zoom - state.zoom) > 1e-4) {
      camera.zoom += (state.zoom - camera.zoom) * approach(10, dt);
      camera.updateProjectionMatrix();
    }
  });

  return <group ref={group}>{children}</group>;
};
