/**
 * The footer dither's cursor trail: a coarse grid of 0–1 values over the
 * footer. The pointer stamps into it, every frame fades it by elapsed time,
 * and the shader reads it as a small texture and dithers it. Pure math, kept
 * off the GPU so it needs no float textures and can be unit tested.
 */

/** Grid cell in CSS pixels. The shader interpolates between cells, so this can be coarse. */
export const TRAIL_CELL = 8;

type Point = { x: number; y: number };

export type Trail = { cols: number; rows: number; values: Float32Array };

/** An empty trail covering `width`×`height` CSS pixels. */
export const createTrail = (width: number, height: number): Trail => {
  const cols = Math.max(1, Math.ceil(width / TRAIL_CELL));
  const rows = Math.max(1, Math.ceil(height / TRAIL_CELL));
  return { cols, rows, values: new Float32Array(cols * rows) };
};

/** Pointer speed (CSS px/s) at which a stamp reaches full strength. */
const FULL_SPEED = 1800;

/** Faster movement leaves a denser trail; a crawl leaves a faint one. */
export const stampStrength = (distance: number, seconds: number) =>
  Math.min(1, Math.sqrt(distance / Math.max(seconds, 0.001) / FULL_SPEED));

const distanceToSegment = (x: number, y: number, from: Point, to: Point) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const along = lengthSquared === 0 ? 0 : ((x - from.x) * dx + (y - from.y) * dy) / lengthSquared;
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(x - (from.x + t * dx), y - (from.y + t * dy));
};

/**
 * Draws a soft capsule from `from` to `to`: full in the core, easing to
 * nothing at `radius`. Covering the whole segment keeps the trail continuous
 * however far the pointer jumped between two events. A stamp only ever raises
 * a value, so crossing the trail doesn't cut a hole in it.
 */
export const stampTrail = (
  trail: Trail,
  { from, to, radius, strength }: { from: Point; to: Point; radius: number; strength: number }
) => {
  const toCell = (value: number, max: number) =>
    Math.min(max, Math.max(0, Math.floor(value / TRAIL_CELL)));
  const firstCol = toCell(Math.min(from.x, to.x) - radius, trail.cols - 1);
  const lastCol = toCell(Math.max(from.x, to.x) + radius, trail.cols - 1);
  const firstRow = toCell(Math.min(from.y, to.y) - radius, trail.rows - 1);
  const lastRow = toCell(Math.max(from.y, to.y) + radius, trail.rows - 1);

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      const x = (col + 0.5) * TRAIL_CELL;
      const y = (row + 0.5) * TRAIL_CELL;
      const edge = Math.max(0, 1 - distanceToSegment(x, y, from, to) / radius);
      // Reaches full at half the radius: a solid core with a scattered rim.
      const core = Math.min(1, edge * 2);
      const value = strength * core * core * (3 - 2 * core);
      const index = row * trail.cols + col;
      if (value > (trail.values[index] ?? 0)) trail.values[index] = value;
    }
  }
};

/**
 * Fades by elapsed time, not per frame, so 60Hz and 120Hz screens match. A
 * full-strength stamp is gone after `fadeSeconds`, a faint one sooner.
 * Returns whether anything is left to draw.
 */
export const fadeTrail = (trail: Trail, elapsedSeconds: number, fadeSeconds: number): boolean => {
  const drop = elapsedSeconds / fadeSeconds;
  let isAlive = false;
  for (let i = 0; i < trail.values.length; i++) {
    const value = Math.max(0, (trail.values[i] ?? 0) - drop);
    trail.values[i] = value;
    if (value > 0) isAlive = true;
  }
  return isAlive;
};
