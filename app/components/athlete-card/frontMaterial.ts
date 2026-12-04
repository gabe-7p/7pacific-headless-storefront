import { MeshPhysicalMaterial } from 'three';

import { CARD } from './dimensions';
import type { FrontLayers } from './textures';

/**
 * The card front: a glossy, clearcoated print whose art is four layers at
 * different depths under the surface, plus a holo/refractor foil.
 *
 * Parallax: each layer is sampled where the view ray would meet it if it
 * sat `LAYER_DEPTH` below the face, so the background slides furthest as the
 * card turns, the athlete less, the FX less again, and the type, printed on
 * the surface, not at all. The depths are exaggerated (a real card is
 * 0.4 mm thick) because a true depth would read as flat. The deeper layers
 * are drawn a little oversized so their edges never slide into view.
 *
 * Comic treatment (`procedural` art only): posterize, halftone shadows and
 * ink contours on the athlete cutout, and colour misregistration on the
 * background, never on the athlete.
 *
 * Foil: a view-dependent rainbow sheen, limited to the white of the foil
 * mask. It approximates a diffraction grating: the hue follows the half
 * vector between a fixed light and the view, the grazing angle and a
 * diagonal sweep. All in view space, so it moves only when the card turns.
 */

/**
 * How much of the printed art the card faces add as their own light, on top
 * of the studio's. The softboxes leave most of the face in shade, so the
 * print read dark; this lifts it evenly without touching the stage or the
 * case. The card back (`CardSlab`) takes the same lift.
 */
export const CARD_ART_LIFT = 0.22;

/** How far below the face each layer sits, in scene units (cm). */
const LAYER_DEPTH = { background: 0.22, athlete: 0.09, fx: 0.035 };
/** How much larger than the face each layer is drawn, so its edge stays hidden. */
const LAYER_OVERSCALE = { background: 1.1, athlete: 1.035, fx: 1.015 };

const UNIFORMS = /* glsl */ `
uniform sampler2D uAthlete;
uniform sampler2D uFx;
uniform sampler2D uType;
uniform sampler2D uFoilMask;
uniform float uFoilStrength;
uniform float uComic;
uniform float uAthleteShift;
uniform vec2 uCardSize;
uniform float uArtLift;
varying vec3 vParallaxView;
vec3 cardArt;

vec2 layerUv(vec2 uv, vec2 shift, float depth, float overscale) {
  return (uv - 0.5) / overscale + 0.5 + shift * depth / overscale;
}

float cardLuma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

vec3 posterize(vec3 linear, float steps) {
  vec3 display = pow(max(linear, 0.0), vec3(1.0 / 2.2));
  display = floor(display * steps + 0.5) / steps;
  return pow(display, vec3(2.2));
}

/** 1 inside a halftone dot: dots on a 45° grid, bigger where it's darker. */
float halftone(vec2 uv, float darkness, float cells) {
  vec2 grid = vec2(uv.x * cells, uv.y * cells * uCardSize.y / uCardSize.x);
  grid = mat2(0.7071, -0.7071, 0.7071, 0.7071) * grid;
  float radius = sqrt(darkness) * 0.62;
  return 1.0 - smoothstep(radius - 0.08, radius + 0.08, length(fract(grid) - 0.5));
}
`;

const COMPOSITE = /* glsl */ `
{
  vec3 view = normalize(vParallaxView);
  // The view ray's slope across the face, capped so grazing angles don't tear.
  vec2 shift = -view.xy / max(view.z, 0.6) / uCardSize;

  vec2 uvBg = layerUv(vMapUv, shift, ${LAYER_DEPTH.background}, ${LAYER_OVERSCALE.background});
  // Sampling higher up the image draws the athlete lower on the card.
  vec2 uvAthlete = layerUv(vMapUv, shift, ${LAYER_DEPTH.athlete}, ${LAYER_OVERSCALE.athlete})
    + vec2(0.0, uAthleteShift);
  vec2 uvFx = layerUv(vMapUv, shift, ${LAYER_DEPTH.fx}, ${LAYER_OVERSCALE.fx});

  vec3 art;
  vec4 athlete = texture2D(uAthlete, uvAthlete);
  if (uComic > 0.5) {
    // Misregistered plates on the background only.
    vec2 slip = vec2(0.0035, 0.0018);
    art = vec3(
      texture2D(map, uvBg + slip).r,
      texture2D(map, uvBg).g,
      texture2D(map, uvBg - slip).b
    );

    // Ink contours from the cutout's alpha and tone edges.
    vec2 texel = vec2(2.5 / 1200.0, 2.5 / 1680.0);
    vec4 l = texture2D(uAthlete, uvAthlete - vec2(texel.x, 0.0));
    vec4 r = texture2D(uAthlete, uvAthlete + vec2(texel.x, 0.0));
    vec4 d = texture2D(uAthlete, uvAthlete - vec2(0.0, texel.y));
    vec4 u = texture2D(uAthlete, uvAthlete + vec2(0.0, texel.y));
    float alphaEdge = abs(r.a - l.a) + abs(u.a - d.a);
    float toneEdge = (abs(cardLuma(r.rgb) - cardLuma(l.rgb)) + abs(cardLuma(u.rgb) - cardLuma(d.rgb))) * athlete.a;
    float ink = clamp(alphaEdge * 1.4 + smoothstep(0.08, 0.2, toneEdge), 0.0, 1.0);

    vec3 tone = posterize(athlete.rgb, 5.0);
    float darkness = 1.0 - pow(cardLuma(athlete.rgb), 1.0 / 2.2);
    tone *= 1.0 - halftone(uvAthlete, smoothstep(0.35, 0.95, darkness), 95.0) * 0.6;
    tone = mix(tone, vec3(0.004), ink);
    art = mix(art, tone, max(athlete.a, ink));
  } else {
    art = texture2D(map, uvBg).rgb;
    art = mix(art, athlete.rgb, athlete.a);
  }
  vec4 fx = texture2D(uFx, uvFx);
  art = mix(art, fx.rgb, fx.a);
  vec4 type = texture2D(uType, vMapUv);
  art = mix(art, type.rgb, type.a);
  cardArt = art;
  diffuseColor.rgb *= art;
}
`;

const SHEEN = /* glsl */ `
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
  outgoingLight += cardArt * uArtLift;
}
#include <opaque_fragment>
`;

export const createFrontMaterial = (layers: FrontLayers) => {
  const material = new MeshPhysicalMaterial({
    // The background rides in `map`, which also gives the shader its UVs.
    map: layers.background,
    roughness: 0.34,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uAthlete: { value: layers.athlete },
      uFx: { value: layers.fx },
      uType: { value: layers.type },
      uFoilMask: { value: layers.foilMask },
      uFoilStrength: { value: 0.85 },
      uArtLift: { value: CARD_ART_LIFT },
      uComic: { value: layers.isComic ? 1 : 0 },
      uAthleteShift: { value: layers.athleteShift },
      uCardSize: { value: [CARD.width, CARD.height] },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vParallaxView;')
      .replace(
        '#include <project_vertex>',
        // The camera in the face's own space: its x/y are the face's u/v axes.
        '#include <project_vertex>\nvParallaxView = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz - transformed;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${UNIFORMS}`)
      .replace('#include <map_fragment>', COMPOSITE)
      .replace('#include <opaque_fragment>', SHEEN);
  };
  material.customProgramCacheKey = () => 'athlete-card-front';
  return material;
};
