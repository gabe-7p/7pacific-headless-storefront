import {
  CanvasTexture,
  ClampToEdgeWrapping,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';

import {
  type AthleteCardContent,
  CARD_COPY,
  CARD_SERIES,
  type CardAsset,
  cardSerial,
} from '~/content/athlete-cards';
import { BRAND } from '~/content/brand';

import { CARD_ARTBOARD, LABEL_ARTBOARD } from './dimensions';
import { type CardInks, cardInks, withAlpha } from './inks';

/**
 * Every card surface the scene draws itself, on a canvas, at runtime: the
 * front's type layer and foil mask, the card back and both faces of the slab
 * label (laid out on the Figma artboards, in Figma pixels), the generated
 * layers for `procedural` and `placeholder` art, the acrylic's micro-scratch
 * map and the two stage glows. Each layout is one `draw*` function.
 *
 * The card prints in its own palette (`card.palette`, resolved to `CardInks`
 * once per card); the stage glows read the night-surface token, so the scene
 * still meets the page around it.
 */

// --------------------------------------------------------------------------
// Fonts and primitives
// --------------------------------------------------------------------------

const FONT = {
  display: "'Archivo Variable', 'Arial Narrow', sans-serif",
  mono: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace",
};

/** Canvas text draws in a fallback face unless the webfont is loaded first. */
export const whenCardFontsReady = () =>
  Promise.all([
    document.fonts.load(`800 condensed 64px ${FONT.display}`),
    document.fonts.load(`400 64px ${FONT.display}`),
    document.fonts.load(`500 64px ${FONT.mono}`),
  ]).catch(() => undefined);

type Ctx = CanvasRenderingContext2D;
/** The layout size a draw function works in; the canvas may be smaller (low quality). */
type Size = { w: number; h: number };
/** Archivo is one variable font (wdth 62–125%): the CSS width keywords pick the cut. */
type Stretch = 'condensed' | 'semi-condensed' | 'normal';

const setTracking = (ctx: Ctx, px: number) => {
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${px}px`;
};

const display = (ctx: Ctx, sizePx: number, weight = 800, stretch: Stretch = 'normal') => {
  ctx.font = `${weight} ${stretch} ${sizePx}px ${FONT.display}`;
  setTracking(ctx, 0);
};

/** Mono caps, tracked out as the Figma spec lines are. */
const mono = (ctx: Ctx, sizePx: number, tracking = 0.04) => {
  ctx.font = `500 ${sizePx}px ${FONT.mono}`;
  setTracking(ctx, sizePx * tracking);
};

/** Steps the size down until `text` fits `maxWidth`; returns the size it settled on. */
const fitSize = (
  ctx: Ctx,
  text: string,
  sizePx: number,
  maxWidth: number,
  apply: (size: number) => void
) => {
  let size = sizePx;
  apply(size);
  while (ctx.measureText(text).width > maxWidth && size > 10) {
    size -= 2;
    apply(size);
  }
  return size;
};

const wrapLines = (ctx: Ctx, text: string, maxWidth: number) =>
  text.split(/\s+/).reduce<Array<string>>((lines, word) => {
    const last = lines.at(-1);
    if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= maxWidth) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
    return lines;
  }, []);

const roundRect = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** Deterministic noise, so every visit draws the same scratches and splatter. */
const seededRandom = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hashString = (text: string) =>
  [...text].reduce((hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619), 2166136261);

/** The 7P mark: the same path as app/assets/favicon.svg. */
const MARK_PATH =
  'M68.1588 0.506836H24.5178L0.861328 121.493H22.8936L64.3455 44.4827H42.8781H40.124L43.3018 28.4214H87.9314L85.3185 41.6772L66.3227 77.9381C92.592 73.8701 107.21 57.5983 107.21 33.6816C107.139 13.1315 92.1683 0.506836 68.1588 0.506836Z';
const MARK_BOX = { width: 107.2, height: 121 };

const markWidth = (height: number) => (MARK_BOX.width * height) / MARK_BOX.height;

const drawMark = (ctx: Ctx, x: number, y: number, height: number, color: string) => {
  const scale = height / MARK_BOX.height;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.fill(new Path2D(MARK_PATH));
  ctx.restore();
};

const drawBarcode = (ctx: Ctx, seed: string, x: number, y: number, w: number, h: number) => {
  const random = seededRandom(hashString(seed));
  let cursor = x;
  while (cursor < x + w) {
    const bar = 3 + Math.floor(random() * 3) * 4;
    ctx.fillRect(cursor, y, Math.min(bar, x + w - cursor), h);
    cursor += bar + 4 + Math.floor(random() * 3) * 4;
  }
};

const imageElement = (src: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.decoding = 'async';
    // Files images are cross-origin: without CORS the canvas is tainted and
    // WebGL refuses it as a texture.
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

/** Draws `image` to cover the box, centred, like `object-fit: cover`. */
const drawCover = (
  ctx: Ctx,
  image: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(
    image,
    (image.naturalWidth - sw) / 2,
    (image.naturalHeight - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h
  );
};

/** Halftone dots over the whole size, scaled by a falloff from (cx, cy). */
const halftoneField = (
  ctx: Ctx,
  { w, h }: Size,
  color: string,
  cx: number,
  cy: number,
  reach: number,
  spacing = 26
) => {
  ctx.fillStyle = color;
  for (let y = spacing / 2; y < h; y += spacing) {
    for (let x = spacing / 2; x < w; x += spacing) {
      const falloff = 1 - Math.hypot(x - cx, y - cy) / reach;
      if (falloff <= 0) continue;
      ctx.beginPath();
      ctx.arc(x, y, (spacing / 2) * Math.min(falloff * 1.3, 0.95), 0, Math.PI * 2);
      ctx.fill();
    }
  }
};

// --------------------------------------------------------------------------
// Card front: the type layer (Figma "card front") and its foil mask
// --------------------------------------------------------------------------

/**
 * The type layer: inner frame, series tag, 7P mark, the tilted name plate and
 * the handle. With `asFoil` it draws the same geometry in white on a faint
 * grey wash: the foil mask, so the foil sits exactly on the printed chrome
 * and only a hint of refractor shows across the art.
 */
const drawFrontType = (
  ctx: Ctx,
  { w, h }: Size,
  card: AthleteCardContent,
  inks: CardInks,
  asFoil = false
) => {
  const ink = (color: string) => (asFoil ? '#ffffff' : color);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  if (asFoil) {
    ctx.fillStyle = 'rgb(34,34,34)';
    ctx.fillRect(0, 0, w, h);
  }

  // Inner frame.
  ctx.strokeStyle = asFoil ? '#ffffff' : 'rgba(255,255,255,0.6)';
  ctx.lineWidth = asFoil ? 12 : 3;
  roundRect(ctx, 46, 46, w - 92, h - 92, 40);
  ctx.stroke();

  // Series tag: "No. 001" in accentA, the series in white, in an accentA-ruled box.
  mono(ctx, 44);
  const number = `No. ${card.cardNumber}`;
  const series = ` ${CARD_SERIES.name} ${CARD_SERIES.year}`.toUpperCase();
  const tagW = ctx.measureText(number + series).width + 70;
  if (!asFoil) {
    ctx.fillStyle = withAlpha(inks.panel, 0.72);
    roundRect(ctx, 98, 98, tagW, 100, 14);
    ctx.fill();
  }
  ctx.strokeStyle = ink(inks.accentA);
  ctx.lineWidth = asFoil ? 10 : 4;
  roundRect(ctx, 98, 98, tagW, 100, 14);
  ctx.stroke();
  if (!asFoil) {
    ctx.fillStyle = inks.accentA;
    ctx.fillText(number, 133, 165);
    ctx.fillStyle = inks.white;
    ctx.fillText(series, 133 + ctx.measureText(number).width, 165);
  }

  // The mark, top right.
  drawMark(ctx, w - 95 - markWidth(145), 88, 145, ink(inks.white));

  // Name plate: highlight, tilted -3°, with the specialty bar under the name.
  const name = card.displayName.toUpperCase();
  const nameSize = fitSize(ctx, name, 300, 1050, (size) => display(ctx, size));
  const nameW = ctx.measureText(name).width;
  const specialty = card.specialty.toUpperCase();
  const specialtySize = fitSize(ctx, specialty, 46, 1000, (size) => mono(ctx, size));
  const specialtyW = ctx.measureText(specialty).width;
  const plateW = Math.max(nameW, specialtyW + 60) + 150;
  const plateH = nameSize * 0.82 + 230;
  ctx.save();
  ctx.translate(92, h - 230 - plateH);
  ctx.rotate((-3 * Math.PI) / 180);
  ctx.fillStyle = ink(inks.highlight);
  if (asFoil) ctx.globalAlpha = 0.45;
  ctx.fillRect(0, 0, plateW, plateH);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ink(inks.ink);
  ctx.lineWidth = asFoil ? 14 : 8;
  ctx.strokeRect(0, 0, plateW, plateH);
  if (!asFoil) {
    ctx.fillStyle = inks.ink;
    display(ctx, nameSize);
    ctx.fillText(name, 72, 70 + nameSize * 0.76);
    const barY = 70 + nameSize * 0.82 + 28;
    ctx.fillRect(72, barY, specialtyW + 60, 92);
    ctx.fillStyle = inks.accentA;
    mono(ctx, specialtySize);
    ctx.fillText(specialty, 102, barY + 64);
  }
  ctx.restore();

  // Handle, bottom right.
  if (!asFoil) {
    mono(ctx, 46, 0.06);
    ctx.textAlign = 'right';
    ctx.fillStyle = inks.white;
    ctx.fillText(`@${card.handle}`.toUpperCase(), w - 100, h - 90);
    ctx.textAlign = 'left';
  }
};

// --------------------------------------------------------------------------
// Generated art layers: procedural and placeholder
// --------------------------------------------------------------------------

/**
 * The procedural comic background: a base field, radial speed rays in the
 * two accents and the highlight, halftone fields, spray splatter and paper grain. The shader
 * adds the colour misregistration on top.
 */
const drawComicBackground = (ctx: Ctx, size: Size, seed: string, inks: CardInks) => {
  const { w, h } = size;
  const random = seededRandom(hashString(seed));
  const rayInks = [inks.accentB, inks.accentA, inks.highlight];
  ctx.fillStyle = inks.base;
  ctx.fillRect(0, 0, w, h);

  const focus = { x: w * 0.5, y: h * 0.4 };
  const reach = Math.max(w, h) * 1.2;
  for (let ray = 0; ray < 46; ray += 1) {
    const angle = (ray / 46) * Math.PI * 2 + random() * 0.05;
    const spread = 0.02 + random() * 0.05;
    ctx.globalAlpha = 0.35 + random() * 0.5;
    ctx.fillStyle = rayInks[ray % 3] ?? inks.accentA;
    ctx.beginPath();
    ctx.moveTo(focus.x + Math.cos(angle) * w * 0.32, focus.y + Math.sin(angle) * w * 0.32);
    ctx.lineTo(
      focus.x + Math.cos(angle - spread) * reach,
      focus.y + Math.sin(angle - spread) * reach
    );
    ctx.lineTo(
      focus.x + Math.cos(angle + spread) * reach,
      focus.y + Math.sin(angle + spread) * reach
    );
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Clear the middle back to base so the athlete reads against it.
  const hole = ctx.createRadialGradient(focus.x, focus.y, w * 0.15, focus.x, focus.y, w * 0.62);
  hole.addColorStop(0, inks.base);
  hole.addColorStop(1, withAlpha(inks.base, 0));
  ctx.fillStyle = hole;
  ctx.fillRect(0, 0, w, h);

  halftoneField(ctx, size, inks.accentB, 0, h, w * 0.75);
  halftoneField(ctx, size, inks.highlight, w, 0, w * 0.6, 22);
  halftoneField(ctx, size, withAlpha(inks.accentA, 0.5), w, h * 0.75, w * 0.5, 18);

  for (let index = 0; index < 900; index += 1) {
    ctx.fillStyle = rayInks[index % 3] ?? inks.accentA;
    ctx.globalAlpha = 0.5 + random() * 0.5;
    ctx.beginPath();
    ctx.arc(random() * w, random() * h, random() ** 3 * 9 + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Paper grain, in device pixels.
  const grain = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let index = 0; index < grain.data.length; index += 4) {
    const noise = (random() - 0.5) * 22;
    grain.data[index] = (grain.data[index] ?? 0) + noise;
    grain.data[index + 1] = (grain.data[index + 1] ?? 0) + noise;
    grain.data[index + 2] = (grain.data[index + 2] ?? 0) + noise;
  }
  ctx.putImageData(grain, 0, 0);
};

/** Foreground FX for procedural art: energy dots, glitch slices, edge speed lines. */
const drawComicFx = (ctx: Ctx, { w, h }: Size, seed: string, inks: CardInks) => {
  const random = seededRandom(hashString(`${seed}-fx`));

  // Energy dots: black cores with white rims, along the side edges.
  for (let index = 0; index < 70; index += 1) {
    const x = index % 2 ? random() * w * 0.16 : w - random() * w * 0.16;
    const y = random() * h;
    const radius = 6 + random() * 22;
    ctx.fillStyle = inks.white;
    ctx.beginPath();
    ctx.arc(x, y, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inks.ink;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glitch slices: offset bars in the two accents.
  ctx.globalAlpha = 0.85;
  for (let index = 0; index < 14; index += 1) {
    const y = random() * h;
    const x = random() < 0.5 ? 0 : w * (0.6 + random() * 0.3);
    ctx.fillStyle = index % 2 ? inks.accentA : inks.accentB;
    ctx.fillRect(x, y, w * (0.12 + random() * 0.28), 6 + random() * 14);
    ctx.fillRect(x + 30 + random() * 40, y + 18, w * (0.05 + random() * 0.15), 4);
  }
  ctx.globalAlpha = 1;

  // White speed lines in from the side edges.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  for (let index = 0; index < 40; index += 1) {
    const isLeft = index % 2 === 0;
    const y = random() * h;
    const length = w * (0.06 + random() * 0.16);
    ctx.lineWidth = 2 + random() * 4;
    ctx.beginPath();
    ctx.moveTo(isLeft ? 0 : w, y);
    ctx.lineTo(isLeft ? length : w - length, y + (random() - 0.5) * 30);
    ctx.stroke();
  }
};

/** A jumping figure in round strokes: stands in until any art exists. */
const drawStandInFigure = (ctx: Ctx, { w, h }: Size) => {
  const limb = (points: Array<[number, number]>, width: number) => {
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], index) =>
      index === 0 ? ctx.moveTo(x * w, y * h) : ctx.lineTo(x * w, y * h)
    );
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  limb(
    [
      [0.5, 0.33],
      [0.5, 0.47],
    ],
    0.11 * w
  );
  limb(
    [
      [0.47, 0.34],
      [0.38, 0.26],
      [0.35, 0.16],
    ],
    0.055 * w
  );
  limb(
    [
      [0.53, 0.34],
      [0.62, 0.26],
      [0.65, 0.16],
    ],
    0.055 * w
  );
  limb(
    [
      [0.47, 0.47],
      [0.41, 0.57],
      [0.44, 0.66],
    ],
    0.07 * w
  );
  limb(
    [
      [0.53, 0.47],
      [0.61, 0.56],
      [0.58, 0.65],
    ],
    0.07 * w
  );
  ctx.beginPath();
  ctx.arc(0.5 * w, 0.275 * h, 0.06 * w, 0, Math.PI * 2);
  ctx.fill();
};

const drawPlaceholderBackground = (ctx: Ctx, size: Size, inks: CardInks) => {
  const { w, h } = size;
  ctx.fillStyle = inks.base;
  ctx.fillRect(0, 0, w, h);
  halftoneField(ctx, size, withAlpha(inks.accentA, 0.35), w, 0, w * 0.8);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  drawStandInFigure(ctx, size);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  mono(ctx, 34);
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(CARD_COPY.artPending.toUpperCase(), 100, 290);
  // Keep the stand-in clear of the name plate.
  ctx.fillStyle = inks.base;
  ctx.globalAlpha = 0.6;
  ctx.fillRect(0, h * 0.7, w, h * 0.3);
  ctx.globalAlpha = 1;
};

// --------------------------------------------------------------------------
// Card back (Figma "card back")
// --------------------------------------------------------------------------

/** Line pitch of a two-line quote, as a share of its size. */
const QUOTE_LEADING = 1;

/**
 * The quote's size and lines: one line up to 108px, fitted to 860px wide and
 * to `room` (the plate's height budget). Below 72px on one line it tries two
 * lines and keeps them only if they print larger. Leaves the font applied.
 */
const fitQuote = (ctx: Ctx, quote: string, room: number) => {
  const font = (size: number) => display(ctx, size, 800, 'semi-condensed');
  const oneLine = Math.min(fitSize(ctx, quote, 108, 860, font), Math.max((room - 90) / 0.9, 40));
  if (oneLine >= 72) {
    font(oneLine);
    return { size: oneLine, lines: [quote] };
  }
  let size = 108;
  font(size);
  while (wrapLines(ctx, quote, 860).length > 2 && size > 40) {
    size -= 2;
    font(size);
  }
  const twoLines = Math.min(size, Math.max((room - 90) / (0.9 + QUOTE_LEADING), 40));
  if (twoLines <= oneLine) {
    font(oneLine);
    return { size: oneLine, lines: [quote] };
  }
  font(twoLines);
  return { size: twoLines, lines: wrapLines(ctx, quote, 860) };
};

const drawBack = (
  ctx: Ctx,
  size: Size,
  card: AthleteCardContent,
  inks: CardInks,
  portrait: HTMLImageElement | null
) => {
  const { w, h } = size;
  const left = 105;
  const right = w - 105;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Ground: base, stripe rays from bottom left, an accentA dot field top right.
  ctx.fillStyle = inks.base;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = inks.stripe;
  const origin = { x: -600, y: h + 500 };
  for (let ray = 0; ray < 40; ray += 2) {
    const from = -Math.PI / 2 + (ray / 40) * (Math.PI / 2);
    const to = from + Math.PI / 80;
    ctx.beginPath();
    ctx.moveTo(origin.x, origin.y);
    ctx.lineTo(origin.x + Math.cos(from) * 5000, origin.y + Math.sin(from) * 5000);
    ctx.lineTo(origin.x + Math.cos(to) * 5000, origin.y + Math.sin(to) * 5000);
    ctx.fill();
  }
  halftoneField(ctx, size, withAlpha(inks.accentA, 0.42), w * 0.95, 80, w * 0.95, 52);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  roundRect(ctx, 46, 46, w - 92, h - 92, 40);
  ctx.stroke();

  // Header: series line, name, handle · role, and the portrait.
  ctx.fillStyle = inks.accentA;
  mono(ctx, 40);
  ctx.fillText(CARD_COPY.seriesLine(card).toUpperCase(), left, 218);
  const name = card.displayName.toUpperCase();
  ctx.fillStyle = inks.white;
  fitSize(ctx, name, 200, 900, (size) => display(ctx, size));
  ctx.fillText(name, left - 6, 405);
  ctx.fillStyle = '#c9cbd6';
  display(ctx, 46, 500, 'semi-condensed');
  ctx.fillText(`@${card.handle} · ${card.role}`.toUpperCase(), left, 475);

  const photo = { x: 1080, y: 106, w: 314, h: 376 };
  ctx.save();
  roundRect(ctx, photo.x, photo.y, photo.w, photo.h, 26);
  ctx.clip();
  ctx.fillStyle = inks.accentB;
  ctx.fillRect(photo.x, photo.y, photo.w, photo.h);
  if (portrait) drawCover(ctx, portrait, photo.x, photo.y, photo.w, photo.h);
  ctx.restore();
  ctx.strokeStyle = inks.highlight;
  ctx.lineWidth = 8;
  roundRect(ctx, photo.x, photo.y, photo.w, photo.h, 26);
  ctx.stroke();

  ctx.fillStyle = inks.highlight;
  ctx.fillRect(left, 516, right - left, 12);

  // Combine numbers: two columns; an odd last stat spans both.
  let y = 600;
  ctx.fillStyle = inks.highlight;
  mono(ctx, 40);
  ctx.fillText((card.statsTitle ?? CARD_COPY.statsTitle).toUpperCase(), left, y);
  y += 47;
  const gap = 30;
  const cellW = (right - left - gap) / 2;
  const cellH = 180;
  card.stats.forEach((stat, index) => {
    const isLastOdd = index === card.stats.length - 1 && card.stats.length % 2 === 1;
    const x = left + (index % 2) * (cellW + gap);
    const top = y + Math.floor(index / 2) * (cellH + gap);
    const width = isLastOdd ? right - left : cellW;
    ctx.fillStyle = inks.panel;
    roundRect(ctx, x, top, width, cellH, 22);
    ctx.fill();
    ctx.strokeStyle = inks.accentA;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = inks.accentA;
    mono(ctx, 38);
    ctx.fillText(stat.label.toUpperCase(), x + 45, top + 64);
    ctx.fillStyle = inks.white;
    fitSize(ctx, stat.value, 115, width - 90, (size) => display(ctx, size, 800, 'condensed'));
    ctx.fillText(stat.value, x + 42, top + 152);
  });
  y += Math.ceil(card.stats.length / 2) * (cellH + gap) + 50;

  // Race file: only for HYROX-sponsored athletes.
  if (card.race) {
    const times = [
      card.race.finishTime && `Finish ${card.race.finishTime}`,
      card.race.targetTime && `Target ${card.race.targetTime}`,
    ].filter(Boolean);
    const line = [card.race.event, card.race.division, ...times].join(' · ').toUpperCase();
    ctx.fillStyle = inks.highlight;
    mono(ctx, 40);
    ctx.fillText(CARD_COPY.raceTitle.toUpperCase(), left, y);
    ctx.fillStyle = inks.white;
    fitSize(ctx, line, 38, right - left, (size) => mono(ctx, size));
    ctx.fillText(line, left, y + 62);
    y += 130;
  }

  // Scouting report.
  ctx.fillStyle = inks.highlight;
  mono(ctx, 40);
  ctx.fillText(CARD_COPY.bioTitle.toUpperCase(), left, y);
  y += 82;
  ctx.fillStyle = '#e9eaf2';
  display(ctx, 50, 400);
  wrapLines(ctx, card.bio, right - left).forEach((line) => {
    ctx.fillText(line, left, y);
    y += 62;
  });

  // Fact chips.
  let chipX = left;
  y -= 18;
  mono(ctx, 30);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 3;
  card.facts.forEach((fact) => {
    const label = fact.toUpperCase();
    const chipW = ctx.measureText(label).width + 56;
    if (chipX + chipW > right) {
      chipX = left;
      y += 90;
    }
    roundRect(ctx, chipX, y, chipW, 68, 34);
    ctx.stroke();
    ctx.fillStyle = inks.white;
    ctx.fillText(label, chipX + 28, y + 45);
    chipX += chipW + 20;
  });
  y += 68;

  // The quote, on a tilted highlight plate with an accentB offset shadow, in
  // whatever room is left above the footer (a long bio shrinks it). A quote
  // that would print under 72px on one line wraps onto two instead.
  const footerTop = h - 250;
  const quote = `“${card.quote}”`.toUpperCase();
  const room = footerTop - (y + 50) - 18;
  const { size: quoteSize, lines: quoteLines } = fitQuote(ctx, quote, room);
  const leading = quoteSize * QUOTE_LEADING;
  const plateW = Math.max(...quoteLines.map((line) => ctx.measureText(line).width)) + 110;
  const plateH = quoteSize * 0.9 + (quoteLines.length - 1) * leading + 90;
  ctx.save();
  ctx.translate(110, Math.max(y + 50, footerTop - plateH - 18 - 30));
  ctx.rotate((-1.6 * Math.PI) / 180);
  ctx.fillStyle = inks.accentB;
  ctx.fillRect(18, 18, plateW, plateH);
  ctx.fillStyle = inks.highlight;
  ctx.fillRect(0, 0, plateW, plateH);
  ctx.strokeStyle = inks.ink;
  ctx.lineWidth = 8;
  ctx.strokeRect(0, 0, plateW, plateH);
  ctx.fillStyle = inks.ink;
  quoteLines.forEach((line, index) => {
    ctx.fillText(line, 55, 45 + quoteSize * 0.8 + index * leading);
  });
  ctx.restore();

  // Footer.
  ctx.fillStyle = inks.footer;
  mono(ctx, 38);
  ctx.fillText(CARD_COPY.footerLine(card).toUpperCase(), left, h - 175);
  drawMark(ctx, right - markWidth(72), h - 235, 72, inks.white);
};

// --------------------------------------------------------------------------
// Slab label (Figma "slab label"), front and back
// --------------------------------------------------------------------------

const labelGround = (ctx: Ctx, { w, h }: Size, inks: CardInks) => {
  ctx.fillStyle = inks.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = inks.ink;
  ctx.lineWidth = 6;
  roundRect(ctx, 3, 3, w - 6, h - 6, 22);
  ctx.stroke();
  ctx.fillStyle = inks.ink;
  ctx.textBaseline = 'alphabetic';
};

const drawLabelFront = (ctx: Ctx, size: Size, card: AthleteCardContent, inks: CardInks) => {
  const { w, h } = size;
  labelGround(ctx, size, inks);

  // Brand column.
  drawMark(ctx, 172 - markWidth(140) / 2, 117, 140, inks.ink);
  ctx.textAlign = 'center';
  display(ctx, 62, 700, 'semi-condensed');
  ctx.fillText(BRAND.name.toUpperCase(), 172, 330);
  mono(ctx, 28);
  ctx.fillText(CARD_SERIES.name.toUpperCase(), 172, 388);
  ctx.fillText(String(CARD_SERIES.year), 172, 435);
  ctx.fillRect(340, 80, 4, h - 160);

  // Name column.
  ctx.textAlign = 'left';
  const name = card.displayName.toUpperCase();
  fitSize(ctx, name, 150, 960, (s) => display(ctx, s));
  ctx.fillText(name, 390, 210);
  fitSize(ctx, card.specialty.toUpperCase(), 34, 960, (s) => mono(ctx, s));
  ctx.fillText(card.specialty.toUpperCase(), 392, 268);
  const line = CARD_COPY.labelLine(card).toUpperCase();
  fitSize(ctx, line, 34, 960, (s) => mono(ctx, s));
  ctx.fillText(line, 392, 325);
  drawBarcode(ctx, card.cardNumber + card.handle, 392, 347, 368, 71);
  mono(ctx, 28);
  ctx.fillText(cardSerial(card.cardNumber), 392, 458);

  // Grade slot: the athlete's highlight number.
  const slot = { x: w - 426, y: 117, w: 372, h: 326 };
  roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 18);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = inks.highlight;
  mono(ctx, 44);
  ctx.fillText(card.highlight.label.toUpperCase(), slot.x + slot.w / 2, slot.y + 73);
  ctx.fillStyle = inks.white;
  fitSize(ctx, card.highlight.value, 200, slot.w - 50, (s) => display(ctx, s, 800, 'condensed'));
  ctx.fillText(card.highlight.value, slot.x + slot.w / 2, slot.y + 273);
  ctx.textAlign = 'left';
};

const drawLabelBack = (ctx: Ctx, size: Size, card: AthleteCardContent, inks: CardInks) => {
  const { w } = size;
  labelGround(ctx, size, inks);
  drawMark(ctx, 110, 117, 140, inks.ink);
  ctx.textAlign = 'left';
  display(ctx, 62, 700, 'semi-condensed');
  ctx.fillText(BRAND.name.toUpperCase(), 290, 190);
  mono(ctx, 34);
  ctx.fillText(CARD_COPY.certifiedLine.toUpperCase(), 292, 250);
  ctx.fillText(`${CARD_SERIES.name} ${CARD_SERIES.year}`.toUpperCase(), 292, 300);
  ctx.fillText(BRAND.provenance.toUpperCase(), 292, 350);
  drawBarcode(ctx, `${card.handle}${card.cardNumber}`, w - 640, 117, 560, 250);
  ctx.textAlign = 'right';
  ctx.fillText(cardSerial(card.cardNumber), w - 80, 425);
  ctx.textAlign = 'left';
};

// --------------------------------------------------------------------------
// Acrylic micro-scratches and the stage glows
// --------------------------------------------------------------------------

/**
 * A roughness map for the acrylic: mostly smooth (dark), with faint hairline
 * scratches and a few fingerprint smudges (brighter = rougher). Three reads
 * roughness from the green channel; the material's `roughness` scales it.
 */
const drawScratches = (ctx: Ctx, { w: size }: Size) => {
  const random = seededRandom(7);
  ctx.fillStyle = 'rgb(70,70,70)';
  ctx.fillRect(0, 0, size, size);
  for (let index = 0; index < 6; index += 1) {
    const x = random() * size;
    const y = random() * size;
    const radius = (0.05 + random() * 0.08) * size;
    const smudge = ctx.createRadialGradient(x, y, 0, x, y, radius);
    smudge.addColorStop(0, 'rgba(150,150,150,0.55)');
    smudge.addColorStop(1, 'rgba(150,150,150,0)');
    ctx.fillStyle = smudge;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  ctx.lineCap = 'round';
  for (let index = 0; index < 220; index += 1) {
    const x = random() * size;
    const y = random() * size;
    const angle = random() * Math.PI;
    const length = (0.01 + random() ** 3 * 0.12) * size;
    ctx.strokeStyle = `rgba(255,255,255,${0.15 + random() * 0.45})`;
    ctx.lineWidth = 0.6 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }
};

/** A soft radial pool of `color`, fading to nothing at the edge. */
const drawGlow = (ctx: Ctx, { w: size }: Size, color: string, alpha: number) => {
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, color);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.globalAlpha = alpha;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;
};

// --------------------------------------------------------------------------
// Assembly
// --------------------------------------------------------------------------

const configure = <T extends Texture>(
  texture: T,
  { isColor, anisotropy }: { isColor: boolean; anisotropy: number }
) => {
  texture.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.wrapS = ClampToEdgeWrapping;
  texture.wrapT = ClampToEdgeWrapping;
  return texture;
};

/**
 * The front's four layers plus its foil mask; `isComic` turns on the shader
 * treatment and `athleteShift` moves the athlete layer down (share of height).
 */
export type FrontLayers = {
  background: Texture;
  athlete: Texture;
  fx: Texture;
  type: Texture;
  foilMask: Texture;
  isComic: boolean;
  athleteShift: number;
};

export type CardTextures = {
  front: FrontLayers;
  back: Texture;
  labelFront: Texture;
  labelBack: Texture;
  scratches: Texture;
  floorGlow: Texture;
  backdropGlow: Texture;
  dispose: () => void;
};

const readStageGlow = () =>
  getComputedStyle(document.documentElement)
    .getPropertyValue('--color-border-subtle-night')
    .trim() || '#363a3f';

/**
 * Builds every texture for one card: the art layers (loaded or generated by
 * `art.mode`), the generated surfaces, and the scratch and glow maps. `scale`
 * below 1 is the low-quality path; `anisotropy` comes from the renderer.
 * Every texture is created here and released by the returned `dispose`.
 */
export const createCardTextures = async (
  card: AthleteCardContent,
  { anisotropy, scale = 1 }: { anisotropy: number; scale?: number }
): Promise<CardTextures> => {
  const created: Array<Texture> = [];
  const keep = <T extends Texture>(texture: T) => {
    created.push(texture);
    return texture;
  };

  /**
   * Paints at `scale × detail` of the artboard (capped at 2048 px); draw
   * functions always lay out in artboard px.
   */
  const paint = (
    size: Size,
    draw: (ctx: Ctx, size: Size) => void,
    isColor: boolean,
    detail = 1
  ) => {
    const canvas = document.createElement('canvas');
    const fit = Math.min(scale * detail, 2048 / Math.max(size.w, size.h));
    canvas.width = Math.max(1, Math.round(size.w * fit));
    canvas.height = Math.max(1, Math.round(size.h * fit));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas unavailable');
    ctx.scale(canvas.width / size.w, canvas.height / size.h);
    draw(ctx, size);
    return keep(configure(new CanvasTexture(canvas), { isColor, anisotropy }));
  };

  const loader = new TextureLoader();
  const load = async (asset: CardAsset, isColor: boolean) =>
    keep(configure(await loader.loadAsync(asset.src), { isColor, anisotropy }));

  const cardSize = { w: CARD_ARTBOARD.width, h: CARD_ARTBOARD.height };
  const labelSize = { w: LABEL_ARTBOARD.width, h: LABEL_ARTBOARD.height };
  const inks = cardInks(card.palette);
  const empty = () => paint({ w: 4, h: 4 }, () => undefined, true);
  const type = () => paint(cardSize, (ctx, size) => drawFrontType(ctx, size, card, inks), true);
  // The mask is soft-edged light, not type: half resolution reads the same.
  const foil = () =>
    paint(cardSize, (ctx, size) => drawFrontType(ctx, size, card, inks, true), false, 0.5);

  const frontFor = async (): Promise<FrontLayers> => {
    const { art } = card;
    if (art.mode === 'designed') {
      const [background, athlete, fx, typeLayer, foilMask] = await Promise.all([
        load(art.layers.background, true),
        load(art.layers.athlete, true),
        art.layers.fx ? load(art.layers.fx, true) : empty(),
        art.layers.type ? load(art.layers.type, true) : type(),
        art.foilMask ? load(art.foilMask, false) : foil(),
      ]);
      return {
        background,
        athlete,
        fx,
        type: typeLayer,
        foilMask,
        isComic: false,
        athleteShift: art.athleteShift ?? 0,
      };
    }
    if (art.mode === 'procedural') {
      return {
        background: paint(
          cardSize,
          (ctx, size) => drawComicBackground(ctx, size, card.handle, inks),
          true
        ),
        athlete: await load(art.cutout, true),
        fx: paint(cardSize, (ctx, size) => drawComicFx(ctx, size, card.handle, inks), true),
        type: type(),
        foilMask: foil(),
        isComic: true,
        athleteShift: art.athleteShift ?? 0,
      };
    }
    return {
      background: paint(cardSize, (ctx, size) => drawPlaceholderBackground(ctx, size, inks), true),
      athlete: empty(),
      fx: empty(),
      type: type(),
      foilMask: foil(),
      isComic: false,
      athleteShift: 0,
    };
  };

  try {
    const [front, portrait] = await Promise.all([
      frontFor(),
      card.portrait ? imageElement(card.portrait.src) : Promise.resolve(null),
    ]);
    const glow = readStageGlow();
    const scratches = paint({ w: 1024, h: 1024 }, drawScratches, false);
    scratches.wrapS = RepeatWrapping;
    scratches.wrapT = RepeatWrapping;
    return {
      front,
      back: paint(cardSize, (ctx, size) => drawBack(ctx, size, card, inks, portrait), true),
      labelFront: paint(labelSize, (ctx, size) => drawLabelFront(ctx, size, card, inks), true),
      labelBack: paint(labelSize, (ctx, size) => drawLabelBack(ctx, size, card, inks), true),
      scratches,
      floorGlow: paint({ w: 256, h: 256 }, (ctx, size) => drawGlow(ctx, size, glow, 1), true),
      backdropGlow: paint({ w: 512, h: 512 }, (ctx, size) => drawGlow(ctx, size, glow, 0.85), true),
      dispose: () => created.forEach((texture) => texture.dispose()),
    };
  } catch (error) {
    created.forEach((texture) => texture.dispose());
    throw error;
  }
};
