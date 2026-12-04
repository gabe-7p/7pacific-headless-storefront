// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SizeMeasurements } from '~/components/product/SizeMeasurements';
import { getSizeGuide, getSizeMeasurements } from '~/content/size-guide';

afterEach(cleanup);

const joggers = getSizeGuide('Joggers');
if (!joggers) throw new Error('Joggers guide missing');

/** Each row's text, in render order. */
const rowTexts = (container: HTMLElement) =>
  [...container.querySelectorAll('.group\\/wipe')].map((row) =>
    row.textContent?.replace(/\s+/g, ' ').trim()
  );

describe('SizeMeasurements', () => {
  it("shows one row per guide column with the size's values in inches", () => {
    const { container } = render(<SizeMeasurements guide={joggers} size="L" />);
    expect(rowTexts(container)).toEqual(['Waist33.5 - 35.5"', 'Hip39 - 41"', 'Inseam32"']);
  });

  it('staggers the rows: each starts after the one above', () => {
    const { container } = render(<SizeMeasurements guide={joggers} size="L" />);
    const rows = [...container.querySelectorAll('.group\\/wipe')];
    expect(rows[0]?.className).not.toContain('--wipe-delay');
    expect(rows[1]?.className).toContain('[--wipe-delay:0.28s]');
    expect(rows[2]?.className).toContain('[--wipe-delay:0.46s]');
    expect(rows[0]?.querySelector('span.relative')?.className).toContain(
      'after:animate-title-wipe-cover'
    );
  });

  it('remounts the rows on a size change, so the wipe replays', () => {
    const { container, rerender } = render(<SizeMeasurements guide={joggers} size="L" />);
    const before = container.querySelector('.group\\/wipe');
    rerender(<SizeMeasurements guide={joggers} size="M" />);
    const after = container.querySelector('.group\\/wipe');
    expect(after).not.toBe(before);
    expect(screen.getByText('31 - 33"')).toBeTruthy();
  });

  it('renders nothing for a size the guide does not list', () => {
    const { container } = render(<SizeMeasurements guide={joggers} size="XXL" />);
    expect(container.innerHTML).toBe('');
    expect(getSizeMeasurements(joggers, 'XXL')).toEqual([]);
  });
});
