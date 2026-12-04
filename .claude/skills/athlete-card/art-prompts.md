# Art prompts (Higgsfield, `gpt_image_2_6`, 1440 × 2016)

Replace every `{…}`:

- `{look}`: hair, facial hair, tattoos, headwear and build, from the
  photos and the Instagram notes.
- `{signature pose}`: from Step 1c.
- `{sport environment}` and `{sport props}`: the athlete's world, e.g. a
  weight room and plates, a football field and pads, a HYROX sled lane.
- `{base}`, `{accentA}`, `{accentB}`, `{highlight}`: the chosen palette,
  each written as a color name plus its hex, e.g. "deep plum (#1E0B2E)",
  "blaze orange (#FF6B1A)". Image models follow names better than bare hex
  codes. Give every prompt the same names, so the four layers match.

Save each result in `.athlete-intake/<slug>/art/` under the file name
given. Only `layer-bg`, `layer-athlete` and `layer-fx` ship (as WebP on
Shopify Files). The front composite and the photo cutout are for Figma and
the likeness check.

## 1. `front-composite.png` (`background: "opaque"`, with references)

> Full-bleed collectible trading card artwork, portrait 5:7. The person in the reference photos (keep their exact face, {look}) captured mid-action in {signature pose}, wearing plain black athletic wear with no logos. Dynamic low camera angle with strong foreshortening. Style: hyper-stylized modern animated comic-book look mixing a realistic 3D-rendered figure with 2D print techniques: Ben-Day halftone dot shading in the shadows, slight color-layer misregistration on the background shapes, bold hand-inked contour lines and cross-hatching, radiating speed lines, glitch slice offsets, energy dot clusters, paint splatter and spray texture. Palette: {base} base, {accentA}, {accentB} and {highlight} accents. Background: abstract exploding {sport environment} shattering into comic panels. No text, no letters, no logos, no borders, no frame, no superhero costumes or emblems.

## 2. `layer-bg.png` (`background: "opaque"`, NO references)

> Background layer only for a collectible trading card, portrait 5:7, NO people, no figures. Abstract explosive comic-book environment: {sport environment} shattering outward into angled comic panels, {sport props} breaking apart, radial speed lines bursting from a bright point slightly above center, large Ben-Day halftone dot gradients, color-layer misregistration offsets, bold hand-inked lines and cross-hatching, glitch slice bands, paint splatter and spray texture, screen-print paper grain. Palette: {base} base, {accentA}, {accentB}, {highlight} accents. Keep the center calmer and darker so a figure can sit on top. No text, no letters, no logos, no borders, no frame.

The card overscans this layer for parallax, so keep the edges busy.

## 3. `layer-athlete.png` (`background: "transparent"`, with references)

> Isolated figure on a fully transparent background, portrait 5:7 canvas, whole body visible with margin around it. The person in the reference photos (keep their exact face, {look}) mid-action in {signature pose}, wearing plain black athletic wear with no logos. Low dynamic camera angle with foreshortening. Stylized modern animated comic-book rendering: realistic 3D-rendered form with bold hand-inked contour lines, cross-hatching, Ben-Day halftone dot shading in the shadows, rim light in {accentA} on one side and {accentB} on the other. Only the figure: no background, no ground, no shadow, no text, no logos, no costume emblems.

The series tag covers the top-left corner of the card (about the top 10%).
If the face lands there, fix it with `art.athleteShift` rather than
regenerating.

## 4. `layer-fx.png` (`background: "transparent"`, NO references)

> Foreground effects overlay on a fully transparent background, portrait 5:7 canvas, NO people. Comic-book action effects concentrated around the edges and lower third, leaving the center mostly empty: sharp radiating speed lines, energy dot clusters, angular impact bursts, glitch slice shards, flying debris chips, small halftone dot clouds, ink splatter. Colors: {accentA}, {accentB}, {highlight}, white, with black ink outlines. No text, no letters, no logos, no background fill.

## 5. `photo-cutout.png` (`background: "transparent"`, with references)

> Photorealistic sports photography cutout on a fully transparent background, portrait 5:7 canvas, whole body visible with margin around it. The person in the reference photos (keep their exact face, {look}) mid-action in {signature pose}, wearing plain black athletic wear with no logos. Low camera angle, crisp studio strobe lighting, sharp focus, natural skin texture. Only the figure: no background, no ground, no shadow, no text, no logos.

This is the input for `procedural` art mode, if a card ever uses it. Check
it with `/dev/card/<url-handle>?art=procedural`.
