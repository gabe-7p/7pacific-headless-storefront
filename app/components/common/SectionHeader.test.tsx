// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SectionHeader } from '~/components/common/SectionHeader';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const getWipe = (name: string) => {
  const heading = screen.getByRole('heading', { name });
  const cover = heading.querySelector('span');
  const text = cover?.querySelector('span');
  return { cover, text };
};

describe('SectionHeader reveal (ember title wipe)', () => {
  it('wraps the heading in the wipe spans with cover + text animations and motion-reduce escapes', () => {
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    const { cover, text } = getWipe('Our First Drop');
    expect(cover?.className).toContain('after:animate-title-wipe-cover');
    // Base state stays correct when the animations are disabled: cover hidden…
    expect(cover?.className).toContain('after:scale-x-0');
    expect(cover?.className).toContain('motion-reduce:after:animate-none');
    // The text fades on an INNER span — opacity on the cover's own element
    // would hide the ::after cover along with the text.
    expect(text?.textContent).toBe('Our First Drop');
    expect(text?.className).toContain('animate-title-wipe-text');
    expect(text?.className).toContain('motion-reduce:animate-none');
    expect(cover?.className).not.toContain('animate-title-wipe-text');
  });

  it('holds the wipe paused until the title scrolls into view', () => {
    let notify: (entries: Array<{ isIntersecting: boolean }>) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: typeof notify) {
          notify = callback;
        }
        observe() {}
        disconnect() {}
      }
    );
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    const { cover, text } = getWipe('Our First Drop');
    expect(cover?.className).toContain('after:[animation-play-state:paused]');
    expect(text?.className).toContain('[animation-play-state:paused]');
    expect(cover?.hasAttribute('data-in-view')).toBe(false);

    act(() => notify([{ isIntersecting: true }]));
    expect(cover?.hasAttribute('data-in-view')).toBe(true);
  });

  it('plays at once where IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    expect(getWipe('Our First Drop').cover?.hasAttribute('data-in-view')).toBe(true);
  });

  it('renders the plain heading text without a wrapper span by default', () => {
    render(<SectionHeader heading="Product Details" subtitle="A subtitle" scale="panel" />);
    const heading = screen.getByRole('heading', { name: 'Product Details' });
    expect(heading.querySelector('span')).toBeNull();
    expect(heading.innerHTML).not.toContain('animate-title-wipe');
  });
});
