// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { MissionCarousel } from '~/components/content/our-story/MissionCarousel';

afterEach(cleanup);

const setup = () => {
  const { container } = render(<MissionCarousel />);
  return {
    caption: () => container.querySelector('[aria-live]')?.textContent,
    stage: container.querySelector('[data-offset]')?.parentElement as HTMLElement,
    centered: () => container.querySelectorAll('[data-offset="0"]'),
    next: screen.getByRole('button', { name: 'Next photo' }),
    previous: screen.getByRole('button', { name: 'Previous photo' }),
  };
};

const swipe = (stage: HTMLElement, from: number, to: number) => {
  fireEvent.pointerDown(stage, { clientX: from, pointerType: 'touch' });
  fireEvent.pointerUp(stage, { clientX: to, pointerType: 'touch' });
};

describe('MissionCarousel', () => {
  it('loops in both directions with one card centered', () => {
    const { caption, next, previous, centered } = setup();
    expect(caption()).toBe('01 / 03Competition');
    fireEvent.click(previous);
    expect(caption()).toBe('03 / 03Accountability');
    // Past the nine cards, so the wrap itself is covered.
    for (let clicks = 0; clicks < 10; clicks += 1) fireEvent.click(next);
    expect(caption()).toBe('01 / 03Competition');
    expect(centered()).toHaveLength(1);
  });

  it('moves with the arrow keys', () => {
    const { caption, next } = setup();
    fireEvent.keyDown(next, { key: 'ArrowRight' });
    expect(caption()).toBe('02 / 03Support');
    fireEvent.keyDown(next, { key: 'ArrowLeft' });
    expect(caption()).toBe('01 / 03Competition');
  });

  it('exposes only the centered photo to assistive tech', () => {
    setup();
    expect(screen.getAllByRole('img')).toHaveLength(1);
  });
});

// jsdom has no PointerEvent, so fireEvent drops clientX: give it one.
class TestPointerEvent extends MouseEvent {
  readonly pointerType: string;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init);
    this.pointerType = init.pointerType ?? '';
  }
}

describe('MissionCarousel swipe', () => {
  it('steps on a sideways touch and ignores a short one', () => {
    window.PointerEvent = TestPointerEvent as unknown as typeof PointerEvent;
    const { caption, stage } = setup();
    swipe(stage, 200, 100);
    expect(caption()).toBe('02 / 03Support');
    swipe(stage, 100, 120);
    expect(caption()).toBe('02 / 03Support');
    swipe(stage, 100, 200);
    expect(caption()).toBe('01 / 03Competition');
  });
});
