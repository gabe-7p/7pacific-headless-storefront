// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { Founders } from '~/components/content/our-story/Founders';

afterEach(cleanup);

/** Both layouts render (CSS shows one): the portrait buttons are desktop's, the picker is the phone's. */
const portrait = (name: string) => screen.getByRole('button', { name });
const picker = (name: RegExp) => screen.getByRole('button', { name });

describe('Founders', () => {
  it('starts closed on desktop, with Gabe chosen on phones', () => {
    render(<Founders />);
    expect(portrait('Ask Gabe').getAttribute('aria-expanded')).toBe('false');
    expect(portrait('Ask Christine').getAttribute('aria-expanded')).toBe('false');
    expect(picker(/Founder 01/).getAttribute('aria-pressed')).toBe('true');
  });

  it('opens, switches and closes from the portraits', () => {
    render(<Founders />);
    fireEvent.click(portrait('Ask Gabe'));
    expect(portrait('Close Gabe').getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(portrait('Ask Christine'));
    expect(portrait('Ask Gabe').getAttribute('aria-expanded')).toBe('false');
    expect(portrait('Close Christine').getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(portrait('Close Christine'));
    expect(portrait('Ask Christine').getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the picked founder on phones, unanswered lines included', () => {
    render(<Founders />);
    fireEvent.click(picker(/Founder 02/));
    expect(picker(/Founder 02/).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getAllByText('[Her answer.]').length).toBeGreaterThan(0);
  });
});
