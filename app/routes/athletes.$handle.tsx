import { useLoaderData } from 'react-router';

import { AthleteSigning } from '~/components/content/athlete-signing/AthleteSigning';
import { getAthleteCard } from '~/content/athlete-cards';
import { getAthleteSigning } from '~/content/athlete-signing';
import { notFound } from '~/lib/http';
import { buildMeta } from '~/lib/seo';
import { shareCardImage } from '~/lib/shopifyFiles';
import type { RouteHandle } from '~/root';

import type { Route } from './+types/athletes.$handle';

// Signing pages render their own bars instead of the site chrome.
export const handle: RouteHandle = { chrome: false };

export async function loader({ params }: Route.LoaderArgs) {
  const athlete = getAthleteSigning(params.handle);
  if (!athlete) throw notFound('Athlete not found');
  return { athlete, card: getAthleteCard(params.handle) };
}

export const meta: Route.MetaFunction = ({ loaderData }) => {
  if (!loaderData) return buildMeta({});
  const { athlete, card } = loaderData;
  const { headline, hero } = athlete;
  return buildMeta({
    title: `${headline.lead} ${headline.name}`.replace(/\.$/, ''),
    // Share previews show the card's AI-generated front art, whole, on the
    // card's own dark ground; a signing without a card shares its hero art.
    image: card?.shareArt
      ? shareCardImage(card.shareArt, card.palette.base.replace('#', ''))
      : shareCardImage(hero.image),
  });
};

const AthletePage = () => {
  const { athlete, card } = useLoaderData<typeof loader>();
  return <AthleteSigning content={athlete} card={card} />;
};

export default AthletePage;
