import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshStandardMaterial } from 'three';

import { createAcrylicMaterial } from './acrylicMaterial';
import { CARD, CARD_CENTER_Y, SLAB } from './dimensions';
import { CARD_ART_LIFT, createFrontMaterial } from './frontMaterial';
import { bevelledBlock, roundedBlock, roundedFace, roundedFrame } from './geometry';
import type { CardTextures } from './textures';

/**
 * Physical colours that aren't brand tokens: what the materials are made of.
 * Uncoated cardstock is a neutral off-white; acrylic carries the faintest
 * blue-green cast through its thickness; the weld seam and well rims are
 * the slightly frosted edges a moulded case shows.
 */
const CARDSTOCK = '#e4e3df';
const ACRYLIC_TINT = '#e6f0ef';
const SEAM = '#6a7074';
const RIM = '#b4babd';

/** Keeps the card faces just proud of the stock so they never z-fight it. */
const FACE_OFFSET = 0.0006;

const createGeometries = () => ({
  cardFace: roundedFace(CARD.width, CARD.height, CARD.radius),
  cardStock: roundedBlock(CARD.width, CARD.height, CARD.radius, CARD.thickness),
  slab: bevelledBlock(SLAB.width, SLAB.height, SLAB.radius, SLAB.depth, SLAB.bevel),
  // The weld line: a thin band standing a hair proud of the case's sides.
  seam: roundedFrame(SLAB.width + 0.006, SLAB.height + 0.006, SLAB.radius + 0.003, 0.14, 0.014),
  wellRim: roundedFrame(
    SLAB.well.width + 0.08,
    SLAB.well.height + 0.08,
    CARD.radius + 0.04,
    0.04,
    0.12
  ),
  labelRim: roundedFrame(SLAB.label.width + 0.08, SLAB.label.height + 0.08, 0.12, 0.04, 0.12),
  labelFace: roundedFace(SLAB.label.width, SLAB.label.height, 0.08),
});

const createMaterials = (textures: CardTextures) => ({
  acrylic: createAcrylicMaterial({
    color: '#ffffff',
    transmission: 1,
    ior: 1.49,
    thickness: SLAB.depth,
    // The scratch map scales this: ~0.02 on clean acrylic, up to 0.08 on a
    // scratch. It shapes the case's highlights only: the view through to the
    // card stays sharp at any roughness (`acrylicMaterial.ts`).
    roughness: 0.08,
    roughnessMap: textures.scratches,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    attenuationColor: ACRYLIC_TINT,
    attenuationDistance: 40,
    specularIntensity: 1,
  }),
  cardFront: createFrontMaterial(textures.front),
  // Card backs are satin: no clearcoat, a broad soft highlight.
  cardBack: new MeshStandardMaterial({
    map: textures.back,
    roughness: 0.62,
    emissive: '#ffffff',
    emissiveMap: textures.back,
    emissiveIntensity: CARD_ART_LIFT,
  }),
  cardStock: new MeshStandardMaterial({ color: CARDSTOCK, roughness: 0.9 }),
  labelFront: new MeshStandardMaterial({ map: textures.labelFront, roughness: 0.45 }),
  labelBack: new MeshStandardMaterial({ map: textures.labelBack, roughness: 0.45 }),
  seam: new MeshStandardMaterial({ color: SEAM, roughness: 0.4 }),
  rim: new MeshStandardMaterial({ color: RIM, roughness: 0.3, side: DoubleSide }),
});

/**
 * The card in its graded case. Everything inside the acrylic is opaque on
 * purpose: three's transmission samples the opaque pass, so opaque parts
 * refract through the case while transparent ones would vanish behind it.
 */
export const CardSlab = ({ textures }: { textures: CardTextures }) => {
  const geometries = useMemo(createGeometries, []);
  const materials = useMemo(() => createMaterials(textures), [textures]);

  useEffect(
    () => () => Object.values(geometries).forEach((geometry) => geometry.dispose()),
    [geometries]
  );
  useEffect(
    () => () => Object.values(materials).forEach((material) => material.dispose()),
    [materials]
  );

  const faceZ = CARD.thickness / 2 + FACE_OFFSET;

  return (
    <group>
      <mesh geometry={geometries.slab} material={materials.acrylic} />
      <mesh geometry={geometries.seam} material={materials.seam} />

      {/* Label window */}
      <group position-y={SLAB.label.centerY}>
        <mesh geometry={geometries.labelRim} material={materials.rim} />
        <mesh geometry={geometries.labelFace} material={materials.labelFront} position-z={0.012} />
        <mesh
          geometry={geometries.labelFace}
          material={materials.labelBack}
          position-z={-0.012}
          rotation-y={Math.PI}
        />
      </group>

      {/* Card well */}
      <group position-y={CARD_CENTER_Y}>
        <mesh geometry={geometries.wellRim} material={materials.rim} />
        <mesh geometry={geometries.cardStock} material={materials.cardStock} />
        <mesh geometry={geometries.cardFace} material={materials.cardFront} position-z={faceZ} />
        <mesh
          geometry={geometries.cardFace}
          material={materials.cardBack}
          position-z={-faceZ}
          rotation-y={Math.PI}
        />
      </group>
    </group>
  );
};
