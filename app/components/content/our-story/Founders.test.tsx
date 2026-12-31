// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Founders } from '~/components/content/our-story/Founders';

let onIntersect: (entries: Array<{ isIntersecting: boolean }>) => void;
let isReducedMotion = false;

beforeEach(() => {
  vi.useFakeTimers();
  isReducedMotion = false;
  onIntersect = () => undefined;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof onIntersect) {
        onIntersect = callback;
      }
      observe = vi.fn();
      disconnect = () => {
        onIntersect = () => undefined;
      };
    }
  );
  vi.stubGlobal('matchMedia', () => ({
    matches: isReducedMotion,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const scrollPortraits = (isIntersecting: boolean) => {
  act(() => {
    onIntersect([{ isIntersecting }]);
  });
};
const wait = () => {
  act(() => {
    vi.advanceTimersByTime(1000);
  });
};

/** Both layouts render (CSS shows one): the portrait buttons are desktop's, the picker is the phone's. */
const portrait = (name: string) => screen.getByRole('button', { name });
const picker = (name: RegExp) => screen.getByRole('button', { name });

describe('Founders', () => {
  it('starts closed on desktop, with Gabe chosen on phones', () => {
    render(<Founders />);
    expect(portrait('Meet Gabe').getAttribute('aria-expanded')).toBe('false');
    expect(portrait('Meet Christine').getAttribute('aria-expanded')).toBe('false');
    expect(picker(/Founder 01/).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens, switches and closes from the portraits', () => {
    render(<Founders />);
    fireEvent.click(portrait('Meet Gabe'));
    expect(portrait('Close Gabe').getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(portrait('Meet Christine'));
    expect(portrait('Meet Gabe').getAttribute('aria-expanded')).toBe('false');
    expect(portrait('Close Christine').getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(portrait('Close Christine'));
    expect(portrait('Meet Christine').getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the picked founder on phones', () => {
    render(<Founders />);
    fireEvent.click(picker(/Founder 02/));
    expect(picker(/Founder 02/).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByText(/No one can want it for you/).length).toBeGreaterThan(0);
  });

  it('opens Gabe once the portraits are in view, and stays closed after that', () => {
    render(<Founders />);
    scrollPortraits(true);
    expect(portrait('Meet Gabe')).toBeTruthy();
    wait();
    fireEvent.click(portrait('Close Gabe'));
    scrollPortraits(true);
    wait();
    expect(portrait('Meet Gabe').getAttribute('aria-expanded')).toBe('false');
  });

  it('does not open for a visitor scrolling past, or over their own choice', () => {
    render(<Founders />);
    scrollPortraits(true);
    scrollPortraits(false);
    wait();
    expect(portrait('Meet Gabe')).toBeTruthy();

    scrollPortraits(true);
    fireEvent.click(portrait('Meet Christine'));
    wait();
    expect(portrait('Close Christine')).toBeTruthy();
  });

  it('does not open by itself under reduced motion', () => {
    isReducedMotion = true;
    render(<Founders />);
    scrollPortraits(true);
    wait();
    expect(portrait('Meet Gabe')).toBeTruthy();
  });
});
