import { MeshPhysicalMaterial, type Texture } from 'three';

/**
 * The glossy card front with a holo/refractor foil. Three's physical material
 * does the print and clearcoat; `onBeforeCompile` adds a view-dependent
 * rainbow sheen, limited to the white areas of `foilMask`.
 *
 * The sheen approximates a diffraction grating: its hue follows the half
 * vector between a fixed light and the view direction, plus the grazing
 * angle and a diagonal sweep across the card. All of that is in view space,
 * so it moves only when the card turns: the camera and lights stay fixed.
 */

const FOIL_UNIFORMS = /* glsl */ `
uniform sampler2D uFoilMask;
uniform float uFoilStrength;
`;

const FOIL_SHEEN = /* glsl */ `
{
  float foil = texture2D(uFoilMask, vMapUv).g;
  vec3 viewDir = normalize(vViewPosition);
  vec3 n = normalize(normal);
  float facing = clamp(dot(n, viewDir), 0.0, 1.0);
  vec3 halfDir = normalize(normalize(vec3(-0.35, 0.8, 0.5)) + viewDir);
  float glint = max(dot(halfDir, n), 0.0);
  float phase = glint * 2.6 + (1.0 - facing) * 3.4 + vMapUv.x * 1.1 + vMapUv.y * 1.9;
  vec3 rainbow = 0.5 + 0.5 * cos(6.28318 * (phase + vec3(0.0, 0.33, 0.67)));
  float sheen = 0.1 + pow(1.0 - facing, 1.4) * 0.55 + pow(glint, 28.0) * 0.9;
  outgoingLight += rainbow * foil * sheen * uFoilStrength;
}
#include <opaque_fragment>
`;

export const createFoilMaterial = ({ map, foilMask }: { map: Texture; foilMask: Texture }) => {
  const material = new MeshPhysicalMaterial({
    map,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uFoilMask = { value: foilMask };
    shader.uniforms.uFoilStrength = { value: 0.85 };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FOIL_UNIFORMS}`)
      .replace('#include <opaque_fragment>', FOIL_SHEEN);
  };
  material.customProgramCacheKey = () => 'athlete-card-foil';
  return material;
};
