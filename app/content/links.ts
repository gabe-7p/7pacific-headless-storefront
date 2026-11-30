import { collectionUrl, dropUrl, journalUrl, pageUrl, productUrl } from '~/lib/urls';

/**
 * THE single place a Shopify handle may appear in app code — when a handle
 * changes in Shopify, update it here and every query and CTA follows.
 */
export const HANDLES = {
  /** Every live product in one grid — the header's Shop. A manual collection:
      drag to reorder it in the Shopify admin (shorts, tees, quarter-zips,
      joggers, hat, then the Tangerine and Mint tees). */
  shopAllCollection: 'shop',
  /** The H2-26 BASELINE collection — the Collections mega-menu's first entry;
      its page opens on the BASELINE masthead. */
  baselineCollection: 'baseline',
  /** The FW26 First Light collection — the Collections mega-menu's second entry. */
  firstLightCollection: 'first-light',
  /**
   * Manual collection whose product order drives the homepage BASELINE grid —
   * reorder it in the Shopify admin to reorder the homepage. Not linked in
   * any navigation.
   */
  homepageCollection: 'homepage-first-drop',
  /** The one blog the journal publishes (index, article and sitemap). */
  journalBlog: 'journal',
  /** The Shopify navigation menus the root loader reads for the chrome. */
  headerMenu: 'main-menu',
  footerMenu: 'footer',
  /** The Shopify page whose body renders above the contact form. */
  contactPage: 'contact-us',
} as const;

/**
 * Homepage grid overrides on top of the collection order (First Light, then
 * HANDLES.homepageCollection): `hidden` products never show, `last` is
 * pinned to the final slot. Product handles, so they live here.
 */
export const HOME_GRID_PRODUCTS = {
  hidden: ['airrail-6-performance-shorts-mint'],
  last: 'motionframe-running-hat-white',
} as const;

export const STORE_LINKS = {
  /** Every product, in merchandised order — the header's (fallback) Shop, the
      empty cart's "Shop Collections", the /cart page's "Continue shopping",
      and the homepage's general shop CTAs (hero "Shop the kit", the Name/Spec
      banner's "Shop All //", the Chase the Numbers card). */
  shopAll: collectionUrl(HANDLES.shopAllCollection),
  /** Core Values card CTAs ("Shop tees" / "Shop shorts"). */
  shopShirts: productUrl('tracefiber-performance-tech-tee-mountain-mist'),
  shopShorts: productUrl('airrail-6-performance-shorts-mountain-mist'),
  /** Homepage Name/Spec banner cells — one per live product family: */
  shopShortsMidnight: productUrl('airrail-6-performance-shorts-midnight'),
  shopShirtsMidnight: productUrl('tracefiber-performance-tech-tee-midnight'),
  shopHat: productUrl('motionframe-running-hat-white'),
  /** The FW26 FIRST LIGHT editorial drop page — the collection masthead's
      "How We Built It" link and the homepage "Explore Collection" card. */
  firstLight: dropUrl('first-light'),
  /** The First Light collection grid — every "shop First Light" CTA (the
      homepage teaser card, the drop page closer). */
  firstLightCollection: collectionUrl(HANDLES.firstLightCollection),
  /** The BASELINE collection grid — the homepage "Shop Baseline V01" card and
      the Baseline drop page closer. */
  baselineCollection: collectionUrl(HANDLES.baselineCollection),
  /** The /drops/first-light pieces grid. */
  shopQuarterzipBattleshipGray: productUrl('daybreak-quarterzip-battleship-gray'),
  shopQuarterzipDustyRose: productUrl('daybreak-quarterzip-dusty-rose'),
  shopJoggerMidnight: productUrl('frontrunner-jogger-midnight'),
  /** Homepage BASELINE intro card target — the Baseline editorial drop page. */
  baselineDrop: dropUrl('baseline'),
  /** The journal index (fallback nav). */
  journal: journalUrl(),
  /** Our Story — the homepage "Read the story" CTAs and the fallback nav's About. */
  ourStory: pageUrl('our-story'),
  /** The contact page (fallback footer nav). */
  contact: pageUrl(HANDLES.contactPage),
} as const;

/**
 * Display prices for the products the marketing surfaces name, keyed by the
 * `STORE_LINKS` entry that targets them (every color of a family shares one
 * price). Hand-typed copy that mirrors the live Shopify products (2026-08-25; First Light 2026-11-12)
 * — update here if pricing changes; the PDP and cart read Shopify directly.
 */
export const PRODUCT_PRICES = {
  shopShirts: '$72',
  shopShirtsMidnight: '$72',
  shopShorts: '$79',
  shopShortsMidnight: '$79',
  shopHat: '$42',
  shopQuarterzipBattleshipGray: '$117',
  shopQuarterzipDustyRose: '$117',
  shopJoggerMidnight: '$127',
} as const satisfies Partial<Record<keyof typeof STORE_LINKS, string>>;

/**
 * Content files mark membership CTAs with this href instead of a real path;
 * `common/Cta` turns it into a button that opens the `JoinDialog` on the
 * newsletter list (copy in content/join.ts).
 */
export const NEWSLETTER_HREF = '#newsletter';
