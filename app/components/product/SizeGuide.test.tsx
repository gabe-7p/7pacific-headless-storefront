// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { SizeGuide } from '~/components/product/SizeGuide';
import { getSizeGuide, type SizeGuideData } from '~/content/size-guide';

afterEach(cleanup);

const guideFor = (productType: string): SizeGuideData => {
  const guide = getSizeGuide(productType);
  if (!guide) throw new Error(`no size guide for ${productType}`);
  return guide;
};

const openDrawer = (productType = 'Shirt') => {
  render(<SizeGuide guide={guideFor(productType)} />);
  fireEvent.click(screen.getByRole('button', { name: 'Size Guide' }));
};

describe('SizeGuide', () => {
  it('renders only the trigger until it is clicked', () => {
    render(<SizeGuide guide={guideFor('Shirt')} />);
    expect(screen.getByRole('button', { name: 'Size Guide' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens on the imperial table', () => {
    openDrawer();
    expect(screen.getByRole('dialog')).toBeTruthy();
    // S hip — picked because several cells repeat across rows (34 - 36 is both
    // S chest and L waist), so a duplicated value proves nothing about units.
    expect(screen.getByText('33.5 - 35.5')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'In' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('swaps the rows when the unit toggle flips to metric', () => {
    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Cm' }));
    expect(screen.getByText('108 - 113')).toBeTruthy();
    expect(screen.queryByText('33.5 - 35.5')).toBeNull();
  });

  it("renders the product type's own columns", () => {
    openDrawer('Joggers');
    expect(screen.getByRole('columnheader', { name: 'Inseam' })).toBeTruthy();
    expect(screen.queryByRole('columnheader', { name: 'Chest' })).toBeNull();
    // L inseam.
    expect(screen.getByText('32')).toBeTruthy();
  });

  it('closes on the CLOSE link', () => {
    openDrawer();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('getSizeGuide', () => {
  it('finds a guide for every sized product type and none for the rest', () => {
    for (const type of ['Shirt', 'Shorts', 'Quarterzip', 'Joggers']) {
      expect(getSizeGuide(type)).not.toBeNull();
    }
    expect(getSizeGuide('Hat')).toBeNull();
    expect(getSizeGuide(null)).toBeNull();
  });

  it('gives every row one value per column', () => {
    for (const type of ['Shirt', 'Shorts', 'Quarterzip', 'Joggers']) {
      const guide = guideFor(type);
      for (const unit of ['in', 'cm'] as const) {
        for (const row of guide.units[unit].rows) {
          expect(row.values).toHaveLength(guide.columns.length);
        }
      }
    }
  });
});
