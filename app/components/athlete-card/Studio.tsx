import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import { DoubleSide, type Texture } from 'three';

import { SLAB } from './dimensions';

const FLOOR_Y = -SLAB.height / 2 - 0.9;

/**
 * A softbox studio built from Lightformers, so no HDRI is downloaded: a wide
 * key overhead, two tall strip lights for the edges, a low fill, a rim
 * ring behind and a dim front-left sheen panel. The environment renders once (`frames={1}`) and never moves;
 * the card turns through it, which is what slides the reflections across the
 * acrylic. The low-quality path halves the contact shadow's resolution.
 */
export const Studio = ({
  floorGlow,
  isLowQuality,
}: {
  floorGlow: Texture | null;
  isLowQuality: boolean;
}) => (
  <>
    <Environment resolution={256} frames={1}>
      <Lightformer form="rect" intensity={4} position={[0, 9, 7]} scale={[16, 5, 1]} />
      <Lightformer form="rect" intensity={2.6} position={[-10, 2, 5]} scale={[3, 18, 1]} />
      <Lightformer form="rect" intensity={1.8} position={[10, -1, 4]} scale={[2, 18, 1]} />
      <Lightformer form="rect" intensity={0.7} position={[0, -8, 9]} scale={[18, 2, 1]} />
      <Lightformer form="ring" intensity={1.2} position={[0, 3, -12]} scale={9} />
      {/* A big, dim fill front-left: at the rest angle its reflection lays a
          faint sheen across the acrylic face, which is what reads as glass. */}
      <Lightformer form="rect" intensity={0.35} position={[-11, 1, 10]} scale={[12, 16, 1]} />
    </Environment>
    <directionalLight position={[-4, 7, 9]} intensity={0.5} />
    {floorGlow && <FloorGlow texture={floorGlow} />}
    <ContactShadows
      position={[0, FLOOR_Y + 0.01, 0]}
      scale={18}
      far={7}
      blur={2.6}
      opacity={0.75}
      resolution={isLowQuality ? 256 : 512}
    />
  </>
);

/** A soft pool of light on the floor for the contact shadow to fall on. */
const FloorGlow = ({ texture }: { texture: Texture }) => (
  <mesh position={[0, FLOOR_Y, 0]} rotation-x={-Math.PI / 2}>
    <planeGeometry args={[22, 22]} />
    <meshBasicMaterial
      map={texture}
      transparent
      depthWrite={false}
      toneMapped={false}
      side={DoubleSide}
    />
  </mesh>
);
