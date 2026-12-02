// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';

import { DropPieces } from '~/components/content/DropSections';
import { BASELINE_DROP } from '~/content/baseline-drop';
import { FIRST_LIGHT } from '~/content/first-light';

afterEach(cleanup);

describe.each([
  ['Baseline', BASELINE_DROP.pieces],
  ['First Light', FIRST_LIGHT.pieces],
])('DropPieces (%s)', (_page, content) => {
  it('links each photo to the same product as its Shop link', () => {
    const { container } = render(
      <MemoryRouter>
        <DropPieces content={content} />
      </MemoryRouter>
    );
    const shopHrefs = screen
      .getAllByRole('link', { name: content.shopLabel })
      .map((link) => link.getAttribute('href'));
    const photoLinks = Array.from(container.querySelectorAll('a[aria-hidden="true"]'));
    expect(photoLinks.map((link) => link.getAttribute('href'))).toEqual(shopHrefs);
    expect(shopHrefs).toEqual(content.products.map(({ href }) => href));
  });

  it('keeps the photo links out of the tab order, so Shop is the one stop per product', () => {
    const { container } = render(
      <MemoryRouter>
        <DropPieces content={content} />
      </MemoryRouter>
    );
    for (const link of container.querySelectorAll('a[aria-hidden="true"]')) {
      expect(link.getAttribute('tabindex')).toBe('-1');
      expect(link.querySelector('img')).not.toBeNull();
    }
  });
});
