import { Euler, Quaternion, Vector3 } from 'three';

/**
 * The card's rotation math, kept pure so it can be tested without WebGL.
 * Orientation is a quaternion and every turn is applied in world space
 * (premultiplied), so a drag always turns the card the way the finger moves,
 * whatever its current orientation, and nothing can gimbal-lock.
 */

/** How far a one-pixel drag turns the card. */
const DRAG_RADIANS_PER_PX = 0.0085;
/** Spin decay rate (1/s): a hard flick (~18 rad/s) still carries past a full turn. */
const SPIN_DAMPING = 2.4;
/** Below this the spin counts as stopped (rad/s). */
const SPIN_EPSILON = 0.001;
/** Above this a release is a flick (rad/s). */
export const MAX_SPIN = 26;
/**
 * The idle turntable's speed (rad/s): one full turn about every 16 s.
 * Negative, so the front swings to the viewer's left.
 */
export const IDLE_SPIN = -(2 * Math.PI) / 16;

const Y_AXIS = new Vector3(0, 1, 0);
const FRONT = new Vector3(0, 0, 1);
/** Scratch objects for the per-frame helpers, so a frame allocates nothing. */
const step = new Quaternion();
const axis = new Vector3();

/**
 * The rest lean, in world space: the top tipped away from the viewer, so
 * whichever side shows is angled up. Applied after the turn, so the lean
 * doesn't flip when the back comes round.
 */
const TILT = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.08);
const UNTILT = TILT.clone().invert();
/** The axis the idle turntable spins about: the vertical, tipped back with the card. */
const SPIN_AXIS = Y_AXIS.clone().applyQuaternion(TILT);

/** The card upright at the rest lean, turned `heading` radians about the vertical. */
const tiltedAt = (heading: number) =>
  new Quaternion().setFromAxisAngle(Y_AXIS, heading).premultiply(TILT);

/** The pleasing three-quarter rest angle, front side. */
const REST_FRONT = tiltedAt(-0.42);
/** The same angle with the back showing. */
const REST_BACK = tiltedAt(Math.PI - 0.42);

export const restOrientation = (isFront: boolean) => (isFront ? REST_FRONT : REST_BACK).clone();

/** True while the printed front faces the camera (+z). */
export const isFrontFacing = (orientation: Quaternion) =>
  FRONT.clone().applyQuaternion(orientation).z >= 0;

/**
 * The card stood upright at the rest lean, still facing the way `orientation`
 * faces: what the idle turntable eases toward, so it turns cleanly about its
 * axis however the visitor left the card.
 */
export const uprightOrientation = (orientation: Quaternion) => {
  const front = FRONT.clone().applyQuaternion(orientation).applyQuaternion(UNTILT);
  return tiltedAt(Math.atan2(front.x, front.z));
};

/** Turns `orientation` about the turntable's axis by `radians` (in place). */
export const turnAboutSpinAxis = (orientation: Quaternion, radians: number) =>
  orientation.premultiply(step.setFromAxisAngle(SPIN_AXIS, radians)).normalize();

/**
 * The world-space turn for a pointer drag of (dx, dy) screen pixels: about
 * the axis perpendicular to the drag, by an angle proportional to its length.
 */
export const dragRotation = (dx: number, dy: number, radiansPerPx = DRAG_RADIANS_PER_PX) => {
  const length = Math.hypot(dx, dy);
  if (length === 0) return new Quaternion();
  return new Quaternion().setFromAxisAngle(
    new Vector3(dy / length, dx / length, 0),
    length * radiansPerPx
  );
};

/** Angular velocity (rad/s, world space) of a drag sample of (dx, dy) over `dt` seconds. */
export const dragVelocity = (
  dx: number,
  dy: number,
  dt: number,
  radiansPerPx = DRAG_RADIANS_PER_PX
) => new Vector3(dy, dx, 0).multiplyScalar(radiansPerPx / Math.max(dt, 1 / 240));

/** Advances `orientation` by angular velocity `omega` over `dt` seconds (in place). */
export const integrateSpin = (orientation: Quaternion, omega: Vector3, dt: number) => {
  const speed = omega.length();
  if (speed === 0) return orientation;
  step.setFromAxisAngle(axis.copy(omega).divideScalar(speed), speed * dt);
  return orientation.premultiply(step).normalize();
};

/** Exponential decay of the spin (in place); snaps to zero once it is negligible. */
export const dampAngularVelocity = (omega: Vector3, dt: number) => {
  omega.multiplyScalar(Math.exp(-SPIN_DAMPING * dt));
  if (omega.length() < SPIN_EPSILON) omega.set(0, 0, 0);
  return omega;
};

/**
 * The orientation `t` (0–1, already eased) of the way through a flip from
 * `start`: half a turn about the vertical axis, so the card turns over like
 * a card in the hand and stays upright.
 */
export const flipRotation = (start: Quaternion, t: number) =>
  new Quaternion().setFromAxisAngle(Y_AXIS, Math.PI * t).multiply(start);

/** The small lean toward a hovering cursor, from its position in -1…1 stage units. */
export const hoverTilt = (x: number, y: number) =>
  new Quaternion().setFromEuler(new Euler(-y * 0.12, x * 0.18, 0));

/** easeInOutCubic */
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
