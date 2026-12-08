import { MeshPhysicalMaterial, type MeshPhysicalMaterialParameters, ShaderChunk } from 'three';

/**
 * The case's acrylic, which reads the card through three's transmission
 * buffer: the card is only ever seen through this material.
 *
 * Stock three blurs that view twice. It picks a mip level from the
 * roughness (`log2(buffer width) × roughness`), and three floors roughness
 * at 0.0525, so even a perfectly clear case read the buffer about 0.6 of a
 * mip down. It then filters with a cubic B-spline, which softens even at
 * mip 0. Both are right for frosted glass and wrong for a clear case over
 * fine print, where they turned the card's type soft, worst on 1x screens.
 *
 * So the view through the case is one bilinear read of the full-resolution
 * buffer. Roughness (and the scratch map) still shapes the case's own
 * reflections and highlights, just not the card behind it.
 */
const BICUBIC_TRANSMISSION_READ =
  'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );';
const SHARP_TRANSMISSION_READ = 'return textureLod( transmissionSamplerMap, fragCoord.xy, 0.0 );';

/** Three's transmission chunk with the sharp read; throws if three changes the line. */
export const sharpTransmissionChunk = (chunk = ShaderChunk.transmission_pars_fragment) => {
  if (!chunk.includes(BICUBIC_TRANSMISSION_READ)) {
    throw new Error('three changed getTransmissionSample: update acrylicMaterial.ts');
  }
  return chunk.replace(BICUBIC_TRANSMISSION_READ, SHARP_TRANSMISSION_READ);
};

export const createAcrylicMaterial = (parameters: MeshPhysicalMaterialParameters) => {
  const material = new MeshPhysicalMaterial(parameters);
  const chunk = sharpTransmissionChunk();
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <transmission_pars_fragment>',
      chunk
    );
  };
  material.customProgramCacheKey = () => 'athlete-card-acrylic';
  return material;
};
