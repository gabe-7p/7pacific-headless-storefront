import { useLoaderData } from 'react-router';

import { AthleteCard } from '~/components/athlete-card/AthleteCard';
import { type AthleteCardContent, getAthleteCard } from '~/content/athlete-cards';
import { notFound } from '~/lib/http';
import { buildMeta } from '~/lib/seo';
import type { RouteHandle } from '~/root';

import type { Route } from './+types/dev.card.$handle';

/**
 * Dev-only: one athlete card, full screen, for testing the 3D stage on its
 * own (desktop and phone). A 404 in every build but `vite dev`, previews
 * included.
 *
 * `?art=procedural` renders the card's athlete layer through the procedural
 * comic treatment, and `?art=placeholder` shows the no-art stand-in, so
 * both modes can be checked without a second athlete.
 */
export const handle: RouteHandle = { chrome: false };

const withArtMode = (card: AthleteCardContent, mode: string | null): AthleteCardContent => {
  if (mode === 'placeholder') return { ...card, art: { mode: 'placeholder' } };
  if (mode === 'procedural' && card.art.mode === 'designed') {
    const { athleteShift } = card.art;
    return { ...card, art: { mode: 'procedural', cutout: card.art.layers.athlete, athleteShift } };
  }
  return card;
};

export async function loader({ params, url }: Route.LoaderArgs) {
  if (!import.meta.env.DEV) throw notFound('Not found');
  const card = getAthleteCard(params.handle);
  if (!card) throw notFound('Card not found');
  return { card: withArtMode(card, url.searchParams.get('art')) };
}

export const meta: Route.MetaFunction = ({ loaderData }) =>
  buildMeta({ title: loaderData ? `Card · ${loaderData.card.displayName}` : undefined });

const DevCardPage = () => {
  const { card } = useLoaderData<typeof loader>();
  return (
    <main className="bg-field-night">
      <AthleteCard card={card} className="h-svh max-h-none" />
    </main>
  );
};

export default DevCardPage;
