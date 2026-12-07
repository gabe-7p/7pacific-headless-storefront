# Add an athlete card

The 3D graded trading card at the top of an athlete's signing page
(`app/components/athlete-card/`). Its data is a typed config entry; its art
lives on Shopify Files and is referenced through `lib/shopifyFiles.ts`, like
every other image on the site. Moving the data to a Shopify metaobject later
replaces `getAthleteCard`, not the rendering code.

This page is the reference: files, sizes, config. The whole flow for a new
athlete, from intake photos and consent through the Higgsfield art and the
Figma section, is the `athlete-card` skill
([.claude/skills/athlete-card/SKILL.md](../../.claude/skills/athlete-card/SKILL.md),
`/athlete-card` in Claude Code).

## Steps

1. Upload the art to Shopify Files (sizes below). Name every file
   `athlete-card-<first-name>-<layer>.webp` so a card's files sort together
   (Dakotah's: `athlete-card-dakotah-bg.webp`, `-athlete`, `-fx`,
   `-portrait`). Note the `v=` Files appends to the URLs.
2. `app/content/athlete-cards/<url-handle>.ts`: an `AthleteCardContent`
   object (schema and field notes: `app/content/athlete-cards/types.ts`),
   with each asset as `shopifyImage(filename, { v })` and its pixel size,
   and `palette: CARD_PALETTES.<name>` (`palettes.ts`; how to pick one:
   the skill's `palettes.md`). `kody-riemer.ts` (Neon Print) and
   `cam-van.ts` (Stag Gold) are the worked examples.
3. One line in `ATHLETE_CARDS` (`app/content/athlete-cards/index.ts`), keyed
   by the signing page's URL handle.
4. The share image: a shared signing link previews the signing's
   `hero.image` (`app/content/athlete-signing/<url-handle>.ts`), fitted whole
   into a 1200×630 black card by `shareCardImage` (`lib/shopifyFiles.ts`). It
   must be the athlete's AI-generated art. If the hero isn't, upload the
   card's front composite and point `hero.image` at it, as `cam-van.ts` does
   (the skill's Step 5.5 has the check).

A card with `art: { mode: 'placeholder' }` needs no files at all: every
surface is generated from config. Check the other modes on the dev route,
`/dev/card/<url-handle>?art=procedural` or `?art=placeholder`.

## Files per athlete

Card art is 1200 × 1680 px (the card's 63.5 : 88.9 ratio). Nothing may
exceed 2048 px on its long edge. Upload WebP at about quality 85, keeping
exact RGBA in transparent areas. Keep the designer's PNG sources and
reference exports out of the repo: `public/` deploys with the site.

| File (suffix) | Needed for               | Size (px)   | Notes                                                                  |
| ------------- | ------------------------ | ----------- | ---------------------------------------------------------------------- |
| `-portrait`   | every card (optional)    | ~290 × 350  | Head and shoulders for the card back; cropped to cover                 |
| `-bg`         | `designed`               | 1200 × 1680 | Opaque, the deepest parallax layer; keep the edges busy (it overscans) |
| `-athlete`    | `designed`, `procedural` | 1200 × 1680 | RGBA, the athlete alone on transparency                                |
| `-fx`         | `designed`, optional     | 1200 × 1680 | RGBA, foreground FX (speed lines, dots, debris)                        |
| `-type`       | `designed`, optional     | 1200 × 1680 | RGBA, name plate / number / mark; generated from config when absent    |
| `-foil`       | `designed`, optional     | 1200 × 1680 | Greyscale: white = holo foil, black = none; generated when absent      |

If the corner tag covers the athlete's face, set `art.athleteShift` (a
share of the card height, e.g. `0.07`) to move the athlete layer down; the
other layers stay put.

In `procedural` mode only the cutout (`-athlete`) is needed: the
background, FX and comic treatment (posterize, halftone, ink contours, plate
misregistration) are generated.

The type layer, the card back and both faces of the slab label are drawn
from config on the Figma layouts (`app/components/athlete-card/textures.ts`),
so name, stats, bio, the palette and the label's grade-slot highlight are
config edits, not new files. Those surfaces print in the card's palette;
`components/athlete-card/inks.ts` derives the stat-cell, ray and footer
tones from it. A quote that would print under 72px on one line wraps onto
two. There is no flat still: the section is 3D only, and it is
left out on a browser without WebGL.

The card loads its art cross-origin from the CDN (Files serves
`Access-Control-Allow-Origin: *`); WebGL refuses an image without CORS, so a
host that drops that header breaks the card, not just the image.

## Deferred to production

- A Shopify metaobject `athlete_card` definition, and a loader that returns
  `AthleteCardContent` in place of `getAthleteCard`.
- KTX2 (Basis) texture compression for the art layers.
- A Blender-modelled slab as a GLB (Draco or Meshopt) in place of the
  generated geometry.
- Gyroscope tilt on phones (needs the iOS motion-permission prompt).
- Analytics events (card viewed, flipped, spun).
- A share image of the rendered 3D card itself (shares show the signing's
  hero art today, step 4).
