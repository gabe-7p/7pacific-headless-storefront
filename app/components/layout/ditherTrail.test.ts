import { describe, expect, it } from 'vitest';

import {
  createTrail,
  fadeTrail,
  stampStrength,
  stampTrail,
  type Trail,
  TRAIL_CELL,
} from './ditherTrail';

const at = (trail: Trail, x: number, y: number) =>
  trail.values[Math.floor(y / TRAIL_CELL) * trail.cols + Math.floor(x / TRAIL_CELL)] ?? 0;

const stamped = (strength = 1) => {
  const trail = createTrail(800, 400);
  stampTrail(trail, { from: { x: 100, y: 200 }, to: { x: 700, y: 200 }, radius: 64, strength });
  return trail;
};

describe('stampTrail', () => {
  it('stays continuous across one long jump', () => {
    const trail = stamped();
    for (let x = 100; x <= 700; x += TRAIL_CELL) expect(at(trail, x, 200)).toBeCloseTo(1);
  });

  it('is dense at the centre, thins to the rim and leaves the rest alone', () => {
    const trail = stamped();
    const rim = at(trail, 400, 248);
    expect(rim).toBeGreaterThan(0);
    expect(rim).toBeLessThan(at(trail, 400, 200));
    expect(at(trail, 400, 280)).toBe(0);
  });

  it('never lowers what is already there', () => {
    const trail = stamped();
    stampTrail(trail, {
      from: { x: 400, y: 100 },
      to: { x: 400, y: 300 },
      radius: 64,
      strength: 0.2,
    });
    expect(at(trail, 400, 200)).toBeCloseTo(1);
  });

  it('accepts a pointer outside the footer', () => {
    const trail = createTrail(80, 80);
    stampTrail(trail, {
      from: { x: -90, y: -90 },
      to: { x: 500, y: 500 },
      radius: 64,
      strength: 1,
    });
    expect(at(trail, 40, 40)).toBeCloseTo(1);
  });
});

describe('fadeTrail', () => {
  const secondsToFade = (hz: number, strength = 1) => {
    const trail = stamped(strength);
    let frames = 1;
    while (fadeTrail(trail, 1 / hz, 1.2)) frames++;
    return frames / hz;
  };

  it('takes the same time at 60Hz and 120Hz', () => {
    expect(secondsToFade(60)).toBeCloseTo(1.2, 1);
    expect(Math.abs(secondsToFade(120) - secondsToFade(60))).toBeLessThan(0.02);
  });

  it('clears a faint trail sooner', () => {
    expect(secondsToFade(60, 0.5)).toBeCloseTo(0.6, 1);
  });
});

describe('stampStrength', () => {
  it('grows with speed and tops out at 1', () => {
    expect(stampStrength(4, 1 / 60)).toBeLessThan(stampStrength(15, 1 / 60));
    expect(stampStrength(500, 1 / 60)).toBe(1);
    expect(stampStrength(0, 0)).toBe(0);
  });
});
