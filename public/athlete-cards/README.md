# Athlete card assets (MVP)

Local assets for the 3D graded trading card at the top of an athlete's
signing page (`app/components/athlete-card/`). The MVP serves them from
here. Moving to Shopify Files later changes only the URLs the card config
builds (`athleteCardAssetUrl` in `app/lib/urls.ts`), not the rendering code.

## Adding an athlete

1. `app/content/athlete-cards/<url-handle>.ts`: an `AthleteCardContent`
   object (schema and field notes: `app/content/athlete-cards/types.ts`).
2. One line in `ATHLETE_CARDS` (`app/content/athlete-cards/index.ts`), keyed
   by the signing page's URL handle.
3. A folder `public/athlete-cards/<folder>/` with the files below. The folder
   name is whatever the config passes to `athleteCardAssetUrl` (Dakotah's is
   `dakotah/`, used by `kody-riemer.ts`).

A card with `art: { mode: 'placeholder' }` needs no files at all: every
surface is generated from config. Check the other modes on the dev route,
`/dev/card/<url-handle>?art=procedural` or `?art=placeholder`.

## Files per athlete

Card art is 1200 × 1680 px (the card's 63.5 : 88.9 ratio). Nothing may
exceed 2048 px on its long edge. Ship WebP at about quality 85 (keeping exact
RGBA in transparent areas); every file here deploys with the site, so keep the designer's
PNG sources out of `public/`.

| File            | Needed for               | Size (px)   | Notes                                                                  |
| --------------- | ------------------------ | ----------- | ---------------------------------------------------------------------- |
| `still.webp`    | every card (recommended) | 900 × 1260  | The flat card front: SSR, loading and no-WebGL fallback                |
| `portrait.webp` | every card (optional)    | ~290 × 350  | Head and shoulders for the card back; cropped to cover                 |
| `bg.webp`       | `designed`               | 1200 × 1680 | Opaque, the deepest parallax layer; keep the edges busy (it overscans) |
| `athlete.webp`  | `designed`, `procedural` | 1200 × 1680 | RGBA, the athlete alone on transparency                                |
| `fx.webp`       | `designed`, optional     | 1200 × 1680 | RGBA, foreground FX (speed lines, dots, debris)                        |
| `type.webp`     | `designed`, optional     | 1200 × 1680 | RGBA, name plate / number / mark; generated from config when absent    |
| `foil.webp`     | `designed`, optional     | 1200 × 1680 | Greyscale: white = holo foil, black = none; generated when absent      |

If the corner tag covers the athlete's face, set `art.athleteShift` (a
share of the card height, e.g. `0.07`) to move the athlete layer down; the
other layers stay put.

In `procedural` mode only `athlete.webp` (the cutout) is needed: the
background, FX and comic treatment (posterize, halftone, ink contours, plate
misregistration) are generated.

The type layer, the card back and both faces of the slab label are drawn
from config on the Figma layouts (`app/components/athlete-card/textures.ts`),
so name, stats, bio and the label's grade-slot highlight are config edits,
not new files.

## Deferred to production

- A Shopify metaobject `athlete_card` definition, and a loader that returns
  `AthleteCardContent` in place of `getAthleteCard`.
- These assets in Shopify Files / the CDN.
- KTX2 (Basis) texture compression for the art layers.
- A Blender-modelled slab as a GLB (Draco or Meshopt) in place of the
  generated geometry.
- Gyroscope tilt on phones (needs the iOS motion-permission prompt).
- Analytics events (card viewed, flipped, spun).
- A shareable OG image of each card.
