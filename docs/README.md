# Docs

Documentation for the 7Pacific Hydrogen storefront. Start with the root [CLAUDE.md](../CLAUDE.md) (conventions + entry point) and [README.md](../README.md) (setup/dev/deploy).

## Contents

- [architecture.md](architecture.md) — stack, request/data flow, code organization, the module pattern, env model, deployment.
- [META_PIXEL_TESTING.md](META_PIXEL_TESTING.md) — how to verify the Meta Pixel (DevTools, Pixel Helper, `pnpm test:pixel`, Events Manager) in 15 minutes.
- [runbooks/add-a-product.md](runbooks/add-a-product.md) — add or swap a product or color in Shopify, or add a header dropdown item (no deploy).
- [runbooks/add-an-athlete-card.md](runbooks/add-an-athlete-card.md) — give a signed athlete a 3D trading card: the config entry and the art on Shopify Files.
- [runbooks/creator-links.md](runbooks/creator-links.md) — creator discount links on 7pacificapparel.com and how to report visits and sales per creator (no deploy).
- [runbooks/order-webhook.md](runbooks/order-webhook.md) — the `orders/paid` webhook that sends each paid order to PostHog as `order_completed`: setup and how an order finds its visitor.
- [migration-playbook.md](migration-playbook.md) — **historical**: the process used to port the Liquid theme to Hydrogen (the port is complete).
- [decisions/](decisions/README.md) — Architecture Decision Records (the _why_ behind settled choices).
- [tech-debt-plan.md](tech-debt-plan.md) — the ranked cleanup backlog from the 2026-11-03 audit: twelve stacked PRs (dead code → docs → helpers → tokens → enforcement → structural), evidence per item, decisions pending, and what was deliberately left out.

## If you're working on X, read Y

| If you're…                                               | Read                                                                                                                                                                                                        |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Setting up the repo locally                              | [README.md](../README.md)                                                                                                                                                                                   |
| Learning the conventions (start here)                    | [CLAUDE.md](../CLAUDE.md)                                                                                                                                                                                   |
| Understanding how data flows                             | [architecture.md](architecture.md) · [.claude/rules/module-boundaries.md](../.claude/rules/module-boundaries.md)                                                                                            |
| Writing or changing a GraphQL query/fragment             | [.claude/rules/graphql-fragments.md](../.claude/rules/graphql-fragments.md) · the `hydrogen-storefront-client` skill in `.claude/skills/`                                                                   |
| Touching the cart, PDP form, analytics or request wiring | [decisions/0010-hydrogen-2026-10-library.md](decisions/0010-hydrogen-2026-10-library.md) · the matching `hydrogen-*` skill in `.claude/skills/`                                                             |
| Adding/naming a component or data helper                 | [.claude/rules/naming-conventions.md](../.claude/rules/naming-conventions.md)                                                                                                                               |
| Building UI / using a shadcn/ui primitive                | [.claude/rules/ui-components.md](../.claude/rules/ui-components.md) · [decisions/0006-shadcn-ui-for-headless-primitives.md](decisions/0006-shadcn-ui-for-headless-primitives.md)                            |
| Building a new feature / module                          | [architecture.md](architecture.md#the-module-pattern-how-features-grow)                                                                                                                                     |
| Adding or swapping a product/color in Shopify            | [runbooks/add-a-product.md](runbooks/add-a-product.md)                                                                                                                                                      |
| Giving a signed athlete a 3D trading card                | [runbooks/add-an-athlete-card.md](runbooks/add-an-athlete-card.md) · the whole flow (intake, art, Figma): [.claude/skills/athlete-card/SKILL.md](../.claude/skills/athlete-card/SKILL.md) (`/athlete-card`) |
| Changing the link-preview (share) image or video         | [.claude/skills/share-preview/SKILL.md](../.claude/skills/share-preview/SKILL.md) (also `/share-preview` in Claude Code)                                                                                    |
| Making a creator discount link or a creator report       | [runbooks/creator-links.md](runbooks/creator-links.md)                                                                                                                                                      |
| Orders and revenue in PostHog                            | [runbooks/order-webhook.md](runbooks/order-webhook.md)                                                                                                                                                      |
| Changing marketing copy / adding an athlete page         | [CLAUDE.md → Brand single-sources](../CLAUDE.md#brand-single-sources-change-once-applies-everywhere) · `app/content/athlete-signing/index.ts` header                                                        |
| Reading how the Liquid port was done (historical)        | [migration-playbook.md](migration-playbook.md)                                                                                                                                                              |
| Touching products or color swatches                      | [decisions/0005-color-as-separate-product.md](decisions/0005-color-as-separate-product.md) · [.claude/rules/common-pitfalls.md](../.claude/rules/common-pitfalls.md)                                        |
| Avoiding common bugs (nullability, waterfalls, secrets)  | [.claude/rules/common-pitfalls.md](../.claude/rules/common-pitfalls.md)                                                                                                                                     |
| Touching the Meta Pixel                                  | [META_PIXEL_TESTING.md](META_PIXEL_TESTING.md) · [decisions/0011-meta-pixel-as-bus-destination.md](decisions/0011-meta-pixel-as-bus-destination.md)                                                         |
| Adding env vars                                          | [architecture.md](architecture.md#environment--secrets)                                                                                                                                                     |
| Running the pre-PR gate / reviewing a PR                 | [.claude/commands/check.md](../.claude/commands/check.md) · [.claude/commands/review_pr.md](../.claude/commands/review_pr.md)                                                                               |
| Paying down debt / picking the next cleanup PR           | [tech-debt-plan.md](tech-debt-plan.md)                                                                                                                                                                      |
| Understanding why a choice was made                      | [decisions/](decisions/README.md)                                                                                                                                                                           |

## Keeping docs current

Docs are part of the change, not an afterthought — see [CLAUDE.md → Documentation discipline](../CLAUDE.md#documentation-discipline). If a code change makes anything here wrong, fix it in the same PR.
