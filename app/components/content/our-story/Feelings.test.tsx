// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Feelings } from '~/components/content/our-story/Feelings';

afterEach(cleanup);

/** Hover is CSS; this is the tap and keyboard path. */
describe('Feelings', () => {
  it('opens on press, and closes on a second press or when the pointer leaves', () => {
    render(<Feelings />);
    const line = screen.getByRole('button', { name: /Doing whatever it takes/ });
    const expanded = () => line.getAttribute('aria-expanded');
    expect(expanded()).toBe('false');

    fireEvent.click(line);
    expect(expanded()).toBe('true');
    fireEvent.click(line);
    expect(expanded()).toBe('false');

    fireEvent.click(line);
    fireEvent.mouseLeave(line.closest('li')!);
    expect(expanded()).toBe('false');
  });
});
