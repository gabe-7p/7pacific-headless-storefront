# Athlete card assets (MVP)

Local assets for the 3D graded trading card on athlete signing pages
(`app/components/athlete-card/`). The MVP serves them from here. Moving to
Shopify Files later changes only how the card config builds its asset URLs, not the
rendering code.

## Adding an athlete

1. `app/content/athlete-cards/<url-handle>.ts`: an `AthleteCardContent` object
   (schema and field notes: `app/content/athlete-cards/types.ts`).
2. One line in `ATHLETE_CARDS` (`app/content/athlete-cards/index.ts`), keyed by
   the signing page's URL handle.
3. A folder `public/athlete-cards/<url-handle>/` with the files below.

A card with `art: { mode: 'placeholder' }` needs no files at all: every
surface is generated from config.

## Files per athlete

The card face is 63.5 × 88.9 mm. Card art is drawn at 20 px/mm, which is
**1270 × 1778 px**. Nothing may exceed 2048 px on its long edge.

| File             | Needed for               | Size (px)     | Format                                                                |
| ---------------- | ------------------------ | ------------- | --------------------------------------------------------------------- |
| `still.webp`     | every card (recommended) | 1230 × 2040   | The slab at its rest angle: SSR / no-WebGL fallback (82:136)          |
| `cutout.png`     | `art.mode: 'procedural'` | ≥ 1270 × 1778 | RGBA, athlete only, transparent background, head-to-knee or full body |
| `background.png` | `art.mode: 'designed'`   | 1270 × 1778   | Opaque, the back plane of the parallax stack                          |
| `athlete.png`    | `art.mode: 'designed'`   | 1270 × 1778   | RGBA, athlete layer                                                   |
| `fx.png`         | `designed`, optional     | 1270 × 1778   | RGBA, foreground FX (speed lines, dots)                               |
| `type.png`       | `designed`, optional     | 1270 × 1778   | RGBA, name / number / 7Pacific mark                                   |
| `foil-mask.png`  | `designed`, optional     | 1270 × 1778   | Greyscale: white = holo foil, black = none                            |

The card back and the slab label are always generated from config: their
layouts are being designed in Figma.
