# Common Pitfalls

Stack-specific traps for this Hydrogen storefront. Check these before opening a PR.

## Never put GraphQL or fetching in a component

Data is fetched in loaders/actions and passed down as typed props. A component that reads `storefrontClientContext` or defines a `gql()` document is in the wrong layer (and would ship the document to the browser) — see [module-boundaries.md](module-boundaries.md). The cart is the one client-owned dataset: read it with `useCart`, never a loader promise.

## Throw `notFound()` / `unavailable()`, not a bare `Response`

Missing handles and null results are `throw notFound('Product not found')` (404, rendered by the root ErrorBoundary inside the site chrome); a dependency the page can't render without is `throw unavailable('Shop unavailable')` (500). Both live in `lib/http.ts`, as does `describeRouteError` which the boundary renders from — never `throw new Response('…', { status })` inline, and never `throw new Error` for a miss (that is a 500). Read Storefront data with `queryStorefront` / `queryStorefrontOrThrow` so GraphQL `errors` are logged.

## Handle nullable Storefront fields

The Storefront API makes most fields nullable, and `noUncheckedIndexedAccess` is on. Don't assume presence.

```ts
// ❌ BAD — image / first node may be undefined
const url = product.featuredImage.url;
const first = collection.products.nodes[0].title;

// ✅ GOOD
const url = product.featuredImage?.url;
const first = collection.products.nodes[0]?.title;
```

## Don't expose private tokens to the browser

`PUBLIC_*` env vars are safe client-side; every `PRIVATE_*` var (the Storefront token, the Admin app's client ID and secret) is **server-only**, read only in `*.server.ts` and the request wiring. Never reference it in component code or pass it through loader return data.

## Avoid request waterfalls

Independent queries in a loader run in parallel; sequential `await`s serialize them.

```ts
// ❌ BAD — sequential
const product = await storefront.graphql(PRODUCT_QUERY, ...);
const recommended = await storefront.graphql(RECOMMENDED_QUERY, ...);

// ✅ GOOD — parallel
const [productResult, recommendedResult] = await Promise.all([
  storefront.graphql(PRODUCT_QUERY, ...),
  storefront.graphql(RECOMMENDED_QUERY, ...),
]);
```

## Defer below-the-fold data — and guard it

Critical (above-the-fold) data is `await`ed; below-the-fold data is returned as a promise and rendered with `<Suspense>`/`<Await>`. Deferred queries go through `deferQuery` (`lib/http.ts`), which logs and resolves to null so a failure doesn't 500 the page.

```ts
const recommended = deferQuery(
  storefront.graphql(RECOMMENDED_QUERY, { ..., cache: Cache.long() }).then(({ data }) => data)
);
```

## The root middleware has two silent failure modes

`handleShopifyRoutes` and `handleShopifyRedirects` must receive `routeTemplates` (handler-owned URLs and redirect targets come out wrong without it), and `requestContext.applyResponseHeaders(response.headers)` must run on every app response (Shopify's cookies and cache headers vanish without it — consent stops loading, checkout continuity breaks). Neither throws. If `GET /api/cart` returns the app's 404 page, the middleware isn't running at all.

## CSP, the nonce and analytics are app-owned

`lib/csp.ts` builds the header; `entry.server.tsx` generates the per-request nonce and provides it, and `root.tsx` sets it on `<ShopifyScripts>`, `<Links>`, `<ScrollRestoration>` and `<Scripts>` (ADR 0012 §3). A dropped nonce leaves pages rendering while hydration (cart, size picker, analytics) is silently dead — check the browser console for CSP violations after touching either. Analytics destinations (Shopify's, PostHog, the Meta Pixel) receive events only once Customer Privacy allows: a destination with no events in a consent-required region is working as designed, not broken. The Meta Pixel adds three of its own: `fbevents.js` is injected lazily from the first delivered event (never from `setup()`); Meta's script refuses unlisted domains (localhost, previews) — configuration, not a bug: docs/META_PIXEL_TESTING.md §0; and Automatic Configuration is off (`set autoConfig false` before `init`, why in `lib/analytics/meta-pixel.client.ts`) — a `POST` to `facebook.com/tr/` in DevTools means it crept back.

Three bus mechanics bite when touching the trackers (`components/analytics/Trackers.tsx`) or the PostHog bridge (`lib/analytics/posthog.client.ts`):

- **The bus buffers and replays.** Events published before a destination is ready are replayed when its `setup` resolves, so PostHog's `setup` must resolve only after the SDK is opted in, or the replay is silently dropped. `connectDestination` holds setup on its `ready` option; `posthog.client.test.tsx` pins the order (details: `lib/analytics/posthog.client.ts`).
- **PostHog's view events wait for a visible page.** posthog-js holds the initial `$pageview` while `document.visibilityState` is not `visible`, and Meta's in-app browsers load ad landing pages hidden, before the tap. The bus delivers at once, so `posthog.client.ts` sends `product_viewed`, `collection_viewed`, `cart_viewed` and the creator-link `creator_link_opened` through `whenVisible`; without it a preload nobody opened left a `product_viewed` in a session with no `$pageview`. The other destinations still receive the hidden view.
- **`ProductProvider` re-hydrates one render late.** Read the PDP's variant through `resolveSelectedVariant`, never `formVariant ?? product.selectedOrFirstAvailableVariant`, or `product_viewed` fires twice per swatch click (details: `lib/product/store.ts`). A size click's URL goes through `selectionTarget` in the same file, so unrelated params survive it.

Read `window.Shopify` through the selectors in `lib/shopifyRuntime.ts` (`getAnalyticsBus`, `getOpenCartAction`, `getUpdateCartAction`, `getCustomerPrivacy`, `getActiveCurrency`), never at the call site: its pieces arrive at different times, and those selectors are what `whenShopifyReady` polls.

## Everything in `<body>` renders inside `BodyRoot`

React 19 hydrates `<body>` with some tolerance: it skips a node it doesn't expect, but only when that node's tag differs from the tag React expects next. Instagram's iOS in-app browser can add a `<div>` to `<body>` before hydration. When the page's first element was also a `<div>`, React claimed the foreign node, failed hydration (minified error #418, all from Instagram on iOS), re-rendered the page and deleted the node. root.tsx `Layout` therefore wraps its children in `layout/BodyRoot`, a `<storefront-root>` custom element (`display: block`) that no other script makes. Keep new body-level content inside it. `ScrollRestoration` and `Scripts` stay outside, after it. `BodyRoot.test.tsx` pins the behavior. One side effect: `<body>` is a flex column, so the page sections used to be flex items, and each flex item contains its children's margins. Inside the block wrapper they don't, so an under-header hero's negative top margin now moves `<main>`'s top edge up by `--header-h` instead of moving only the hero. Nothing renders differently (every element measured at the same position on seven page types at 390 and 1440). It matters only if `<main>` itself ever gets a background or border.

## A rejected discount code stays on the cart

Shopify keeps an unknown code on the cart as `applicable: false` and answers with a `DISCOUNT_NOT_FOUND` **warning**, not a user error, on every later response. The store's discount forms resend every code on the cart, so a typo would raise the alert again on the next apply or remove. `CartDiscounts` therefore sends `nextDiscountCodes(...)` through `updateCart` from `beforeSubmit`, which drops the rejected code at the next discount change. Until then it sits on the cart unseen.

## Images through `common/Image`, prices through `common/Price`

`react/forbid-elements` rejects `<img>` outside `common/Image` (bundled SVGs carry a disable with a reason).

Render Storefront and Shopify Files images with the repo's `common/Image` (`<Image data sizes />`, `sizes` presets in `lib/imageSizes.ts`) and every money value with `common/Price` (`brand` / `compact` / `cart` formats) — never a bare `<img>`, never hand-formatted currency. `common/Image.test.tsx` pins the rendered `srcset`/`sizes`/inline-style contract. Its inline `width` + `aspect-ratio` **beats any `aspect-*` or `w-*` utility** on the call site (narrow a box with the `width="75%"` prop; fix its shape with the `aspectRatio` prop, which also crops the CDN candidates — `aspect-square` on a product photo is dead, which is how the collection cards once rendered at each photo's own height until `ProductCard` passed `aspectRatio="4/5"`), and the fluid vs fixed modes are documented in `common/Image.tsx`.

The image rule is not just a bandwidth nicety. A bare `<img>` pointing at a full-size CDN file makes every visitor's browser shrink a 20-megapixel photo to a card, and the GPU path browsers use for that aliases fine, regular textures (the knit on the quarter-zip) into visible wave bands. Re-uploading at a different size does not fix it; the only fix is an image delivered at the slot's own pixel size, which `<Image>` with `sizes` (and `aspectRatio` + `crop` for a cropped slot) does. Metafield JSON that carries plain URLs (`product_details`) still goes through `<Image src=...>`, not `<img>`.

`common/MediaSlot` complies: its `kind: 'image'` source is a `FilesImage`, so a content file states the file's intrinsic `width`/`height` (read off the file, not the old `?width=` value) and each caller passes `sizes`. Three things about it bite. `Image` goes fluid only through `data`, since `src` plus a numeric `width` selects fixed mode, which is why `MediaSlot` hands it `data`. The box stays on a wrapper div and the image fills it, because `Image`'s inline ratio would otherwise beat the responsive `aspect-*` flips. And the candidates are not cropped to the box: one CDN crop can't serve a box that changes ratio, and `crop` has no equivalent of `FOCUS.upper`, so `object-cover` and `FOCUS` choose the window. A source wider than its box therefore paints up to 12.5% wider than its box (a 3:2 file in a 4:3 cell), so `sizes` should state the painted width, as `OurStory`'s mounted photos do; the ladder's rounding does not reliably cover the gap.

To cap a slot's largest candidate below the source, pass the cap as `data.width`: no candidate is generated past it. The only bare `<img>` left are `common/Logo` and `product/TechStack`, which render bundled SVGs from `~/assets` with no CDN ladder to apply.

## Videos: `LazyVideo` below the fold, a plain `<video autoPlay>` in the first viewport

`LazyVideo` is for clips that start off screen; `MediaSlot` and `ContentMedia` render it unless told `eager`. A clip in the first viewport passes `eager` (the Hero, the `/drops/baseline` film): it has to start before hydration, and laziness saves nothing there. `LazyVideo` still has to survive starting in view (a reload scrolled down to it): its two observers then fire in the same frame in no guaranteed order, and setting `src` aborts a pending `play()`, which left the clip paused at frame 0 for good on 5 of 12 measured loads. So the player attaches `src` itself before playing. `preload="none"` means the file is first requested at that first play, not when `src` is attached.

## The "color = separate product" data model

Live products are **separate Shopify products per color**, not variants. The color family (names, hexes, sibling links) lives in Shopify product metafields (`custom.color_*`), read via `lib/product/colors.ts`. Don't assume color is a `ProductVariant` selectedOption, and don't hardcode color/handle maps in the app. The same goes for URL shapes, brand facts and display prices: build paths with `lib/urls.ts`, quote `BRAND.*` / `PRODUCT_PRICES` instead of retyping `$200`, `Designed in San Francisco` or `$79`.

## Tailwind traps that silently lose a style

`no-restricted-syntax` now rejects raw palette utilities, arbitrary `min-[Npx]:`/`max-[Npx]:` breakpoints (the PDP route is exempt until PR 12.1), hex colours in classes and Tailwind's default palette; a raw palette class is allowed with an `eslint-disable-next-line` reason. A literal `sizes="…"` warns toward `IMAGE_SIZES`.

These came out of the live-parity work; every one type-checks and lints clean.

**`text-*` and `leading-*` compose, and `cn()` is configured to let them.** In Tailwind v4 a named size emits `line-height: var(--tw-leading, <size default>)`, so one `leading-*` holds through every size step, responsive ones included. Stock `tailwind-merge` lists `leading` as a conflict of `font-size`, so a `text-*` deletes any `leading-*` before it; `lib/cn.ts` clears that conflict. The eviction removed brand leadings and defaults alike, so a default that was evicted before can apply now, as `DialogTitle`'s did. Write the leading once, and add a responsive `leading-*` only where the value changes. Merge classes through `cn`, never a bare `twMerge`, or the eviction comes back.

```tsx
// ❌ the repeats add nothing
<Heading className="text-4xl leading-[1.05] md:text-6xl md:leading-[1.05]" />
// ✅
<Heading className="text-4xl leading-[1.05] md:text-6xl" />
```

Between two `leading-*` the later one wins, and `asChild` makes that easy to miss: a Radix title's classes reach the child as its `className`, after `Heading`'s variant. `DialogTitle`'s `leading-none` would beat the brand `leading-[1.1]`, so `BrandDialogTitle` restates it.

**Live's Impulse breakpoints have named tokens.** The live theme flips at 769/1025 (one past Tailwind's `md`/`lg`) — use `impulse:` / `impulse-lg:` (defined in tailwind.css `@theme`) for surfaces that must flip exactly where live does.

**Breakpoints sort by unit first, then by width.** This holds for named and arbitrary variants alike: Tailwind emits em, then px, then rem, and orders by width within a unit, so `min-[50rem]:` lands between `md:` and `lg:` and `min-[769px]:` shares `impulse:`'s slot. A px breakpoint therefore emits ahead of every rem one, and it loses only to a narrower rem breakpoint on the same property: `impulse:` to `sm`, `hero-sm` or `md`, and `impulse-lg:` to those plus `banner` and `lg`. `impulse:` with `lg:` is fine, because `lg` is both later and wider. Give a new breakpoint a rem value (`--breakpoint-gutterless: 90rem`, `-hero-sm: 35rem`, `-banner: 53.75rem`) so it sorts by width with `sm`…`2xl`.

```tsx
// ❌ px emits before rem, so md:px-5 still applies at 1440
<div className="px-3 md:px-5 min-[1440px]:px-0" />
// ✅ one unit, so it sorts by width
<div className="px-3 md:px-5 gutterless:px-0" />
```

**A custom token in `cn()` needs registering, or merge misreads it.** tailwind-merge reads any unknown `font-*` as a font family, so `font-campaign` would evict `font-display-narrow`, and an unknown `rounded-*` wouldn't replace a stock one. `lib/cn.ts` registers both under `theme`. The brand `tracking-*` tokens aren't registered: two of them on one element both survive and CSS emit order decides, which is alphabetical after the arbitrary values. So `tracking-[0.3em]` loses to a variant's `tracking-header` (the footer titles render at 0.01em, whatever their class says), while `tracking-segment` would beat it. Measure the computed value when you swap one for the other.

**A preset `size` on `Heading` (or `scale` on `SectionHeader`) carries responsive steps** (`md:`/`xl:`) that a `className` can't override at those breakpoints. Pass `size="none"` when a page owns its whole scale.

**`aspect-*` plus `min-h-*` on an auto-width box widens the box, not just its height.** CSS transfers a min/max constraint through `aspect-ratio` into the other axis whenever that axis is `auto`, so `min-h-[50rem] aspect-[2400/1543]` on a full-bleed section becomes a 1244px _min-width_ and the page scrolls sideways on every narrower viewport. Give the box an explicit width (`w-full`) so there is nothing to transfer; `min-w-0` does not help. Measure `document.documentElement.scrollWidth` against `clientWidth` after any aspect-ratio change.

## The 3D athlete card (three.js / React Three Fiber)

`components/athlete-card/` is the one three.js surface (the footer's dither, below, is raw WebGL). Six things bite there:

- **three never reaches the server or other pages.** `AthleteCard` lazy-imports `AthleteCardScene.client` behind `import.meta.env.SSR`, so the server bundle has no three and the scene is its own chunk, loaded only on a page with a card. Import three or R3F only from modules under that lazy chunk; after a change, `grep -l WebGLRenderer dist/server/*.js` must find nothing.
- **Transmission refracts meshes, never the clear colour.** Without an opaque wall behind it, the acrylic refracts black. Anything inside the case must be opaque too: transparent meshes are drawn after the transmission pass and vanish behind the acrylic.
- **Tone-map everything the acrylic shows.** Every tone curve (ACES, AgX, the PBR Neutral we use) has a toe that darkens deep values, so light through the case lands darker than an untone-mapped backdrop and the case reads as solid black. The backdrop is tone-mapped and fed `untoneNeutral(ground)`, so it still lands on the night-field token at the stage edge.
- **The card is only ever seen through the transmission buffer.** So anything that softens that buffer softens the card art itself. Stock three picks a mip level from roughness (floored at 0.0525, so never 0) and filters with a cubic B-spline; together they blurred the card's type to about a quarter of its fine detail. `acrylicMaterial.ts` replaces that read with one bilinear sample at full resolution (a test fails if a three upgrade changes the line it patches), so roughness now shapes only the case's highlights. Leave `gl.transmissionResolutionScale` at 1. The low-quality path drops the pixel ratio to 0.75 of the screen's (2x → 1.5x), not to 1x, which halved the card's resolution on retina screens. It starts checking the frame rate only 2 s after the card appears, because loading stalls the first frames, and it steps down below 45 fps on any refresh rate. drei's default asked a 120 Hz laptop for 60 fps.
- **Input stays on the canvas.** `CardRig` listens on the canvas element only; the canvas wrapper alone is `touch-none`, and the wheel zooms only on a ctrl-wheel (trackpad pinch) or after the visitor has grabbed the card, so scrolling past the stage still scrolls the page. Don't move listeners to `window` or widen `touch-none` to the stage.
- **R3F props aren't DOM props.** `react/no-unknown-property` is off for `components/athlete-card/**` only (eslint.config.js). The card prints in its own palette (`card.palette`, one of `CARD_PALETTES` in `content/athlete-cards/palettes.ts`), not site tokens, and every generated surface reads it through `inks.ts`, so a literal color in `textures.ts` prints the same on every card; the stage around it (ground, glows) reads the night-surface tokens at draw time.

## The footer dither (raw WebGL)

`layout/FooterDitherBackground` draws the footer's video as an ordered dither with a cursor trail. Every knob is in its `SETTINGS`; colours are CSS variables in `tailwind.css`. Five things bite there:

- **It is on every page, so it stays raw WebGL.** Three.js would ship to every visitor. The engine is a dynamic import that runs when the footer is half a viewport away. Keep the `import.meta.env.SSR` return ahead of it, or the engine is bundled into the server build too.
- **The still is the fallback for everything.** `public/footer-dither.png` is always rendered; the canvas fades in over it. Reduced motion never loads the engine, and without WebGL or autoplay it removes itself. The PNG has `--footer-dot` baked in and is shown at exactly 2x its size: any other size blurs the grid.
- **`crossOrigin` goes on the video before `src`.** Without it WebGL refuses the CDN's frames. The CSP needs nothing: `media-src` falls back to `default-src`, which allows `cdn.shopify.com`.
- **Dots are whole device pixels.** The canvas is sized from `device-pixel-content-box`, and the dot side is rounded, or a 1.25x screen gets uneven dots.
- **`videoDensity` is the readability control.** The footer copy is 10.2px; raising it puts more dots behind the text. The trail is already dimmed over text by `trailOverText`.

## Server packages must have a workerd build

Oxygen and MiniOxygen run on workerd, not Node. A package whose default entry imports Node built-ins (`path`, `fs`, `process.cwd()`) fails at load with an opaque `MiniOxygen couldn't load your app's entry point` error. `posthog-node` is the known case, so import it from **`posthog-node/edge`**. The edge build has no AsyncLocalStorage — why and how the visitor is attached: [lib/analytics/posthog.server.ts](../../app/lib/analytics/posthog.server.ts).

## Runtime config beats `VITE_*`

`import.meta.env.VITE_*` is inlined at **build** time, so every Oxygen environment gets the same value. Anything that differs between Production and Preview (like the PostHog project key) is a `PUBLIC_*` Oxygen var, read from `context.get(oxygenContext).env` and passed to the client through the root loader.

PostHog has a second gate on top of the env: `getPostHogConfig` (`lib/analytics/posthog.ts`) returns `null` for `pnpm dev` and for any `*.myshopify.dev` host (Oxygen previews and the environments' own URLs) unless `PUBLIC_POSTHOG_DEV=true`, so our own testing never lands in the project as sessions — don't bypass it by reading the key somewhere else.

## Read the location from `url`, not `request.url`

Enforced by `no-restricted-syntax` in `app/routes/**`.

React Router 8 passes requests through untouched (the v7 `future.v8_passThroughRequests` flag, now the only behavior): loaders, actions and middleware receive the **raw** request, so on a client-side navigation or fetcher call `request.url` is `/products/x.data?_routes=…`, not `/products/x`. Every args object also carries `url: URL`, the normalized location with the `.data` suffix and `_routes`/`index` params removed. Routing logic — path checks, `searchParams`, `origin`/`hostname` for sitemaps and PostHog — reads `url`; `request` is for headers, method and body.

```ts
// ❌ BAD — `after` still parses, but the pathname has `.data` on data requests
const after = new URL(request.url).searchParams.get('after');
// ✅ GOOD
export async function loader({ url }: Route.LoaderArgs) {
  const after = url.searchParams.get('after');
}
```

Hydrogen's `handleShopifyRoutes` / `handleShopifyRedirects` match on `request.url` and know nothing about `.data`, so the root middleware (`lib/shopifyMiddleware.ts`) hands them a copy at the normalized `url` whenever the two differ. That copy carries **no body** on purpose: `new Request(url, request)` locks the original stream, and the newsletter fetcher's POST to `/api/subscribe` still has to read it. The only handler that reads a body (`/api/cart`) is a direct fetch, never a `.data` request, so it always gets the original object. Data requests are trailing-slash aware too: requests for `/a/b/` are `/a/b/_.data` (root: `/_.data`) — anything that pattern-matches `.data` URLs (CDN rules) must accept that shape.

## No `any`

`no-explicit-any` is a lint error (off only in generated `components/ui/`) — it hides type mismatches. Use `unknown` + narrowing, generics, or the generated types instead.

## Don't edit generated files

`.react-router/types/*` (route typegen) and the root `*-graphql-env.d.ts` files (the Hydrogen ts-plugin's schema environments, gitignored) are regenerated — never edit them.

## Hydrogen is a library now — don't reach for the classic framework APIs

Since [ADR 0010](../../docs/decisions/0010-hydrogen-2026-10-library.md) the repo runs Hydrogen 2026.10 (`^2026.10`). React Router 8 wiring (typed context keys, the ssr input, `oxygen.json`): [ADR 0012](../../docs/decisions/0012-react-router-8.md). `createHydrogenContext`, `hydrogenRoutes`, `hydrogenPreset`, `CartForm`, `useOptimisticCart`, `Analytics.Provider`, `<Image>`, `<Money>`, `<Pagination>`, `getSitemap*`, `storefrontRedirect` and `createContentSecurityPolicy` no longer exist; the packaged skills under `.claude/skills/hydrogen-*` are the version-correct reference (resync with `hydrogen skills sync` after a bump; `skills check` runs in CI, so never hand-edit or reformat them).
