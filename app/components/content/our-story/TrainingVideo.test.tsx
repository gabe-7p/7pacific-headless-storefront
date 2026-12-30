// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { TrainingVideo } from '~/components/content/our-story/TrainingVideo';

afterEach(cleanup);

const still = { src: 'https://example.test/still.jpg', width: 1080, height: 1920, alt: 'Still' };

describe('TrainingVideo', () => {
  it('offers nothing to press until there is a clip', () => {
    render(<TrainingVideo training={{ label: 'Watch Gabe train', still }} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Watch Gabe train')).toBeTruthy();
  });

  it('loads the clip only on press, then plays it with sound and controls', () => {
    const { container } = render(
      <TrainingVideo
        training={{
          label: 'Watch Gabe train',
          still,
          video: { src: 'https://example.test/a.mp4' },
        }}
      />
    );
    expect(container.querySelector('video')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Watch Gabe train' }));
    const video = container.querySelector('video');
    expect(video?.autoplay).toBe(true);
    expect(video?.controls).toBe(true);
    expect(video?.muted).toBe(false);
  });
});
