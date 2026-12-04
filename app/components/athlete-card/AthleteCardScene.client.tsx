import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Color, MathUtils, NeutralToneMapping, type PerspectiveCamera, type Texture } from 'three';

import type { AthleteCardContent } from '~/content/athlete-cards';

import { CardSlab } from './CardSlab';
import { SLAB } from './dimensions';
import { Studio } from './Studio';
import { type CardTextures, createCardTextures, whenCardFontsReady } from './textures';

/**
 * The WebGL scene, loaded only in the browser (`AthleteCard` lazy-imports
 * this module, and the `.client` suffix empties it on the server), so three
 * and R3F never reach the server bundle or any page without a card.
 *
 * The camera and the lights stay fixed; only the card group turns.
 */

/** A pleasing three-quarter rest angle (x, y, z radians). */
const REST_ROTATION: [number, number, number] = [0.08, -0.42, 0.015];
/** Room around the slab: its turn, the floor shadow. */
const FRAME_MARGIN = 1.28;
const FOV = 26;

/** Pulls the camera back until the whole slab fits, whatever the stage's aspect. */
const FitCamera = () => {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const width = useThree((state) => state.size.width);
  const height = useThree((state) => state.size.height);

  useLayoutEffect(() => {
    const tanHalf = Math.tan(MathUtils.degToRad(camera.fov / 2));
    const aspect = width / Math.max(height, 1);
    const distance = Math.max(
      (SLAB.height * FRAME_MARGIN) / 2 / tanHalf,
      (SLAB.width * FRAME_MARGIN) / 2 / (tanHalf * aspect)
    );
    // Slightly above centre, so the floor shadow reads as a floor.
    camera.position.set(0, distance * 0.06, distance);
    camera.lookAt(0, -0.5, 0);
    camera.updateProjectionMatrix();
  }, [camera, width, height]);

  return null;
};

/** Draws the card's textures once its fonts load; disposes them on unmount. */
const useCardTextures = (card: AthleteCardContent) => {
  const gl = useThree((state) => state.gl);
  const [textures, setTextures] = useState<CardTextures | null>(null);

  useEffect(() => {
    let isCancelled = false;
    let created: CardTextures | null = null;
    void whenCardFontsReady().then(() => {
      if (isCancelled) return;
      created = createCardTextures(card, {
        anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()),
      });
      setTextures(created);
    });
    return () => {
      isCancelled = true;
      created?.dispose();
    };
  }, [card, gl]);

  return textures;
};

const SceneContents = ({
  card,
  backdrop,
  onReady,
}: {
  card: AthleteCardContent;
  backdrop: string;
  onReady: () => void;
}) => {
  const textures = useCardTextures(card);

  useEffect(() => {
    if (!textures) return;
    // One frame after the meshes mount, so the fallback never flashes an empty stage.
    const frame = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(frame);
  }, [textures, onReady]);

  return (
    <>
      <Backdrop color={backdrop} glow={textures?.backdropGlow ?? null} />
      <Studio floorGlow={textures?.floorGlow ?? null} />
      <FitCamera />
      {textures && (
        <group rotation={REST_ROTATION}>
          <CardSlab textures={textures} />
        </group>
      )}
    </>
  );
};

/**
 * The linear colour that PBR Neutral tone-maps to `target`. The curve has a
 * toe that subtracts an offset (driven by the darkest channel) from every
 * channel; below the knee that toe is `6.25·m²`, so it inverts exactly. Only
 * the dark ground needs this, and it stays far below the highlight knee.
 */
const untoneNeutral = (target: string) => {
  const color = new Color(target);
  const toeOut = Math.min(color.r, color.g, color.b);
  const toeIn = Math.min(Math.sqrt(toeOut / 6.25), 0.08);
  const offset = toeIn - 6.25 * toeIn * toeIn;
  return new Color(color.r + offset, color.g + offset, color.b + offset);
};

/**
 * An opaque wall behind the slab. Three's transmission pass refracts only
 * meshes, never the clear colour, so without it the acrylic refracts black.
 * The wall is tone-mapped like the light that passes through the acrylic
 * (otherwise the case reads darker than the ground behind it) and is fed
 * the colour that comes out of the curve as the ground token, so the stage
 * still meets the page without a seam.
 */
const Backdrop = ({ color, glow }: { color: string; glow: Texture | null }) => (
  <>
    <mesh position-z={-30}>
      <planeGeometry args={[400, 400]} />
      <meshBasicMaterial color={untoneNeutral(color)} />
    </mesh>
    {/* A soft light behind the slab: acrylic over a flat dark ground shows
        nothing, so its thickness and bevels only read against a gradient. */}
    {glow && (
      <mesh position={[0, 1, -29.9]}>
        <planeGeometry args={[70, 70]} />
        <meshBasicMaterial map={glow} transparent depthWrite={false} />
      </mesh>
    )}
  </>
);

export type AthleteCardSceneProps = {
  card: AthleteCardContent;
  /** False while the stage is offscreen or the tab hidden: rendering pauses. */
  isActive: boolean;
  onReady: () => void;
};

export const AthleteCardScene = ({ card, isActive, onReady }: AthleteCardSceneProps) => {
  // The stage ground: the night field token, so the canvas meets the page seamlessly.
  const backdrop = useMemo(
    () =>
      getComputedStyle(document.documentElement).getPropertyValue('--color-field-night').trim() ||
      '#0f1518',
    []
  );

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={isActive ? 'always' : 'never'}
      camera={{ fov: FOV, near: 1, far: 200, position: [0, 0, 40] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        // Khronos PBR Neutral rather than ACES/AgX: built for product renders,
        // it keeps the label's brand colours true instead of shifting their
        // hue. Output stays sRGB (the R3F default).
        gl.toneMapping = NeutralToneMapping;
      }}
    >
      <color attach="background" args={[backdrop]} />
      <SceneContents card={card} backdrop={backdrop} onReady={onReady} />
    </Canvas>
  );
};
