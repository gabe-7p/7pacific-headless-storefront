// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Feelings } from '~/components/content/our-story/Feelings';

afterEach(cleanup);

/** Both layouts are in the DOM and CSS shows one: the phone list comes first. */
describe('Feelings', () => {
  it('opens one photo at a time on phones', () => {
    render(<Feelings />);
    const first = screen.getAllByRole('button', { name: /excitement/ })[0]!;
    const third = screen.getAllByRole('button', { name: /whatever it takes/ })[0]!;
    const expanded = () => [first, third].map((line) => line.getAttribute('aria-expanded'));

    fireEvent.click(first);
    expect(expanded()).toEqual(['true', 'false']);
    fireEvent.click(third);
    expect(expanded()).toEqual(['false', 'true']);
    fireEvent.click(third);
    expect(expanded()).toEqual(['false', 'false']);
  });

  // Hover is CSS; this is the tap and keyboard path.
  it('on desktop opens on press, and closes on a second press or when the pointer leaves', () => {
    render(<Feelings />);
    const line = screen.getAllByRole('button', { name: /Doing whatever it takes/ })[1]!;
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
