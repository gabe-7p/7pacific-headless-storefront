import { useLoaderData } from 'react-router';

import { AthleteCard } from '~/components/athlete-card/AthleteCard';
import { getAthleteCard } from '~/content/athlete-cards';
import { notFound } from '~/lib/http';
import { buildMeta } from '~/lib/seo';
import type { RouteHandle } from '~/root';

import type { Route } from './+types/dev.card.$handle';

/**
 * Dev-only: one athlete card, full screen, for testing the 3D stage on its
 * own (desktop and phone). A 404 in every build but `vite dev`, previews
 * included.
 */
export const handle: RouteHandle = { chrome: false };

export async function loader({ params }: Route.LoaderArgs) {
  if (!import.meta.env.DEV) throw notFound('Not found');
  const card = getAthleteCard(params.handle);
  if (!card) throw notFound('Card not found');
  return { card };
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
