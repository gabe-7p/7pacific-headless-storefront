import {
  CanvasTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
} from 'three';

import { type AthleteCardContent, CARD_COPY } from '~/content/athlete-cards';
import { BRAND } from '~/content/brand';

import { CARD, SLAB, TEXTURE_PX_PER_MM } from './dimensions';

/**
 * Every card surface that comes from config data is drawn here, on a canvas,
 * at runtime: the card front (until art exists), its foil mask, the card
 * back, both faces of the slab label, the acrylic's micro-scratch map and
 * the floor glow. Each layout is one `draw*` function, so swapping in the
 * Figma layouts touches only that function.
 *
 * Colours are the tailwind.css role tokens, read off the document at draw
 * time, so a palette revision still edits tailwind.css only.
 */

// --------------------------------------------------------------------------
// Fonts, palette, primitives
// --------------------------------------------------------------------------

const FONT = {
  display: "'Archivo Variable', 'Arial Narrow', sans-serif",
  sans: "'Inter Variable', 'Inter', sans-serif",
  mono: "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace",
};

/** Canvas text draws in a fallback face unless the webfont is loaded first. */
export const whenCardFontsReady = () =>
  Promise.all([
    document.fonts.load(`500 64px ${FONT.display}`),
    document.fonts.load(`400 64px ${FONT.sans}`),
    document.fonts.load(`500 64px ${FONT.mono}`),
  ]).catch(() => undefined);

const readPalette = () => {
  const style = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    night: token('--color-field-night', '#0f1518'),
    inkNight: token('--color-ink-night', '#f4f5f4'),
    supportNight: token('--color-support-night', '#c9cacb'),
    hairlineNight: token('--color-border-subtle-night', '#363a3f'),
    field: token('--color-field', '#f4f5f4'),
    ink: token('--color-ink', '#0f1518'),
    support: token('--color-support', '#4e5052'),
    hairline: token('--color-border-subtle', '#c9cacb'),
  };
};

type Palette = ReturnType<typeof readPalette>;

type Ctx = CanvasRenderingContext2D;
/** The layout size a draw function works in; the canvas may be smaller (low quality). */
type Size = { w: number; h: number };

const createCanvas = (width: number, height: number) => {
  const canvas = document.createElement('canvas');
  canvas.width = Math.min(Math.round(width), 2048);
  canvas.height = Math.min(Math.round(height), 2048);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas unavailable');
  return { canvas, ctx };
};

type FontFamily = keyof typeof FONT;

/** Sets the font; display type is Archivo's condensed cut where the browser supports `fontStretch`. */
const setFont = (ctx: Ctx, family: FontFamily, sizePx: number, weight = 500) => {
  ctx.font = `${weight} ${sizePx}px ${FONT[family]}`;
  if ('fontStretch' in ctx) ctx.fontStretch = family === 'display' ? 'condensed' : 'normal';
};

/** Mono spec-line text, tracked out the way `SpecLine` renders it. */
const specText = (ctx: Ctx, text: string, x: number, y: number, sizePx: number) => {
  setFont(ctx, 'mono', sizePx);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${sizePx * 0.12}px`;
  ctx.fillText(text.toUpperCase(), x, y);
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
};

/** Shrinks display type until it fits `maxWidth`. */
const fitText = (ctx: Ctx, text: string, family: FontFamily, sizePx: number, maxWidth: number) => {
  let size = sizePx;
  setFont(ctx, family, size);
  while (ctx.measureText(text).width > maxWidth && size > 12) {
    size -= 2;
    setFont(ctx, family, size);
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

const roundRectPath = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

const hairline = (ctx: Ctx, x1: number, y1: number, x2: number, y2: number, width = 2) => {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};

/** Deterministic noise, so every visit draws the same scratches. */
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

// --------------------------------------------------------------------------
// Card front (placeholder art) and its foil mask
// --------------------------------------------------------------------------

const FRONT_W = CARD.width * 10 * TEXTURE_PX_PER_MM;
const FRONT_H = CARD.height * 10 * TEXTURE_PX_PER_MM;
const u = TEXTURE_PX_PER_MM;

/** A jumping figure in round strokes — stands in until a cutout exists. */
const drawStandInFigure = (ctx: Ctx, w: number, h: number) => {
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

const drawFront = (ctx: Ctx, { w, h }: Size, card: AthleteCardContent, p: Palette) => {
  const inset = 4 * u;

  ctx.fillStyle = p.night;
  ctx.fillRect(0, 0, w, h);

  // The file grid, as on the signing page ground.
  ctx.strokeStyle = p.hairlineNight;
  for (let x = inset; x < w; x += 6 * u) hairline(ctx, x, 0, x, h, 1.5);
  for (let y = inset; y < h; y += 6 * u) hairline(ctx, 0, y, w, y, 1.5);

  // Oversized outline number behind the figure.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  setFont(ctx, 'display', 0.62 * h);
  ctx.strokeStyle = p.hairlineNight;
  ctx.lineWidth = 6;
  ctx.strokeText(card.cardNumber, w / 2, h * 0.42);

  ctx.strokeStyle = p.supportNight;
  ctx.fillStyle = p.supportNight;
  drawStandInFigure(ctx, w, h);

  // Header row.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = p.inkNight;
  setFont(ctx, 'display', 4.2 * u);
  ctx.fillText(BRAND.name.toUpperCase(), inset + 3 * u, inset + 7 * u);
  ctx.textAlign = 'right';
  ctx.fillStyle = p.supportNight;
  specText(ctx, `No. ${card.cardNumber}`, w - inset - 3 * u, inset + 6.4 * u, 1.9 * u);

  // Name plate.
  const plateTop = h - inset - 21 * u;
  ctx.strokeStyle = p.inkNight;
  hairline(ctx, inset, plateTop, w - inset, plateTop, 3);
  ctx.textAlign = 'left';
  ctx.fillStyle = p.inkNight;
  const name = card.displayName.toUpperCase();
  fitText(ctx, name, 'display', 9 * u, w - inset * 2 - 6 * u);
  ctx.fillText(name, inset + 3 * u, plateTop + 10.5 * u);
  ctx.fillStyle = p.supportNight;
  specText(ctx, card.specialty, inset + 3 * u, plateTop + 15 * u, 1.8 * u);
  specText(ctx, `${card.role} · @${card.handle}`, inset + 3 * u, plateTop + 18.4 * u, 1.8 * u);

  if (card.art.mode === 'placeholder') {
    ctx.textAlign = 'left';
    specText(ctx, CARD_COPY.artPending, inset + 3 * u, inset + 10.5 * u, 1.5 * u);
  }

  // Printed border.
  ctx.strokeStyle = p.inkNight;
  ctx.lineWidth = 4;
  roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 1.5 * u);
  ctx.stroke();
};

/**
 * White = holo foil. The printed border and name plate are full foil; the art
 * carries a faint refractor wash.
 */
const drawFoilMask = (ctx: Ctx, { w, h }: Size) => {
  const inset = 4 * u;
  ctx.fillStyle = 'rgb(28,28,28)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2.2 * u;
  roundRectPath(ctx, inset, inset, w - inset * 2, h - inset * 2, 1.5 * u);
  ctx.stroke();
  ctx.fillStyle = 'rgb(190,190,190)';
  ctx.fillRect(inset, h - inset - 21 * u, w - inset * 2, 21 * u);
};

// --------------------------------------------------------------------------
// Card back
// --------------------------------------------------------------------------

const drawBack = (ctx: Ctx, { w, h }: Size, card: AthleteCardContent, p: Palette) => {
  const pad = 6 * u;
  const inner = w - pad * 2;

  ctx.fillStyle = p.field;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'alphabetic';

  // Header.
  ctx.fillStyle = p.support;
  ctx.textAlign = 'left';
  specText(ctx, `${BRAND.name} · ${CARD_COPY.rosterLine}`, pad, pad + 2 * u, 1.7 * u);
  ctx.textAlign = 'right';
  specText(ctx, `No. ${card.cardNumber}`, w - pad, pad + 2 * u, 1.7 * u);
  ctx.strokeStyle = p.ink;
  hairline(ctx, pad, pad + 4.5 * u, w - pad, pad + 4.5 * u, 3);

  let y = pad + 14 * u;
  ctx.textAlign = 'left';
  ctx.fillStyle = p.ink;
  const name = card.displayName.toUpperCase();
  fitText(ctx, name, 'display', 7.5 * u, inner);
  ctx.fillText(name, pad, y);
  y += 4.6 * u;
  ctx.fillStyle = p.support;
  specText(ctx, `${card.role} · ${card.specialty}`, pad, y, 1.6 * u);
  y += 3.4 * u;
  specText(ctx, card.credential, pad, y, 1.6 * u);

  // Stats grid: two columns, as many rows as needed.
  y += 4 * u;
  ctx.fillStyle = p.support;
  specText(ctx, CARD_COPY.statsTitle, pad, y, 1.5 * u);
  y += 2 * u;
  const columns = 2;
  const cellW = inner / columns;
  const cellH = 13 * u;
  ctx.strokeStyle = p.hairline;
  card.stats.forEach((stat, index) => {
    const cx = pad + (index % columns) * cellW;
    const cy = y + Math.floor(index / columns) * cellH;
    ctx.lineWidth = 2;
    ctx.strokeRect(cx, cy, cellW, cellH);
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'left';
    fitText(ctx, stat.value, 'display', 6.4 * u, cellW - 4 * u);
    ctx.fillText(stat.value, cx + 2 * u, cy + 7.6 * u);
    ctx.fillStyle = p.support;
    specText(ctx, stat.label, cx + 2 * u, cy + 11 * u, 1.4 * u);
  });
  y += Math.ceil(card.stats.length / columns) * cellH + 5 * u;

  if (card.race) {
    const times = [
      card.race.finishTime && `Finish ${card.race.finishTime}`,
      card.race.targetTime && `Target ${card.race.targetTime}`,
    ].filter(Boolean);
    ctx.fillStyle = p.ink;
    specText(ctx, [card.race.event, card.race.division, ...times].join(' · '), pad, y, 1.5 * u);
    y += 4 * u;
  }

  // Bio.
  ctx.fillStyle = p.ink;
  setFont(ctx, 'sans', 1.9 * u, 400);
  wrapLines(ctx, card.bio, inner).forEach((line) => {
    ctx.fillText(line, pad, y);
    y += 2.75 * u;
  });

  // Quote.
  y += 2.5 * u;
  ctx.fillStyle = p.ink;
  setFont(ctx, 'display', 3.6 * u);
  wrapLines(ctx, `“${card.quote}”`, inner).forEach((line) => {
    ctx.fillText(line, pad, y);
    y += 4 * u;
  });

  // Fact chips, pinned above the footer.
  const footerY = h - pad;
  let chipX = pad;
  let chipY = footerY - 9 * u;
  setFont(ctx, 'mono', 1.35 * u);
  ctx.strokeStyle = p.ink;
  card.facts.forEach((fact) => {
    const label = fact.toUpperCase();
    const chipW = ctx.measureText(label).width + 3 * u;
    if (chipX + chipW > w - pad) {
      chipX = pad;
      chipY -= 4 * u;
    }
    ctx.lineWidth = 2;
    roundRectPath(ctx, chipX, chipY - 2.4 * u, chipW, 3.4 * u, 0.4 * u);
    ctx.stroke();
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'left';
    ctx.fillText(label, chipX + 1.5 * u, chipY);
    chipX += chipW + 1.2 * u;
  });

  ctx.strokeStyle = p.hairline;
  hairline(ctx, pad, footerY - 3.5 * u, w - pad, footerY - 3.5 * u);
  ctx.fillStyle = p.support;
  ctx.textAlign = 'left';
  specText(ctx, `@${card.handle}`, pad, footerY, 1.5 * u);
  ctx.textAlign = 'right';
  specText(ctx, BRAND.provenance, w - pad, footerY, 1.5 * u);
};

// --------------------------------------------------------------------------
// Slab label (front and back)
// --------------------------------------------------------------------------

const LABEL_W = SLAB.label.width * 10 * u;
const LABEL_H = SLAB.label.height * 10 * u;

const drawLabelFront = (ctx: Ctx, { w, h }: Size, card: AthleteCardContent, p: Palette) => {
  const pad = 2.2 * u;

  ctx.fillStyle = p.field;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad / 2, pad / 2, w - pad, h - pad);

  // Grade slot: the athlete's highlight number, reversed out of Carbon.
  const slotW = 19 * u;
  const slotX = w - pad / 2 - slotW;
  ctx.fillStyle = p.ink;
  ctx.fillRect(slotX, pad / 2, slotW, h - pad);
  ctx.fillStyle = p.field;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  specText(ctx, card.highlight.label, slotX + slotW / 2, pad + 4 * u, 1.6 * u);
  fitText(ctx, card.highlight.value, 'display', 11 * u, slotW - 3 * u);
  ctx.fillText(card.highlight.value, slotX + slotW / 2, h - pad - 3.4 * u);

  // Left: the name, role, credential and roster number.
  const textW = slotX - pad * 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = p.support;
  specText(
    ctx,
    `${BRAND.name} · ${CARD_COPY.numberLabel} ${card.cardNumber}`,
    pad + 1.4 * u,
    pad + 4 * u,
    1.5 * u
  );
  ctx.fillStyle = p.ink;
  const name = card.displayName.toUpperCase();
  fitText(ctx, name, 'display', 6.6 * u, textW);
  ctx.fillText(name, pad + 1.4 * u, pad + 11.4 * u);
  ctx.fillStyle = p.support;
  specText(ctx, `${card.role} · ${card.specialty}`, pad + 1.4 * u, pad + 15.2 * u, 1.4 * u);
  const raceLine =
    card.race &&
    [card.race.event, card.race.division, card.race.finishTime].filter(Boolean).join(' · ');
  specText(ctx, raceLine || card.credential, pad + 1.4 * u, pad + 18.6 * u, 1.4 * u);
};

const drawLabelBack = (ctx: Ctx, { w, h }: Size, card: AthleteCardContent, p: Palette) => {
  const pad = 2.2 * u;
  ctx.fillStyle = p.field;
  ctx.fillRect(0, 0, w, h);

  // A barcode generated from the card number + handle.
  const random = seededRandom(hashString(`${card.cardNumber}${card.handle}`));
  ctx.fillStyle = p.ink;
  let x = w - pad - 26 * u;
  while (x < w - pad - 1.5 * u) {
    const bar = (0.18 + random() * 0.5) * u;
    ctx.fillRect(x, pad + 2 * u, bar, h - pad * 2 - 6 * u);
    x += bar + (0.2 + random() * 0.45) * u;
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  specText(ctx, `${card.cardNumber}-${card.handle}`, w - pad - 1.5 * u, h - pad - 1 * u, 1.3 * u);

  ctx.textAlign = 'left';
  setFont(ctx, 'display', 5 * u);
  ctx.fillText(BRAND.name.toUpperCase(), pad + 1.4 * u, pad + 7 * u);
  ctx.fillStyle = p.support;
  specText(ctx, CARD_COPY.certifiedLine, pad + 1.4 * u, pad + 12 * u, 1.5 * u);
  specText(ctx, BRAND.provenance, pad + 1.4 * u, pad + 16 * u, 1.5 * u);
};

// --------------------------------------------------------------------------
// Acrylic micro-scratch roughness and the floor glow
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
    hairline(ctx, x, y, x + Math.cos(angle) * length, y + Math.sin(angle) * length, 0.6 + random());
  }
};

/** A soft pool of light on the floor, so the contact shadow has something to fall on. */
const drawFloorGlow = (ctx: Ctx, { w: size }: Size, p: Palette) => {
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, p.hairlineNight);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);
};

/** The light behind the slab: a soft graphite pool that fades to nothing at its edge. */
const drawBackdropGlow = (ctx: Ctx, { w: size }: Size, p: Palette) => {
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  glow.addColorStop(0, p.hairlineNight);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.globalAlpha = 0.85;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;
};

// --------------------------------------------------------------------------
// Assembly
// --------------------------------------------------------------------------

const toTexture = (
  canvas: HTMLCanvasElement,
  { isColor, anisotropy }: { isColor: boolean; anisotropy: number }
) => {
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = isColor ? SRGBColorSpace : NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
};

export type CardTextures = {
  front: Texture;
  foilMask: Texture;
  back: Texture;
  labelFront: Texture;
  labelBack: Texture;
  scratches: Texture;
  floorGlow: Texture;
  backdropGlow: Texture;
  dispose: () => void;
};

/**
 * Draws every generated surface for one card. `scale` < 1 is the low-quality
 * path (smaller textures); `anisotropy` comes from the renderer.
 */
export const createCardTextures = (
  card: AthleteCardContent,
  { anisotropy, scale = 1 }: { anisotropy: number; scale?: number }
): CardTextures => {
  const palette = readPalette();
  /** Paints at `scale` of the layout size; draw functions always lay out at full size. */
  const paint = (w: number, h: number, draw: (ctx: Ctx, size: Size) => void, isColor: boolean) => {
    const { canvas, ctx } = createCanvas(w * scale, h * scale);
    ctx.scale(canvas.width / w, canvas.height / h);
    draw(ctx, { w, h });
    return toTexture(canvas, { isColor, anisotropy });
  };

  const scratches = paint(1024, 1024, drawScratches, false);
  scratches.wrapS = RepeatWrapping;
  scratches.wrapT = RepeatWrapping;

  const textures = {
    front: paint(FRONT_W, FRONT_H, (ctx, size) => drawFront(ctx, size, card, palette), true),
    foilMask: paint(FRONT_W, FRONT_H, drawFoilMask, false),
    back: paint(FRONT_W, FRONT_H, (ctx, size) => drawBack(ctx, size, card, palette), true),
    labelFront: paint(
      LABEL_W,
      LABEL_H,
      (ctx, size) => drawLabelFront(ctx, size, card, palette),
      true
    ),
    labelBack: paint(
      LABEL_W,
      LABEL_H,
      (ctx, size) => drawLabelBack(ctx, size, card, palette),
      true
    ),
    scratches,
    floorGlow: paint(256, 256, (ctx, size) => drawFloorGlow(ctx, size, palette), true),
    backdropGlow: paint(512, 512, (ctx, size) => drawBackdropGlow(ctx, size, palette), true),
  };

  return {
    ...textures,
    dispose: () => Object.values(textures).forEach((texture) => texture.dispose()),
  };
};
