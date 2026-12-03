// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SectionHeader } from '~/components/common/SectionHeader';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The wipe's group span, its cover spans (one per line) and their text spans. */
const getWipe = (name: string) => {
  const heading = screen.getByRole('heading', { name });
  const group = heading.querySelector('span');
  const covers = [...heading.querySelectorAll('span.relative')];
  const texts = covers.map((cover) => cover.querySelector('span'));
  return { group, covers, texts };
};

describe('SectionHeader reveal (ember title wipe)', () => {
  it('wraps the heading in the wipe spans with cover + text animations and motion-reduce escapes', () => {
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    const { covers, texts } = getWipe('Our First Drop');
    const [cover] = covers;
    const [text] = texts;
    expect(covers).toHaveLength(1);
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
    const { group, covers, texts } = getWipe('Our First Drop');
    expect(covers[0]?.className).toContain('after:[animation-play-state:paused]');
    expect(texts[0]?.className).toContain('[animation-play-state:paused]');
    expect(group?.hasAttribute('data-in-view')).toBe(false);

    act(() => notify([{ isIntersecting: true }]));
    expect(group?.hasAttribute('data-in-view')).toBe(true);
  });

  it('plays at once where IntersectionObserver is missing', () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    expect(getWipe('Our First Drop').group?.hasAttribute('data-in-view')).toBe(true);
  });

  it('wipes a wrapped title line by line, the second line staggered', () => {
    // Fake the wrap: "Training" and "System" land on a second line.
    vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function (
      this: HTMLElement
    ) {
      return ['Training', 'System'].includes(this.textContent ?? '') ? 60 : 0;
    });
    render(<SectionHeader heading="The Fall Training System" scale="section" reveal />);
    const { covers, texts } = getWipe('The Fall Training System');
    expect(texts.map((text) => text?.textContent)).toEqual(['The Fall', 'Training System']);
    expect(covers[0]?.parentElement?.className).not.toContain('--wipe-delay');
    expect(covers[1]?.parentElement?.className).toContain('[--wipe-delay:0.28s]');
  });

  it('renders plain text once every line has played', () => {
    render(<SectionHeader heading="Our First Drop" scale="section" reveal />);
    const { texts } = getWipe('Our First Drop');
    // jsdom has no AnimationEvent, so React listens for the webkit-prefixed
    // name there; build the event by hand to carry animationName.
    const end = Object.assign(new Event('webkitAnimationEnd', { bubbles: true }), {
      animationName: 'title-wipe-text',
    });
    act(() => {
      fireEvent(texts[0]!, end);
    });
    const heading = screen.getByRole('heading', { name: 'Our First Drop' });
    expect(heading.querySelector('span')).toBeNull();
  });

  it('renders the plain heading text without a wrapper span by default', () => {
    render(<SectionHeader heading="Product Details" subtitle="A subtitle" scale="panel" />);
    const heading = screen.getByRole('heading', { name: 'Product Details' });
    expect(heading.querySelector('span')).toBeNull();
    expect(heading.innerHTML).not.toContain('animate-title-wipe');
  });
});
