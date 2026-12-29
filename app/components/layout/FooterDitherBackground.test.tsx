// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { FooterDitherBackground } from './FooterDitherBackground';

const engine = vi.hoisted(() => ({ setActive: vi.fn(), destroy: vi.fn() }));
const createFooterDither = vi.hoisted(() => vi.fn(() => engine));
vi.mock('./footerDither.client', () => ({ createFooterDither }));

type Callback = (entries: Array<{ isIntersecting: boolean }>) => void;

let observers: Array<{ callback: Callback; rootMargin?: string }> = [];
let isReducedMotion = false;

/** The loader is the observer with the half-viewport margin; the other tracks "on screen". */
const comeNear = () =>
  act(async () => {
    observers.find(({ rootMargin }) => rootMargin)?.callback([{ isIntersecting: true }]);
    await vi.dynamicImportSettled();
  });

beforeEach(() => {
  observers = [];
  isReducedMotion = false;
  vi.clearAllMocks();
  vi.stubGlobal('matchMedia', () => ({
    matches: isReducedMotion,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: Callback, options?: { rootMargin?: string }) {
        observers.push({ callback, rootMargin: options?.rootMargin });
      }
      observe = () => undefined;
      disconnect = () => undefined;
    }
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('FooterDitherBackground', () => {
  it('starts the engine only once the footer is near, and destroys it on unmount', async () => {
    const { unmount } = render(<FooterDitherBackground />);
    expect(createFooterDither).not.toHaveBeenCalled();

    await comeNear();
    expect(createFooterDither).toHaveBeenCalledTimes(1);
    expect(engine.setActive).toHaveBeenLastCalledWith(true);

    unmount();
    expect(engine.destroy).toHaveBeenCalledTimes(1);
  });

  it('never loads the engine under reduced motion', async () => {
    isReducedMotion = true;
    render(<FooterDitherBackground />);
    await comeNear();
    expect(createFooterDither).not.toHaveBeenCalled();
  });
});
