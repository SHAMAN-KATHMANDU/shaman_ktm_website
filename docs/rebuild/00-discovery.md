# WP-00 Discovery: shamankathmandu.com luxury rebuild

> **Question numbering (added 2026-12-04, after the owner answered the decision page).** This report's own new questions were numbered Q-15 to Q-30 while the owner's decision page (https://claude.ai/artifact/BkjtswqJ9KfZtySmrLExbQ) used Q-15 to Q-31 for a partly different set. The decision page numbering is the one in use; answers are recorded in `DECISIONS-LOG.md` (D-80 onward). Mapping of this report's numbers: report Q-15 (admin theme landing order) and Q-22 (WP-00b safety fixes) were decided by Claude (see `STATUS.md`); report Q-16 → page Q-18 (D-99); report Q-17 → page Q-15 (D-85); report Q-18 → page Q-21 (re-asked: the first wording, page Q-16, was wrong); report Q-19 → page Q-20, Q-23, Q-24 (D-97 and round 2); report Q-20 → page Q-19 (D-96); report Q-21 → page A-2, A-3 (D-101, D-102); report Q-23 → page Q-17 (D-98); report Q-24 → page Q-31; report Q-25 → page Q-27; report Q-26 → page Q-28; report Q-27 → page Q-25, Q-26; report Q-28 → page Q-29; report Q-29 → page Q-30; report Q-30 → recorded as facts in `STATUS.md`.


Date: 4 Dec 2026. Spec: `docs/SHAMAN-LUXURY-REBUILD-SPEC.md` (v1, 4 Dec 2026).
Repo: worktree `.claude/worktrees/rebuild`, branch `rebuild/wp-00-discovery` = `origin/main` at `6611e25` (last commit on main 2026-11-16).
Nothing was edited, built, seeded, migrated or deployed. No `.env` file was read.

**Evidence labels used throughout**
- **[live]** seen on www.shamankathmandu.com or through the read-only MCP tools (`list_*`, `get_*`) on 4 Dec 2026.
- **[code]** read in the repo at `6611e25`. Code is not proof of what is deployed: that production runs exactly `origin/main` is **unverified** (only the 97 MCP tool names were matched).
- **[spec]** what the spec claims.
- **unverified** means nobody checked it.

Sources: three mapping reports in the scratchpad (`rebuild-discovery-code.md`, `rebuild-discovery-mcp.md`, `rebuild-discovery-live.md`), live screenshots and probes in `scratchpad/live/`, plus spot checks made for this synthesis (git branch comparison, token diff, colour counts).

---

## 1. Summary

1. **What exists.** One Next.js 16.2 app serves the storefront, the admin (`/sysuser`, 49 `page.tsx` files) and an MCP server (97 tools + 1 prompt) from one Postgres database, one stylesheet (`app/globals.css`, 1,434 lines) and one deploy. The storefront wears the "Stone Temple Trinity v3.0" tokens (bone/ink/gold, Cormorant + DM Sans, square corners).
2. **What the rebuild changes.** Tokens and type (gallery plaster + pine, Marcellus/Mulish/Mukta, no gold in UI), the chrome, one 4:5 product card, a new product page (details block, concierge "Reserve this piece", NPR + approximate USD), a CMS-editable "magazine" homepage, collection and material browsing, full Nepali parity, a brand-voice guide served by MCP, and a catalogue rewrite.
3. **Reusable.** The `/ne` routing and i18n gates, the data layer and DTO secrecy, `next/font` (already self-hosts; Mukta already wired), the square-corner rule, the carousel (Rail), the hero wall (ProductWall), breadcrumbs, JSON-LD, the online-stock contract, the WhatsApp helper.
4. **Missing in the data model:** `material`, `care`, `finish`; homepage wall (12), signature list, magazine blocks, material panels; `brandVoice`; an FX rate. `heroTiles` is capped at 4 in three places.
5. **Biggest risk 1: a merge to `main` is a production deploy**, migrations included, and rollback does not undo a migration. There is no staging. The spec says "do not deploy to production"; one PR per WP cannot be merged without deploying.
6. **Biggest risk 2: the admin shares the token file and the global CSS rules.** The owner asked for a properly Notion-themed admin. That theme already exists, unmerged and still moving, on `redesign/admin-departments` (theme commit `107f70f`; head `ecde157`, 26 commits ahead at the time of checking). It scopes admin colours, fonts and small corner radii with `:root:has([data-admin-theme])`. The rebuild base `6611e25` does not have it, so WP-01 landing first would restyle the admin, and even after it lands the unscoped focus ring and checkbox rules are shared. Nine admin branches edit `globals.css`. This WP-00 step added nothing to the admin (read-only).
7. **Biggest risk 3: commerce behaviour.** Live product pages show an enabled Add to cart on up to 287 of 288 priced products (untracked stock counts as in stock), not on 37 as F-04 says. WP-06's rule would hide Add to cart on about 250 products.
8. **Biggest risk 4: data-loss paths in CMS writes.** A site-settings save wipes the module flags; `update_product` and `update_homepage_config` are full replace (images, variations, draft status). WP-04 and WP-11 write through these.
9. **Also true today:** 12 homepage sections start at `opacity: 0` (F-08 confirmed); category pages cap at 48 products and collection pages at 24 (rings show 48 of 61); every page is `force-dynamic` with uncached catalogue reads (Lighthouse ≥ 85 is at risk).
10. **Spec vs reality:** most F-facts match; 9 are off (counts by one, F-04, F-07 gold, F-10 photo shape, F-17 stories). Sixteen new owner questions (Q-15 to Q-30) are listed in section 9; WP-01 should not start before Q-15, Q-16 and Q-22 are answered.

---

## 2. Stack and how things connect

### 2.1 Framework
- `next` 16.2.2, `react` 19.2.4, TypeScript 5, `tailwindcss` ^4.2.2 (`@tailwindcss/postcss`), `daisyui` ^5.5.19, `prisma` ^6.0.1 on Postgres 16, `zod` ^3.25, `sharp` ^0.35.3, `vitest` ^4.1.5, `lucide-react`. [code: `package.json`]
- Next 16 renamed middleware to **`proxy.ts`** (repo root). `next.config.ts:68` sets `output: "standalone"`.
- **`export const dynamic = "force-dynamic"` on the root layout** (`app/layout.tsx:4`): every page renders per request. This was a deliberate fix for stale CMS content (commits `e3936ca` #42 and `1cbd59a` #43).
- `pnpm verify` = typecheck + lint + vitest + `i18n:parity`. CI runs `pnpm verify` then `pnpm build` on every PR; `verify` is a required check on `main`.
- AGENTS.md rule 6: **every corner is square**, storefront and admin; `test/design/no-border-radius.test.ts` gates it and the `!important` catch-all at `globals.css:1365-1377` must stay. The spec is silent on corners, so the rule stands for the storefront. The round seal is a raster PNG (`components/site/layout/logo.tsx:27`) and is not clipped. The admin branch (`0a4dcb7`) changes rule 6 and the test so that small radii are allowed only under `:root:has([data-admin-theme])`; the storefront stays square.

### 2.2 Routing and `/ne`
- There is **no `[locale]` segment**. `proxy.ts:72-83` (`withLocale`) rewrites `/ne/*` onto the unprefixed route and sets the `x-locale: ne` header. Admin, API and upload routes are never localised (`proxy.ts:89-180`).
- Server code reads the locale with `getLocale()` (`lib/i18n/server.ts:8-15`); client components derive it from the URL (`splitLocale(usePathname())`), which is why `ProductCard` is a client component.
- Links use `localizeHref()` (`lib/i18n/locale.ts:60-66`) or `LocaleLink` (16 importers). Not localised: `app/account/wishlist/page.tsx:44,55,70`, `app/not-found.tsx:57`, `app/error.tsx:46`.
- The language switch is a plain `<a>` that reloads the page (`components/site/language-switcher.tsx:23-33`): a soft navigation would keep the old locale because `/ne` is a rewrite.
- DB `*Ne` twins resolve Nepali-first in `resolveI18nField()` (`lib/api/server/dto.ts:48-60`) and `pickLocalized()` (`lib/i18n/locale.ts:85-95`).
- UI strings: `lib/i18n/messages/en.json` and `ne.json`, 347 leaf keys each. **Parity is a CI gate** (`scripts/i18n-parity.ts`, `test/i18n/parity.test.ts`): a missing or empty Nepali key fails `pnpm verify`.
- About 19 hard-coded English `aria-label`s and several visible English strings bypass the dictionary (list in the code report §1.2; examples `header.tsx:61,121`, `products-listing.tsx:54-58` price tiers, `product-info.tsx:505-510`, `service-card.tsx:52`).
- hreflang `en`, `ne`, `x-default` (`lib/seo.ts:57-68`); sitemap has both locales (`lib/sitemap-locales.ts:12-24`).
- [live] `/ne` works; the nav, footer, headings and pager are Nepali. English leaks on `/ne`: category names without `nameNe`, element chips ("WOOD"), "Enquire on WhatsApp", price-filter labels, untranslated product names. Site config says `locales: ["en"]` (inert).

### 2.3 Styling
- **One stylesheet for storefront and admin**: `app/globals.css` (1,434 lines), imported by `app/layout.tsx:10`. No other CSS file exists in `app/`, `components/` or `context/`.
- Lines 1-5: Tailwind import plus `@plugin "daisyui" { themes: false }`. daisyUI classes are used only by `components/under-construction-page.tsx` (`btn`, `modal`, `modal-box`).
- **Trinity v3.0 lives only as the `@theme` block at `globals.css:14-96`** (its "laws" are a comment). There is no Trinity spec document in the repo; history is `a5306e7` (#104 storefront) and `1b98775` (#105 admin). Reusable from Trinity: the `@theme` mechanism, the square-corner rule, `--shadow-card`/`--shadow-lift`, `--ease-lux`, the Mukta wiring and the `:lang(ne)`/`.dev` Devanagari rules (`globals.css:154-166`). Replaced: every colour value and the Latin fonts.
- Fonts come from `next/font/google` (`app/layout.tsx:7,25-45`): Cormorant Garamond 300-600 + italic, DM Sans 300-700, Mukta 400-700. **`next/font/google` already self-hosts** (files served from the site's own domain; bundled doc `node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md`). Marcellus (400 only, no italic), Mulish and Mukta are all available there, so WP-01 swaps families in one file with no font files to commit.
- **The admin's Notion theme (unmerged).** Branch `redesign/admin-departments`, theme commit `107f70f` "feat(admin-ui): Notion-like admin theme" (2026-12-04). It adds `data-admin-theme` to `app/sysuser/layout.tsx` and a `:root:has([data-admin-theme])` block that re-points 21 existing colour tokens and adds 3 (`line-strong`, `warn-tint`, `warn-text`) (white page, `#37352f` text, Notion blue `#2383e2`/`#1867b7` in place of gold, etc.), both font stacks (system sans), shadows and `.font-display` weight on admin pages only. The storefront never renders `data-admin-theme`. The only colour tokens it does not re-point are the 12 `--color-el-*` element hues, which no admin file uses (grep: 0 hits in `app/sysuser`, `components/sysuser`, `components/ui`). It also adds `docs/ui/*` and many `components/ui/*` changes. At the time of checking the branch head was `ecde157`, 26 commits and 85 files ahead of `6611e25`, with commits landing during this run (Leads, Stock, Walk-ins, Dashboard). Commit `0a4dcb7` adds Notion-like radii (4-12 px) in the admin only and edits AGENTS.md rule 6 and `test/design/no-border-radius.test.ts` to match. It touches no storefront component, page, `lib/validation/schemas.ts`, `lib/mcp` or `prisma` file; the files it shares with the rebuild are `app/globals.css`, `AGENTS.md` and that test. **Still unscoped on that branch:** the focus ring (`:where(a, button, …):focus-visible`, base `globals.css:1431`), the checkbox and radio colours (base l.1399-1421) and `.select-flat`. They read `--color-metal-deep` and friends, which the admin block re-points, so they look right in the admin only while they keep reading those names. PR state is unverified. Eight other admin branches (`ui/auth`, `ui/catalog`, `ui/content`, `ui/customers`, `ui/leads`, `ui/orders`, `ui/people`, `ui/products`, 5-10 commits each) also edit `globals.css` and do **not** contain the Notion commit.

### 2.4 How the storefront reads the CMS
- `lib/api/index.ts` switches between `live` (Prisma, default) and `mock` (`data/mock`) on `PROJECTX_API_MODE`. `lib/api/live/*` are thin in-process wrappers over `lib/api/server/*` (no HTTP loopback since `ed663c9`).
- `lib/api/server/dto.ts` whitelists public fields; `wholesalePrice`, `costPrice`, `legacyImsCode`, `qrPayload` never leave the server.
- Client components fetch `/api/public/v1/*` (25 GET/POST routes, all `force-dynamic`) through `lib/api/browser.ts` (listing, stories filter, announcement, review/member/wholesale forms).
- Many readers call Prisma directly whatever the mode: `lib/site-content.ts`, `lib/site-modules.ts`, `lib/api/server/homepage.ts`, `site-shell.tsx:14-20`, `products/page.tsx:36-54`, page `generateMetadata`s, `products/[slug]/page.tsx:124`.
- **Site config** (`SiteConfig` row 1, JSON `data`): `homeCopy`, `nav`, `branding`, `contact`, `modules` (29 flags), `priceFilterTiers`, `themeTokens`, `branding.colors`. Cached with `unstable_cache`, tag `site`, 60 s; admin writes call `bumpTags()` → `revalidateTag(t, "max")` (`lib/api/server/respond.ts:49-51`). **`themeTokens` and `branding.colors` have no storefront reader** (explains F-07 "mode: dark" being inert).
- **Homepage config** (`HomepageConfig` row 1, JSON): `HomepageConfigSchema` at `lib/validation/schemas.ts:359-372`. `loadConfig()` (`lib/api/server/homepage.ts:76-83`) is uncached and called separately by up to 8 loaders per render (runtime count unverified).
- Products, collections, the product page and the homepage config are **uncached Prisma reads on every request**. No `"use cache"`/`cacheLife` anywhere; Cache Components are not enabled.

### 2.5 MCP server
- Endpoint `app/api/mcp/route.ts` (POST only; stateless Streamable HTTP, JSON responses). Factory and server instructions `lib/mcp/server.ts` (instructions at l.37-65; 27 tool modules, 1 prompt module). One file per domain in `lib/mcp/tools/*.ts`; input schemas reuse the Zod schemas from `lib/validation/schemas.ts`.
- Auth: OAuth 2.1 with dynamic client registration and PKCE S256 (`app/api/oauth/*`, `lib/oauth/*`); consent at `/sysuser/oauth-consent` grants `owner|editor|viewer` (not `staff`). Tokens are hashed `McpToken` rows; role capped to the creator's role. Reads require `viewer`, writes `editor`. Every write is audit-logged (`logAction`) and bumps cache tags. There are deliberately no delete tools.
- `get_product_listing_workflow` text is the constant `PRODUCT_LISTING_PROMPT` in `lib/mcp/prompts/product-listing.ts:10-122` (one edit changes both the tool and the prompt).

### 2.6 Images
- `next.config.ts:70-80`: `images.formats: ["image/webp"]` only (AVIF dropped for CPU on the 2 GB box); optimizer allows one S3 host plus YouTube/Vimeo thumbnails. Originals in S3 (`lib/s3.ts`, `lib/cms/media*.ts`); about 16 legacy product photos sit in `public/` with spaces in their names. No derivatives or grading at upload; resizing happens per request in the Next optimizer.
- 22 `next/image` uses in 18 storefront files (18 `fill` in an aspect box), 8 raw `<img>`. Card `sizes` set; `priority` on gallery main, hero tiles 0-1, energy hero, logo.
- Product boxes today are **3:4** (card, gallery, skeleton, wishlist); hero tiles are 4:5. [live] card image 197×263 at 1280; product main image 568×757.
- **Alt text is lost**: `ProductImage.alt/altNe` exist, but `dto.ts:223` returns images as bare URLs and `product-detail-view.tsx:33-36` sets every `alt` to `null`.
- `getProduct` loads images without a `variationId: null` filter (`lib/api/server/products.ts:96`), so variation photos may mix into the main gallery (unverified at runtime).

### 2.7 Deploy
- `Dockerfile`: three stages on `node:20-alpine`, pnpm 9.15.0, build in `PROJECTX_API_MODE=mock`; runtime copies `.next/standalone`, `public`, `prisma`, `data`, `lib`.
- `docker/entrypoint.sh:56-57` runs **`prisma migrate deploy` on every container start**; seed only when `RUN_DB_SEED=1` (prod compose default 0, `deploy/prod/docker-compose.yml:80`; `deploy.sh:79` passes `-e RUN_DB_SEED=0`).
- `.github/workflows/build-push-prod.yml`: **a push to `main` builds the image, pushes `ghcr.io/shaman-kathmandu/shamanktmweb:prod` and `:prod-<sha>`, SSHes to the Lightsail box and runs `deploy/prod/deploy.sh`** (pull → DB backup → migrate in a one-off container → `compose up` → health check → roll back the image on failure), then smoke-tests `/api/health`, `/`, `/products`, `/sysuser/login`. `paths-ignore` includes `**/*.md`, `deploy/**`, `test/**`, so a docs-only PR (for example `docs/rebuild/*.md`) does not deploy. `deploy/prod/README.md:47-51`: an image rollback does not undo a migration.
- Caution: the image tags are unconditional, so a `workflow_dispatch` on any branch still moves `:prod` in GHCR (only the deploy job is gated to `main`). Do not use it as a preview build.

### 2.8 Local preview (from `README.md:43-64`; not run)
1. `docker compose up -d db` (Postgres 16); `.env` from `.env.example`.
2. `pnpm install && pnpm db:deploy && RUN_DB_SEED=1 pnpm db:seed` (seeds `data/mock/*`, not the live catalogue; the mock data has three showrooms, see Q-18).
3. `pnpm dev` (may fall back to :3001, AGENTS.md rule 3).
- `PROJECTX_API_MODE=mock` needs no DB but is partial: homepage sections, hero tiles, site copy and modules call Prisma regardless and fall back to empty or defaults.
- There is **no hosted preview or staging** environment. A realistic preview with the real catalogue needs a copy of production data, which is sensitive (Q-16).

---

## 3. Route map

Public routes = `app/**` minus `sysuser` and `api`. S = server component, C = client. "Spec" refers to spec section 6 unless noted.

| Route | File | Data | What the spec does to it |
|---|---|---|---|
| `/` | `app/page.tsx` → `components/site/home/home-page.tsx` (S) | `getNavConfig`, `getHomeCopy`, `getSiteModules`, `getHomepageConfig`, `getHeroTiles` + per-section loaders in `lib/api/server/homepage.ts` | **Rebuild** to the 12-section order of 3.5 (WP-04). Remove values text, FAQ, element cards, stats row. Remove all 15 `data-reveal` wrappers (D-31) |
| `/products` | `app/products/page.tsx` (S) + `products-listing.tsx` (C) | `listProducts` (in-process), `listCategories`, `listElementsLive`, `priceFilterTiers` (direct Prisma, `page.tsx:36-54`); client refetch over `/api/public/v1/products` | **Restyle + new filters** (material, price band min/max, ready to ship) and quality-led default sort (WP-03). 24 per page, prev/next |
| `/products/[slug]` | `app/products/[slug]/page.tsx` (S) with `ProductDetailView`, `ProductInfo`, `ProductGallery`, `ProductTabs` (C) | `getProduct`, `prisma.review.aggregate`, `getRelatedProducts`, `getProductReviews` | **Rebuild** layout (D-60), DetailsBlock, PriceDual, concierge, no tabs, no SKU/tag chips, review block hidden at 0 reviews (WP-05/06/07) |
| `/categories/[slug]` | `app/categories/[slug]/page.tsx` (S) | `listCategories`, `listProducts({categorySlug, limit: 48})` (l.48), `listFaqs` | Restyle, filters (WP-03). **Fix the 48 cap / add paging**: rings shows 48 of 61 [live] |
| `/collections/[slug]` | `app/collections/[slug]/page.tsx` (S) | `getCollection(slug)` (default `limit = 24`, `lib/api/server/collections.ts:10,18`) | Cover image, title, subtitle (WP-08). **Fix the 24 cap**: animals-in-wood shows 24 of 25 [live]. Cover not rendered today |
| `/collections` | **none** (flag `modules.collectionsIndex` exists, `lib/site-modules.ts:29`) | needs a `listCollections` loader (only `getCollection` exists) | New index for the Shop panel and section 10.2 (WP-02/08) |
| `/energy`, `/energy/[slug]` | `app/energy/page.tsx`, `app/energy/[slug]/page.tsx` (S) | `listServices`, `prisma.service`, `listProducts`, practitioners, reviews | Dark band treatment, equal weight to shop (D-48). Services all `position: 0` → sorted by name [live] |
| `/stories`, `/stories/[slug]` | `app/stories/page.tsx` (+ C `stories-filter.tsx`), `app/stories/[slug]/page.tsx` | `listBlogPosts`, `listBlogCategories`, `getBlogPost`, `prisma.blogPost`, `listProducts` | Editorial layout. 10 published posts [live] |
| `/bundles`, `/bundles/[slug]` | `app/bundles/page.tsx`, `app/bundles/[slug]/page.tsx` (S) | `listBundles`, `getBundle` | Keep route, **hide links** while 0 bundles (footer default link at `lib/site-content.ts:486`) |
| `/pages/[slug]` (about, exchange, privacy, terms) | `app/pages/[slug]/page.tsx` (S) | `getPage`, `prisma.page` | Receives values text from home. [live] all four exist; Nepali missing (Exchange has no `titleNe`) |
| `/pages/faq` | `app/pages/faq/page.tsx` (S) | `listFaqs` | Receives the home FAQ |
| `/contact` | `app/contact/page.tsx` (S) | `listShowrooms`, `getSite`, `getHomeCopy`, `getBrandingExtras` | Four showrooms, WhatsApp per showroom. Already emits LocalBusiness JSON-LD (l.36-37) and a per-showroom WhatsApp link (l.131) |
| `/showrooms` | **none** | — | Nav proposal (section 4) has "Showrooms": new page or point at `/contact` (Q-04) |
| `/search` | `app/search/page.tsx` (S) + `search-client.tsx` (C) | full catalogue + blog per request (`app/search/paging.ts`, 100/50 per page, max 20 pages); `noindex` | Restyle only. `/ne/search` indexes English names (`page.tsx:29` passes no locale) |
| `/cart` | `app/cart/page.tsx` (C) + layout | `useCart` (localStorage) | Restyle only |
| `/checkout`, `/checkout/pay/[orderNumber]` | `app/checkout/*` (C) + layout | `useCart`, `useAuth`, customer API | **Restyle only; do not change logic** (spec 13). Fonepay red `#ce2027` is brand-mandated |
| `/account/{login,register,forgot,reset,dashboard,wishlist,orders/[number]}` | `app/account/*` (C) + layout | `useAuth` → `/api/customer/*`; wishlist in localStorage | Restyle only. Login/Create Account move behind one icon (WP-02). Wishlist button moves to the product page |
| `/wholesale` | `app/wholesale/page.tsx` (S) | `listWholesaleProducts`; footer link hidden while `modules.wholesale` is false | Restyle only; never show wholesale prices |
| `/nature`, `/nature/[element]` | `app/nature/*` | 308 to `/products?element=` (`proxy.ts:199-209`) | Keep the redirect. The elements explainer page (D-47, WP-08) needs a new route |
| `/upload/[token]` | `app/upload/*` | staff photo-upload sessions, `noindex` | Out of scope |
| system | `not-found.tsx`, `error.tsx`, `global-error.tsx`, `loading.tsx`, `products/loading.tsx`, `stories/loading.tsx` | — | Restyle; skeletons to 4:5 |
| feeds | `robots.ts`, `sitemap.ts`, `llms.txt`, `feeds/products`, `.well-known/oauth-*` | all `force-dynamic` | Keep; feed and JSON-LD gain new product fields (AGENTS rule 5) |
| `/ne/*` | proxy rewrite of all the above | `x-locale: ne` | Parity (D-70, WP-09) |
| **New routes the spec implies** | none exist | — | "By material" pages or filters (WP-08), private viewing and valley delivery pages or panels (WP-06), elements explainer (WP-08), `/collections` index, `/showrooms` (Q-04) |

---

## 4. Component inventory

64 files in `components/site/**` and `components/shared/**` [code]. Verdicts: **reuse** (as is), **restyle** (same component, new tokens), **replace** (rewrite), **remove**.

### 4.1 Spec section 7 list mapped to what exists

| Spec component | Existing basis | Verdict | Gap |
|---|---|---|---|
| Header | `layout/header.tsx` (C), `layout/mobile-menu.tsx` (C), `layout/account-entry.tsx` (C) | restyle + rework | Nav becomes Shop panel · Sessions · Stories · Showrooms behind one config. `NavConfig.headerLinks` (`lib/site-content.ts:469-474`) already is one config. Account entry shows two links signed out (`account-entry.tsx:58-75`) → one icon |
| Shop panel | none | **new** | Needs a `listCollections` loader |
| Footer | `layout/footer.tsx` (S) | restyle | Filters only `/wholesale` (l.63-64); add the same filter for `/bundles`. Four showroom addresses already rendered (l.137-150). Add the Exchange Policy link (missing live) |
| ProductCard (4:5) | `cards/product-card.tsx` (C), 10 importers | **replace internals** | Today 3:4, element chips with raw English slug (l.83-87), "New" from the `new` tag, WishlistButton (l.90-99), gold price, a non-link "Enquire on WhatsApp" span (l.132-134). Target: image + name + PriceDual only. Can become a server component if the locale is passed in |
| ProductGrid | none (the class string `grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5` is repeated in `products-listing.tsx:247`, `categories/[slug]/page.tsx:95`, `collections/[slug]/page.tsx:103`, `new-releases.tsx:32`, `featured-products.tsx:31`) | **new (extract)** | |
| Rail | `home/category-carousel.tsx` (snap + arrow buttons, l.36-60,144), `home/campaign-rail.tsx:67` (snap, no arrows) | reuse mechanics, generalise | Keyboard support on the track unverified |
| ProductWall | `home/hero-art-wall.tsx` + `lib/home-hero-tiles.ts` (tested) | extend | 8-12 tiles edge to edge, no headline; schema caps at 4 |
| MagazineBlock | none (`home/featured-story.tsx` is closest) | **new** | Needs homepage config fields |
| DarkBand | patterns only: `home/tagline-strip.tsx`, `home/trust-band.tsx`, footer `bg-ink` | **new** | On new `--band*` tokens |
| CollectionCover | offers-grid card (image fallback override → collection hero → first product, `homepage.ts:392-407`) | **new** | |
| MaterialPanel | `cards/element-card.tsx` pattern | **new** | No material field (section 6) |
| PriceDual | `formatNpr` (`lib/format.ts:1-4`, 18 call sites); `product-info.tsx:241,321,325` uses `toLocaleString()` instead | **new** | FX source (Q-03). Build NPR-first so it does not block |
| Gallery | `product/product-gallery.tsx` (C): 3:4 main, gallery is the sticky column (`md:sticky md:top-24`, l.39), 80 px thumbs | **replace** | D-60 reverses it (gallery scrolls, info sticks), zoom on click, real alt text |
| DetailsBlock | dimensions `<dl>` in `product-info.tsx:469-488` | **new** | Material, Element, Care, Finish |
| ReserveButton | WhatsApp button `product-info.tsx:502-504` + `lib/whatsapp.ts:35-65` | **replace** | Label "Reserve this piece", new prefill, two secondary links |
| AddToCart | `product-info.tsx:249-276,490-500` + `context/cart-context.tsx` | restyle + new rule | Show only per the WP-06 rule (Q-17) |
| ShowroomCard | inline in `app/contact/page.tsx:108-140`, footer list, `home/who-we-are.tsx` | **new (extract)** | `Showroom` type already has `whatsapp` |
| ServiceCard | `cards/service-card.tsx` (S) | restyle (dark variant) | Uses mock `data/mock/elements.ts` accent colours in live mode; literal "Enquire on WhatsApp" (l.52) |
| LanguageSwitch | `language-switcher.tsx` (C) | reuse logic, restyle | Localise the aria-label |
| FilterBar | `products-listing.tsx` + `product/element-chips.tsx` + `product/category-sidebar.tsx` | extend | Material, price band, ready to ship |
| Breadcrumbs | `shared/breadcrumbs.tsx` (15 pages) | restyle | aria-label "Breadcrumb" not localised |
| EmptyState | none on the storefront (inline `<p className="py-20 text-center">`); `components/ui/empty-state.tsx` is the admin's | **new** | Do not reuse the admin one (it carries the admin theme) |

**Spec components that do not exist at all (10):** Shop panel, ProductGrid, MagazineBlock, DarkBand, CollectionCover, MaterialPanel, PriceDual, DetailsBlock, ShowroomCard, EmptyState (ProductGrid and ShowroomCard exist only as repeated inline markup). Gallery and ReserveButton exist but are replaced.

### 4.2 Other storefront components

| Component | Verdict |
|---|---|
| `layout/site-shell.tsx` (21 importers), `layout/logo.tsx` (D-07), `locale-link.tsx`, `icons.tsx`, `scroll-to-top.tsx`, `layout/click-tracking.tsx`, `layout/pixel-route-events.tsx` | reuse |
| `layout/whatsapp-float.tsx` | restyle quieter (WP-02); today `bg-accent-deep` jade |
| `layout/announcement-bar.tsx` | reuse; colours come from the DB row (disabled live) |
| `shared/button.tsx` (22 importers) | restyle: `primary` = `bg-metal-deep` and `outline` = `border-metal-deep` today → ink/pine (D-12) |
| `shared/badge.tsx` | mostly retired with the chips |
| `shared/section-heading.tsx` (14), `shared/faq-accordion.tsx`, `shared/json-ld.tsx` (11), `shared/review-form.tsx`, `components/shared/status-pill.tsx`, `blog/markdown.tsx`, `blog/post-meta.tsx`, `service/practitioners.tsx`, `wholesale/*`, `cards/story-card.tsx`, `cards/bundle-card.tsx` | restyle |
| `shared/skeleton.tsx` | restyle to 4:5 |
| `shared/reviews-section.tsx` | change: always renders heading + form while `modules.reviews` is on (l.15-76); hide below 1 approved review, keep a "Write a review" link |
| `product/product-info.tsx` (512 lines) | split into DetailsBlock, AddToCart, ReserveButton, PriceDual; remove the chip row (l.293-305, incl. `energyOf(tags)` l.78-85) and the `SKU:` line (l.462-466) |
| `product/product-tabs.tsx` | remove (description on the page) |
| `product/related-products.tsx` | reuse as a Rail ("Frequently bought with" = 4 newest in same category) |
| `product/wishlist-button.tsx` | move to the product page (only importer today is the card, so the product page has no wishlist) |
| `product/product-detail-view.tsx` | replace layout (D-60) |
| `shared/scroll-reveal.tsx` | **remove** (D-31) |
| `home/*`: `new-releases`, `featured-products`, `services-preview`, `featured-story` | replace by Rail / signature band / sessions band / stories |
| `home/*`: `elements-grid`, `brand-strip`, `who-we-are`, `home-faq`, `member-circle(-form)`, `scroll-down-button`, `tagline-strip`, `trust-band`, `offers-grid`, `campaign-rail`, `clearance-section`, `hero.tsx` (264 lines) | remove from home (spec 3.5); harvest patterns as noted above |
| `components/under-construction-page.tsx` + `--uc-*` CSS | dormant (coming-soon mode); leave |

---

## 5. Hard-coded colours and fonts

Method: `rg`/`grep` for hex values, `rgb(`/`rgba(`, named Tailwind palette classes, arbitrary `[#…]` values, inline style colours and font strings over `app` (minus `sysuser`, `api`), `components/site`, `components/shared`, `components/under-construction-page.tsx`, `context`, `lib`, `data`. Counts are **lines** unless stated. The per-file hex counts were re-run for this synthesis and match the code report exactly. Admin directories were scanned only briefly (5.8).

### 5.1 The token block itself (allowed by WP-01)
- `app/globals.css:14-96` (`@theme`): 33 hex lines (the Trinity colour tokens) + 2 rgba lines (`--shadow-card`, `--shadow-lift`, l.81-82) + font tokens (l.92-94). This is where the new tokens go.

### 5.2 `app/globals.css` outside the token block, live storefront
Total in the file: 58 hex lines, 40 rgb/rgba lines.

| Line(s) | What |
|---|---|
| 143 | `::selection` uses `metal-tint` (gold) |
| 150-152 | `.font-display { font-weight: 600 }` (faux bold with Marcellus; keep it for `:lang(ne)`) |
| 191 | `.select-flat` chevron data-URI `stroke='%23575e59'` (a hex the hex regex misses) |
| 199-203 | `.display-heading em` italic in `metal-text` |
| 207-227 | `.hero-bg`: 5 rgba lines (gold washes `169,142,82` at 211, 216; bone scrims `250,249,243` at 221-223) + `url("/banner1.png")`; used by `hero.tsx:220`, `not-found.tsx:48`, `error.tsx:30` |
| 229-251 | dead `.sk-rv` / `.sk-d1-4` / `.sk-on` (no users) |
| 290 | `.admin-scrollbar` hover uses `metal` |
| 1289-1357 | scroll reveal + `.hero-load` (F-08; remove) |
| 1399-1421 | checkbox and radio use `metal` / `metal-deep` |
| 1431 | focus ring uses `metal-deep` |

### 5.3 `app/globals.css` under-construction block (dormant)
- About lines 293-1287: 17 hex lines in the `--uc-*` palette (299-344), 8 literal hex (`#fff` at 1091, 1178, 1198, 1235, 1278; `#c5d0c8` 1218; `#64756a` 1219; `#ccc` 1284) and 33 rgba lines. Used only by `components/under-construction-page.tsx` and the coming-soon branch of `app/not-found.tsx:20-36`. This is also the source of the `--uc-*` variables seen on the live `:root`.
- Check: 33 + 17 + 8 = 58 hex lines; 2 + 5 + 33 = 40 rgba lines.

### 5.4 Other files with hex values (79 lines in 13 files)

| File:line | Lines | What | Group |
|---|---|---|---|
| `components/under-construction-page.tsx` | 32 | SVG fills/strokes of the construction scene | dormant UI |
| `lib/home-accents.ts:17-41` | 16 | `sectionAccents` palette: gold `#7e6939`, green `#4d6759`, clay `#9c4136`, cream `#f4f2e9`, ink `#24302b` + fg/text maps; applied inline in `who-we-are.tsx:48,65`, `member-circle.tsx:31,36,40,55`, `campaign-rail.tsx:43,59`, `clearance-section.tsx:39,51`, `trust-band.tsx:24`, `offers-grid.tsx:70,81`. [live] the inline `backgroundColor:"#7e6939"` in the homepage payload comes from here | live UI (home; removed by WP-04) |
| `lib/email.ts:152-217` | 8 | dark-and-gold email HTML (`#0a0806`, `#f5efe3`, `#c4a35a`, `#8a7a55`, `#2b2318`) + `font-family:Georgia,serif` | transactional email (Q-24) |
| `data/mock/elements.ts:8-73` | 6 | element `accent` hex; **imported in live mode** by `cards/service-card.tsx:3,21,30,36`, `products/page.tsx:3`, `products/[slug]/page.tsx:15`, `proxy.ts:13` (slugs only) | live UI (service card stripe) |
| `app/global-error.tsx:36-37,55-56` | 4 | `#faf9f3`, `#24302b`, `#dcddd7` inline + `fontFamily: "system-ui, sans-serif"` (l.38) | live UI (renders without the stylesheet) |
| `app/checkout/pay/[orderNumber]/page.tsx:26,392,398,467` | 4 | `FONEPAY_RED #ce2027`, `text-[#0a0d12]` ×2; also `bg-white` (390, 395), `text-white` (429) | checkout, Fonepay brand (restyle only) |
| `lib/validation/schemas.ts:979-980` | 2 | announcement defaults `bgColor #c4a35a`, `fgColor #0a0806` | colour held in data |
| `components/site/layout/site-shell.tsx:48-49` | 2 | announcement fallback `#7e6939` / `#faf9f3` | live UI |
| `lib/mcp/tools/site.ts:374` | 1 | tool description "Defaults: bgColor=#c4a35a (gold)…" | MCP text |
| `lib/cms/product-export.ts:138` | 1 | `#ffffff` flatten for the Excel export | not UI |
| `data/mock/site.ts:9,14` | 1 + font | `colors.primary "#C4A35A"`, `themeTokens.mode: "dark"`, `fontFamily: "Cormorant Garamond, DM Sans…"` | mock seed |
| `app/layout.tsx:119` | 1 | `themeColor` `#5e8872` (coming soon) / `#faf9f3` | browser chrome |
| `app/checkout/page.tsx:356` | 1 | `bg-[#ce2027]` Fonepay dot | checkout, Fonepay brand |

### 5.5 Named Tailwind palette classes and arbitrary values (storefront)
- `bg-black` overlays: `cards/story-card.tsx:47,48`, `app/stories/page.tsx:72`, `app/stories/[slug]/page.tsx:139`, `home/hero.tsx:233`, `home/featured-story.tsx:42` (6).
- `bg-white`/`text-white` on the Fonepay pay page (3, listed above). The staff uploader (`/upload`) uses `bg-white`, `text-green-600`, `text-red-600` (not storefront).
- No `gray-`, `amber-`, `stone-` or other palette classes elsewhere.
- Arbitrary values that are token-driven (fine): `[var(--el)]`/`[var(--el-text)]` (`shared/badge.tsx:30`, `product/element-chips.tsx:56-57`), `[var(--color-surface)]` (pay page 341, 404, 470). Inline style colours via variables: `element-chips.tsx:60`, `not-found.tsx:23-24,36`. `announcement-bar.tsx:110` uses the DB `fgColor`.

### 5.6 Gold used through token classes (not hard-coded, but D-12 removes it)
- Storefront occurrences: `metal` 44, `metal-deep` 20, `metal-ink` 15, `metal-text` 62, `metal-tint` 16 = **157**. Admin: **142** (the Notion block re-points these names to blue on admin pages).
- Key places: `Button` `primary`/`outline` (`shared/button.tsx`, 22 importers); prices `text-metal-text` (`product-card.tsx:119`, `product-info.tsx:320`, `service-card.tsx:47`); active nav link and underline (`header.tsx:74-76`); cart count (`header.tsx:111`); focus ring, checkbox, radio (5.2).
- Files with the most gold lines: `review-form.tsx` 9, `member-circle-form.tsx` 8, `checkout/page.tsx` 7, `wholesale-enquiry-form.tsx` 6, `product-info.tsx` 6, `account/orders/[number]` 6, `category-sidebar.tsx` 5, `featured-story.tsx` 5, `contact/page.tsx` 5.

### 5.7 Fonts
- `app/layout.tsx:7,25-45`: `next/font/google` Cormorant Garamond (300-600, normal + italic), DM Sans (300-700), Mukta (400-700); variables on `<html>` (l.142).
- `globals.css:92-94`: `--font-display`, `--font-body`, `--font-devanagari` (the only font-family tokens).
- Outside the tokens: `app/not-found.tsx:22` (`var(--font-body), sans-serif`), `app/global-error.tsx:38` (`system-ui`), `lib/email.ts:152` (Georgia), `data/mock/site.ts:14`. `SiteConfig.themeTokens.typography.fontFamily` is validated (`schemas.ts:257-262`) but read by nothing.
- Conflicts with Marcellus (400 only, no italic): `font-display` is used about 101-104 times in 51-52 storefront files (two counts with slightly different scope); the global `.font-display { font-weight: 600 }` would make all of them faux bold. 7 `font-display italic` uses: `tagline-strip.tsx:20`, `footer.tsx:158`, `who-we-are.tsx:64`, `review-form.tsx:61`, `member-circle-form.tsx:84`, `wholesale-enquiry-form.tsx:82`, `stories/page.tsx:60`. Plus the hero `<em>` (`hero.tsx:154`) and 2 `font-display font-medium`.

### 5.8 Colours held in data (WP-01 cannot fix these in code alone)
- `Announcement.bgColor/fgColor` (DB; default gold; bar disabled live).
- `HomepageConfig.sectionAccents` (enum `gold|green|clay|cream|ink`, `schemas.ts:347-357`; live: gold except campaign green, clearance clay).
- `Element.accent` (DB; used inline by `element-card.tsx:25,30,40,50`) and `data/mock/elements.ts` accent.
- `SiteConfig.branding.colors` (`{primary:"#C4A35A", accent:"#F5EDD8", secondary:"#1f180a"}` live; edited at `app/sysuser/(authed)/site/page.tsx:590-596`; no storefront reader).
- `SiteConfig.themeTokens.mode: "dark"` (no reader).

### 5.9 Admin (outside the spec's scope; brief scan only)
- Hex lines: `components/ui/color-picker.tsx` 16, `app/sysuser/(authed)/products/[id]/page.tsx` 6, `components/sysuser/seo-panel.tsx` 4, `app/sysuser/(authed)/announcement/page.tsx` 4. Named classes: `text-red-500`, `text-red-400`, `text-emerald-400`, `text-black`, `bg-white` (1 each). Not checked line by line; the Notion branch may already change some.

---

## 6. CMS and MCP

### 6.1 Data the spec needs

| Need (spec) | Exists? | Where / note |
|---|---|---|
| `material` (D-75, WP-05, WP-08 filters) | **no** | No column anywhere. The listing SOP writes Material into the description markdown (`product-listing.ts:36`); nothing parses it back |
| `care` (D-75) | **no** | Same |
| `finish` (D-75, WP-05) | **no** | Same |
| `dimensions` | yes | `Product.dimensions Json?` `{length,width,height,diameter,weight,unit,weightUnit,note}` (`DimensionsSchema` `schemas.ts:444-456`); shown today (`product-info.tsx:469-488`) and in JSON-LD. Ring size has no field (goes in `note` or a variation) |
| `elementSlugs` | yes | `String[]`, Zod enum of the six (`schemas.ts:502-509`). Not a foreign key; `create_element` accepts any slug |
| material convention for browsing (WP-08) | **no** | Proposal: `materialTags String[]` from a controlled list (wood, brass, shell, stone, bamboo …) or a `material:<x>` tag (Q-19) |
| Homepage wall, up to 12 (D-40) | **partial** | `heroTiles` `.max(4)` (`schemas.ts:361`), `HERO_TILE_COUNT = 4` (`lib/api/server/homepage.ts:127`, admin `homepage/page.tsx:75`), test `home-hero-tiles.test.ts:61-70`, MCP text "up to 4" |
| Signature list, 8 (D-45) | **no** | Placeholder: the 4 `isFeatured` products [live] |
| Magazine blocks A/B/C (D-41) | **no** | |
| Material panels, 4 (D-46) | **no** | |
| New arrivals = created in last 30 days (D-43) | yes in DB | `Product.createdAt` indexed; the current fallback sorts by the broken `isNewRelease` flag (`homepage.ts:112-120`). `list_products` (MCP) does not return `createdAt` |
| Approved review count (3.7) | yes in DB | `Review.isApproved` indexed; no code computes per-product approved counts for hiding (unverified). [live] 0 reviews total |
| Image alt / altNe (9.11) | yes in DB | Dropped by the DTO (`dto.ts:223`) and the gallery (`product-detail-view.tsx:33-36`) |
| `brandVoice` (11.1) | **no** | Recommend a singleton Prisma model, not a SiteConfig key (SiteConfig strips unknown keys and is replaced whole) |
| FX rate (D-62) | **no** | Only `AdSpendDaily.fxRate` typed in by staff. No cron, no job runner (one in-process `setInterval` in `instrumentation.ts:35-54`). Proposal: append-only `ExchangeRate` table, lazy daily refresh on read, last good rate kept |
| Collections list (Shop panel, `/collections`) | **no loader** | `lib/api/server/collections.ts` has only `getCollection(slug)` |
| Collection cover | yes in DB | `Collection.heroImageUrl`; not rendered on `/collections/[slug]` |
| Showroom WhatsApp per showroom | yes | `Showroom.whatsapp`; [live] all four carry the same number |

**Proposed homepage config extension (spec 11.4), additive and optional:** `productWallIds` (max 12), `signatureProductIds` (max 8), `magazineBlocks` (max 3: key, imageUrl, imageAlt/Ne, heading/Ne, body/Ne, collectionSlug, productIds max 4), `materialPanels` (max 4: material, title/Ne, body/Ne, imageUrl). Keep every old key and `heroTiles.max(4)` readable. Must ship in **one PR** with the admin editor (`app/sysuser/(authed)/homepage/page.tsx` rebuilds its payload from state, so an old admin page would reset new keys to `[]`), the MCP reference checks (`lib/mcp/tools/site.ts:107-262`, better moved to a shared `lib/cms/homepage.ts` that the HTTP PUT also runs), new getters in `lib/api/server/homepage.ts`, and tests. `HomepageConfig` is a JSON blob, so there is **no SQL migration**, but the Zod schema strips unknown keys: the new content **cannot be written to the live CMS until the WP-04 code is deployed**.

**Structured product fields touch list** (AGENTS rule 5): `prisma/schema.prisma` + migration; `ProductSchema`; `lib/cms/products.ts` create/update (follow the `audioUrl` "omitted = keep" precedent, l.392-393, so older callers do not wipe it); DTO; `en.json`/`ne.json`; JSON-LD and `app/feeds/products/route.ts`; seed; admin product editor; MCP `create_product`/`update_product` descriptions; `NE_FIELDS.Product` (`lib/mcp/tools/nepali-fields.ts:26-31`; `test/lib/mcp-nepali-fields.test.ts:58` fails on an unregistered `*Ne` column).

**brandVoice plan** (WP-10): model `BrandVoice {id=1, markdown, version, updatedAt, updatedBy}`; service `lib/cms/brand-voice.ts` using `upsert` with `version: { increment: 1 }`; admin page `app/sysuser/(authed)/brand-voice/page.tsx` + `app/api/sysuser/brand-voice/route.ts` (GET viewer, PUT editor); nav entry beside "Brand & SEO" (`components/sysuser/admin-shell.tsx:141` at `6611e25`; the Notion branch rewrites the admin nav into one config, so re-check there); MCP `get_brand_voice` (viewer) and optional `update_brand_voice` (editor); the instruction line after `server.ts:55`. **Production runs with `RUN_DB_SEED=0`, so a seed will not create the row**: `get_brand_voice` must fall back to a bundled default. The bundled text must live under `data/` or `lib/` (the runtime image does not copy `docs/`, `Dockerfile:71-80`).

### 6.2 MCP coverage, summary
- **97 tools + 1 prompt**: 51 read (50 at `viewer` + the unchecked static workflow tool), 46 write (all `editor`). Names match the deployed connector; deployed behaviour unverified.
- **Covered (create/read/update):** products, categories, elements, bundles, collections, blog posts, blog categories, blog tags (rename), pages, services, FAQs, practitioners, showrooms, redirects, reviews (list, approve), media (upload, sign/confirm, attach, reorder, list, update), upload sessions, site config, homepage config, modules, announcement, Nepali audit/patch, orders (list, get, status), customers (read), member leads (list, status), admin activity (read).
- **Read-only by design:** stock (levels, movements), CRM leads, sales, B2B accounts/deals/payments, footfall, social metrics, ad spend, delivery log. Server instructions l.63-64: "Stock is never written through MCP".
- **Excluded by design (keep):** all deletes (19 route files), auth, users, MCP tokens, OAuth clients and consent.

### 6.3 Missing tools ("make MCP access each and everything proper")
Safe reads and content writes (lib functions already exist):
1. `list_staff` (other tools take staff ids, nothing lists them).
2. `get_b2b_account` (`lib/b2b.getAccount`, l.901), `get_b2b_deal` (`getDeal`, l.1007; stage history + quote lines), `list_b2b_tiers` (`listTiers`, l.1067; tier terms are hard-coded in a tool description today).
3. `list_content_log` (`lib/marketing.listContentLog`).
4. Lookups: `list_lead_sources`, `list_payment_methods`, `list_couriers` (filters on `sourceId`/staff ids have no lookup).
5. `list_stock_pools` (low).
6. `create_review` (staff testimonial; admin `reviews` POST, no staff id needed).
7. Bulk `set_product_flags` (mirrors admin `products/featured` PATCH): WP-11 must reset `isNewRelease` on 134 products; otherwise 134 full-payload `update_product` calls.
8. Narrow `set_product_copy {id, name?, description?, seoTitle?, seoDescription?, tags?}` so the WP-11 rewrite cannot wipe images or variations or republish drafts.
9. WP-10: `get_brand_voice`, `update_brand_voice`. WP-07 (optional): read-only `get_exchange_rate`.
10. Low: `nav-targets` lookup; products export (heavy, not worth it).

Writes that need an owner decision (Q-21): CRM create/update/status/follow-ups, sales draft/confirm/void, B2B accounts/payments/deals/stages/quote lines, lead conversion, member-lead promote, footfall, social metrics, ad spend, content log, CSV import, delivery events, staff create/update, stock count and transfers. They conflict with `server.ts:63-64` and spec 13, and need a staff identity first (`McpContext` has none; path: `McpToken.createdByUserId` → `Staff.adminUserId` → `findActingStaff`, `lib/staff/index.ts:13`).

### 6.4 Inconsistent or wrong (fix list)
1. **Data-loss bug:** saving site config wipes the module flags. `SiteConfigSchema` (`schemas.ts:245-294`) has no `modules` key (confirmed) and both `PUT /api/sysuser/site` and `update_site_config` (`site.ts:53-58`) replace `data` whole. [live] `get_modules` returns `{}`, so today every flag is at its code default and nothing is lost yet; the bug bites on the first flag someone sets, or if `brandVoice`/FX were stored in SiteConfig.
2. **Data-loss bug:** the admin homepage save drops `badgeLabelNe` (`homepage/page.tsx:84-95, 210-221`).
3. `wholesale` flag is in `lib/site-modules.ts:39,71` but not in `ModulesSchema`: nobody can turn it on.
4. HTTP homepage PUT does not check references; MCP does.
5. `update_modules` merges without `DEFAULT_MODULES` (`site.ts:323-326`); `get_modules` returns stored flags only, so an agent cannot see defaults.
6. **Full-replace hazards:** `update_product` deletes and recreates all images (`lib/cms/products.ts:487`), deletes variations left out without stock history (l.425-482), and resets omitted fields (`status` → published, flags → false, `elementSlugs`/`tags` → [], `dimensions` → null; `schemas.ts:529-538`). `update_collection`/`update_bundle` recreate their join rows. `update_homepage_config` resets omitted keys. The protocol line "Updates take the FULL object" is also untrue for `update_modules`, variations, `set_nepali_fields` and the image tools.
7. `create_product` defaults to `status: "published"` (`schemas.ts:535`) against the "prefer drafts" instruction (l.49); listing SOP step 3 also says `status: published`.
8. Listing SOP (`product-listing.ts`): Element "Earth / Water / Fire / Air / Ether" (l.32, F-14); "made in Kathmandu" in Material (l.36); "Energy:" line with no slot in 9.5; tags include "Shaman Kathmandu" (l.54); hard-coded `bracelets = "cat-bracelets"` (l.51); alt example "Gold Turtle Charm Bracelet on wrist" breaks 9.11; prompt description (l.130) says "Element/Energy/Material/Care format". The spec's quoted tone line differs slightly from the code (l.121 ends "…not AI-sounding"). No test pins this text.
9. `create_element` accepts any slug while products/services only accept the six (`schemas.ts:502-509, 928`).
10. `list_showrooms` does not filter `active`; `ShowroomSchema` lacks `active`/`type`, so MCP cannot close a showroom.
11. Announcement description advertises gold defaults (D-12); `sectionAccents` enum is gold-first.
12. `list_crm_leads`/`list_footfall` examples name `thamel | gongabu` only.
13. `create_upload_session` caps `productIds` at 20; SOP says "[all draft ids]".
14. `list_missing_nepali` (`nepali.ts:64-68`): counts a row missing even when the English source is empty; no status filter (drafts count); includes the `online` pool showroom; cannot audit `ProductImage.altNe`, `Service.whatToExpectNe`, SiteConfig `homeCopy*Ne`/`nav*Ne` or any HomepageConfig JSON twin. It cannot prove WP-09's "published" criterion as it stands.
15. **Role mismatches** (admin HTTP vs MCP): `list_admin_activity` owner vs **viewer** (pinned owner-only by `test/lib/route-guards.test.ts:139`); orders and customers staff vs **viewer** (a viewer token reads customer name, email, phone: `orders.ts:40-53, 86-88`); order and member-lead status writes staff vs editor. OAuth consent cannot grant `staff`.
16. No redirect is created when a slug changes (no redirect code in `lib/cms/products.ts`); WP-11 must create them explicitly.
17. Comment drift: `ProductVariation.dimensions` says "length, breadth" (`schema.prisma:192`) but the schema uses `width`. No money unit mismatches found (all whole NPR `Int`).

---

## 7. Spec vs reality

### 7.1 Every F-fact checked against live (4 Dec 2026)
Scopes: **all** = every CMS row (incl. drafts, archived); **pub** = `status: published`; **front** = what the storefront shows (pub + page limits).

| ID | Spec | Live | Verdict |
|---|---|---|---|
| F-01 showrooms | Four: Thamel, Gongabu, Jhamsikhel, Gatthaghar | `list_showrooms`: 4, all active; `/contact` and footer show 4. Jhamsikhel and Gongabu share `position: 1`; `nameNe`/`addressNe` null on all four. Repo mock seed has **three** (Jhamsikhel removed by `a0365b8`, 2026-07-20) | **Match live; repo differs** (Q-18) |
| F-01 tagline | "Curated in Kathmandu. From the world. For the world." | Same in site config and home `<h1>` | Match |
| F-01 WhatsApp | +977 982-015-1135 | Same in config, footer, product links; all 4 showrooms use the same number | Match |
| F-01 payment | COD + Fonepay QR | Not checked (checkout off-limits); Fonepay code exists | Unverified |
| F-01 languages | EN + `/ne` | `/ne` works; site config `locales: ["en"]` (inert) | Match; config inconsistent |
| F-01 services | Tibetan Bowl Therapy 2,500 · Private Sound Healing 3,500 · Stupa Sound Healing 5,000 | Prices match. CMS names "Sound Healing Session (Private)" (45 mins), "Sound Healing (Stupa)" (60 min), "Tibetan Bowl Therapy" (60 min); all `position: 0`; all element `metal` | **Names differ** (Q-25) |
| F-02 statuses | 349 pub, 12 draft, 1 archived (362) | 349 pub, **13** draft, 1 archived = **363** | Off by one |
| F-02 other | 21 categories, 9 collections (8 new), 0 bundles | 21; 9 (8 created 2026-12-04, `ganesha-wooden-statues` 2026-08-12); 0 | Match |
| F-03 range | NPR 350-75,000, median 2,250 | pub: 350-75,000, median 2,250 over 288 priced | Match |
| F-03 bands | <1,000: 55 · 1-3k: 106 · 3-10k: 60 · 10-30k: 47 · 30k+: 21 · enquiry: 61 | pub: **54** · 106 · 60 · 47 · 21 · 61 (= 349). The spec's bands add to 350 | Off by one |
| F-04 online stock | 37 products have online stock and show Add to cart; the rest show Enquire on WhatsApp | 37 pub have MCP `onlineStock > 0` (38 all). But MCP `onlineStock` sums variations, so **every product without variations reads 0**. Product pages show an **enabled Add to cart on 13 of 13 sampled pages, 9 with `onlineStock` 0**; upper bound **287 of 288** priced pub products (only `woven-rope-lounge-chair`, `stockQuantity` 0, is disabled). Cards never show Add to cart. Cause [code]: `product-info.tsx:186-190` (`stockQuantity` null = untracked = in stock) and `:490` | **Mismatch** (Q-17) |
| F-05 jewellery | 177 (rings 63, bracelets 55, necklaces 40, earrings 19) | all: 177, same split. pub/front: **168** (61, 50, 38, 19) | Spec counts all statuses |
| F-06 elements | earth 155, wood 111, water 91, metal 89, air 33, plant 11 | pub: 155, 111, **90**, 89, 33, 11; 3 pub rows have no element | Water off by one |
| F-07 ground/text | `#faf9f3`, `rgb(36,48,43)` | Computed body `rgb(250,249,243)`, text `rgb(36,48,43)`; `--color-bone #faf9f3`, `--color-ink #24302b` | Match |
| F-07 gold | `#C4A35A` | Not in the homepage's stylesheets. Only in `branding.colors.primary` (no reader) and the disabled announcement `bgColor`. UI golds: `#a98e52`, `#7e6939`, `#7a6638`. Seal colour not sampled | **Mismatch** |
| F-07 green CTAs | Green CTAs | Primary CTAs ("Explore natural products", "Add to cart") are gold-brown `#7e6939`; only WhatsApp buttons are green `#4d6759` | **Partial** |
| F-07 fonts | Cormorant Garamond + DM Sans | Same; **Mukta also loaded** | Match (+ Mukta ready) |
| F-07 mode | `themeTokens.mode: "dark"`, renders light | Confirmed; nothing reads `themeTokens` | Match |
| F-08 length | ~13 screens, 10,227 px at 1024 | 10,260 px at 1024×800 (10,242 at 1024×768); 10,818 at 1280; 14,270 at 375; `/ne` 10,629 at 1280, 13,835 at 375 | Match |
| F-08 reveal | Sections fade in from `opacity: 0` | **12 `[data-reveal]` wrappers at opacity 0 on load**; fast scroll left 6 (1024) / 7 (1280) at 0. Code has 15 wrappers (`home-page.tsx:55-69`); the 3 extra are default-off modules (`homeCampaignRail`, `homeClearance`, `homeMemberCircle`), so 12 render | Match |
| F-08 hero late | Hero tiles appear late | Not measured; [code] `.hero-load` starts the whole hero grid at opacity 0 (`globals.css:1342-1345`, `hero.tsx:146`) | Unverified (code consistent) |
| F-09 photo styles | Three styles | Dark scenes and warm backdrops seen; not counted | Partly seen |
| F-10 cards | Element chips, wishlist, name, price, "Enquire on WhatsApp" link | Matches, but the WhatsApp label is a `<span>` inside the card's product link, not a WhatsApp link; card image is **3:4** (197×263 at 1280) | Mostly match |
| F-10 product page | SKU chip `2.351`, one square photo, description in a tab, review form at 0 reviews | Chip row "WOOD · STATUES · 2.351": the `2.351` chip is a **tag** (119 pub products carry their SKU as a tag) rendered by `energyOf(tags)`; some pages also print "SKU: …" by the stock line. Main photo **3:4** (568×757), and many products have 2-8 photos. Description under a single "ABOUT" tab. Review form on every page; 0 reviews | **Photo shape and count differ** |
| F-11 nav | Home, Natural Products, Energy Sessions, Shaman Stories, search, wishlist, cart, Login, Create Account, language | Exactly that at 1280; logo + नेपाली + menu at 375 | Match |
| F-11 footer | Links to empty Bundles | Yes; **no Exchange Policy link** although `/pages/exchange` exists | Match (+ gap) |
| F-12 flags | 134 `isNewRelease`, 4 `isFeatured` | pub 134 (135 all); 4 featured, all pub, shown as "Featured this month" | Match |
| F-13 names | 56 "Handmade/Hand-", 22 sizes, 9 quoted; listed slips | 56; 22 (35 counting weights/carats); 9 (3 straight, 6 curly); all five slips present. **Missed:** "Premium Handcrafted Natural Grain Wooden Platter Set" (banned word), "Ganesh Folding Panel" and "Hand-carved Wooden Ganesh Statue" (spelling) | Match + more |
| F-14 workflow | Healing focus, anti-luxury tone, Earth/Water/Fire/Air/Ether | All present. Also: step 3 publishes directly, Material says "made in Kathmandu". `list_elements` has only the six; that Fire/Ether fail to save was not tested (it would be a write), but Zod rejects them [code] | Match |
| F-15 exchange | Final; damage only, 72 h | `/pages/exchange` says so | Match |
| F-16 email | `shamankathmandu@gmail.com` | Site config and `/contact` | Match |
| F-17 stories | Two episodes, both 13 May 2026 | **10 published posts**. Episode 01 dated **2 May 2026**, Episode 02 13 May; 8 guides dated 16 Nov 2026 (all without Nepali). Home shows the 2 episodes via `featuredPostIds` | **Mismatch** (Q-26) |

### 7.2 Section 10 (CMS state) checked
- 10.1: `3-shell-rope-bracelet-test` is draft (shares SKU `1.216` with a published product); all 21 categories have `imageUrl` (2 point at `/public` files); `heroTiles` = the four collections (only tile 1 has an `imageUrl`; the others fall back to the collection hero); `isFeatured` still 4. **Match.**
- 10.2 collections: counts and positions match. **`subtitleNe` is missing on all 9** (WP-09 says "the eight new"); `ganesha-wooden-statues` also lacks `titleNe` and has a generic subtitle "Curated by Shaman Kathmandu". `seoTitle`/`seoDescription` null on all 9. `sound` uses a site-relative hero PNG.
- 10.3 categories: the spec says "published products" but its numbers are the **all-status** `_count`. Published differs for necklace 38, wall-decor 14, rings 61, statues 37, bracelets 50 (the spec's bracelets 54 matches neither scope). 11 categories lack `nameNe`.

### 7.3 Where the spec and the codebase disagree (guardrail: stop and ask)
Each is a question for the owner in section 9.

| # | Spec says | Codebase / live says | Question |
|---|---|---|---|
| 1 | Four showrooms (F-01) | Live has 4 active; repo commit `a0365b8` "remove Jhamsikhel showroom" removed it from the seed and mock data and asked for the live row to be deleted; `contact.address` names only Thamel and Gongabu | Q-18 |
| 2 | Only 37 products show Add to cart (F-04); WP-06 "`onlineStock > 0` → Add to cart" | Up to 287 priced products show an enabled Add to cart; untracked stock (`null`) counts as in stock | Q-17 |
| 3 | "Do not deploy to production"; one PR per WP, then the next | Any code merge to `main` deploys to production with migrations; no staging | Q-16 |
| 4 | WP-01: "no hard-coded colours or font names remain outside the token file" | Fonepay brand red in checkout (restyle-only), transactional email HTML, the dormant under-construction page, `global-error.tsx` (renders without CSS) | Q-24 |
| 5 | WP-01 tokens are the single theme source for the site | The same token file drives the admin; the owner's Notion admin theme is on an unmerged branch that depends on keeping the Trinity token **names** | Q-15 |
| 6 | D-44 default sort "highest quality first" | No quality signal exists; `Product.position` exists but no listing uses it | Q-20 |
| 7 | WP-05 "structured `finish` if it does not exist"; D-75 Material/Care too | None of material, care, finish exist; adding them is a migration on merge | Q-19 |
| 8 | F-01 service names | CMS names differ | Q-25 |
| 9 | Homepage "Stories: latest two" (3.5 §12) with F-17 "two episodes" | 10 posts; the latest two by date are guides, not the episodes | Q-26 |
| 10 | D-63 prefill "product name, SKU, URL, chosen showroom" | 82 pub products have no SKU, 29 SKUs are shared, one is "(will update soon)"; one WhatsApp number for all showrooms; no showroom chooser exists; today's prefill also includes the price | Q-27 |
| 11 | F-07 "fix the `themeTokens.mode` mismatch" | `themeTokens` and `branding.colors` are read by nothing | Q-23 |
| 12 | 10.4 "Prefer drafts when creating" | `create_product` defaults to published and `update_product` without `status` republishes a draft | Q-22 |
| 13 | Spec F-facts as written | Nine are off (7.1) | Q-30 |

Smaller code-vs-spec notes that need no decision: the "New" badge comes from the `new` tag, not `isNewRelease` (`product-card.tsx:48`); the product page has no wishlist today (the spec assumes it does); the footer already renders four showroom addresses; the workspace note "online checkout writes `ProductVariation.stock` directly" is outdated (code uses the online stock-ledger pool, `lib/stock/constants.ts`, `lib/orders/index.ts:14-15`).

---

## 8. Risks (ranked)

1. **Merge = production deploy.** `build-push-prod.yml` deploys every code merge to `main`; `entrypoint.sh` runs `prisma migrate deploy` on start; rollback does not undo migrations. WPs that add migrations: WP-05/08 (product fields), WP-07 (`ExchangeRate`), WP-10 (`BrandVoice`). There is no staging and the local seed is mock data. **Mitigation:** owner decides the preview and merge policy before WP-01 (Q-16); keep migrations additive and nullable; docs-only PRs (`*.md`) do not deploy.
2. **Shared tokens with the admin, nine admin branches in flight.** At `6611e25` the admin has no override, so a WP-01 retheme restyles all 49 admin pages. The Notion branch fixes that only if it lands first, and only if WP-01 keeps every Trinity token name it re-points (`bone`, `cream`, `surface`, `ink`, `ink-soft`, `line`, `line-strong`, `metal*`, `accent*`, `rakta*`, `info*`, `disabled`, `warn-*`): Tailwind generates `bg-metal-ink` and the like only while the name is in `@theme`. All nine admin branches edit `globals.css`; eight lack the Notion commit (merge conflicts). **Mitigation:** land the Notion theme first (Q-15); in WP-01 add new storefront names (e.g. `ground`, `band`, `band-tile`, `band-ink`, `band-mute`, `mute`) and move storefront files off `metal*`, rather than deleting names; re-pointing base `surface`/`ink`/`line`/`accent` is safe once the admin block overrides them. Third condition: shared global rules (focus ring, checkbox, radio, `::selection`, `.select-flat`) must either be scoped to the storefront (for example `:root:not(:has([data-admin-theme]))`) or keep reading token names the admin block re-points with the same meaning. Re-pointing the focus ring to `--color-accent`, for example, would turn the admin's focus ring green, because the admin maps `accent` to its success colour.
3. **Commerce behaviour change in WP-06.** Today's live rule lets up to 287 products be added to cart; the spec's literal rule allows about 37. Either choice changes what customers can buy, close to the "do not change checkout logic" guardrail. Whether checkout accepts an untracked-stock order is unverified. **Mitigation:** Q-17 before WP-06; change only the product-page gate, never `lib/orders`.
4. **Data-loss paths in CMS writes** (6.4 items 1, 2, 6, 7). WP-04 content entry, WP-09 Nepali entry and the WP-11 rewrite of up to 349 listings all write to the live CMS through full-replace tools that can empty galleries, delete variations or republish drafts; a site-settings save resets module flags. **Mitigation:** a small safety PR before WP-01 (Q-22) and narrow patch tools before WP-11 (Q-21); every live write batch approved by the owner (spec 13).
5. **Nepali parity gate.** `pnpm verify` fails on any new UI key without a non-empty Nepali twin, so every UI WP needs Nepali strings in the same PR. Content gap is large: about 194 product rows missing Nepali (all lack SEO Nepali; about 36 names, 26 descriptions), 9 collection subtitles, 4 pages, 8 guides, 4 showrooms, 11 category names, plus about 19 hard-coded English aria-labels and strings. The audit tool counts drafts and empty-English rows, so it cannot prove WP-09's criterion yet.
6. **Performance targets (Lighthouse mobile ≥ 85).** `force-dynamic` everywhere; uncached product, collection and homepage reads (homepage config read up to 8 times per render); search downloads the whole catalogue per request; image optimizer on a 2 GB box (WebP only); `ProductCard` is a client component in every grid; the live homepage has 85 `<img>`. Runtime numbers unverified. Caching was removed on purpose after stale-content bugs (#42, #43), so any caching needs owner agreement (Q-29).
7. **Homepage content cannot be entered before the code ships.** The new homepage keys are stripped by today's schema, so WP-04 must deploy with placeholders (`isFeatured`, collection tops) before the owner's picks (Q-01) can be saved.
8. **Faux type.** Marcellus is 400 only, no italic: the global `font-weight: 600` on about 101-104 `font-display` uses and 7 italic uses would synthesise bold and italic. Devanagari line-height needs its own check.
9. **Truncation hides products today**: category pages cap at 48 (rings 48 of 61, bracelets 48 of 50), collection pages at 24 (animals-in-wood 24 of 25). Fix in WP-03/WP-08.
10. **Image grade (D-54).** No processing step exists. A CSS `filter` is cheap and reversible but runs on every tile; derivatives cost CPU on the 2 GB box. A 4:5 box shows about 6% less height than today's 3:4 box for the same width; the native ratios of the photos were not measured (unverified). The spec requires before/after approval on 20 products first.
11. **Tests that pin today's behaviour** and must change deliberately: `test/lib/whatsapp.test.ts`, `home-hero-tiles.test.ts` (5 tiles must fail), `nav-legacy-hrefs.test.ts`, `seo-structured-data.test.ts`, `format.test.ts`, `search-paging.test.ts`, `online-stock-contract.test.ts`, the i18n parity tests, `test/design/no-border-radius.test.ts`, `test/lib/route-guards.test.ts`, `test/lib/mcp-nepali-fields.test.ts`, `test/lib/seed-create-only.test.ts`.
12. **Colour held in data** (announcement, `sectionAccents`, `Element.accent`, `branding.colors`) survives a code-only retheme; changing it is a live CMS write.
13. **FX rate (WP-07).** No cron; network reach from the Lightsail box to any FX source is unverified; checkout and orders must stay NPR.
14. **Spec facts drift.** Counts mix scopes (all vs published vs storefront); acceptance checks built on them (e.g. "37 products show Add to cart", "eight collections lack subtitleNe") will fail or mislead unless corrected (Q-30).

---

## 9. Proposed order of work

This reorders the spec's "WP-01 to WP-12 in order" and adds two packages. It is a **proposal for approval**, not a decision.

### 9.1 Before WP-01
- **Owner answers Q-15, Q-16, Q-22** (admin theme landing order, preview/merge policy, safety fixes).
- **WP-00b (new, proposed): safety fixes.** One small PR, admin/API only: site save keeps `modules` (merge or add the key); admin homepage save keeps `badgeLabelNe`; add `wholesale` to `ModulesSchema`; shared reference validation for the HTTP homepage PUT; `create_product` default `draft` (needs owner OK: it changes MCP behaviour). Tests for each.
- **Land the Notion admin theme** (`redesign/admin-departments`) or rebase WP-01 onto it.

### 9.2 Sequence and dependencies

| Step | WP | Depends on | Parallel with | Owner input needed |
|---|---|---|---|---|
| 1 | WP-00b safety fixes | Q-22 | WP-10 | Q-22 |
| 2 | **WP-01** tokens, type, motion (also remove `data-reveal`, `ScrollReveal`, `.hero-load`, dead CSS now: it fixes F-08 site-wide at once; the spec places D-31 under WP-04's acceptance). Keep every Trinity token name; add new storefront names; scope shared global rules (risk 2) | Notion theme landed (Q-15), Q-16 | WP-10, WP-13, WP-11 prep | Q-15, Q-16, Q-23, Q-24 |
| 3 | **WP-02** chrome (Header, Shop panel with a new `listCollections` loader, footer: hide Bundles, add Exchange Policy) | WP-01 | WP-07 backend | Q-04, Q-10, Q-18 |
| 4 | **WP-03** card, ProductGrid, EmptyState, listings, filters, paging fixes (48/24 caps); PriceDual NPR-first; D-54 grade trial and approval | WP-01 (WP-02 for chrome only) | WP-07 backend | Q-20, Q-19 (material filter), grade approval |
| 5 | **WP-05 + WP-06** together (both split `product-info.tsx`): layout, Gallery, DetailsBlock, ReserveButton, AddToCart, private viewing and valley delivery panels | WP-03 (card, PriceDual); Q-19 migration for DetailsBlock fields | WP-08 data work | Q-05, Q-11, Q-17, Q-19, Q-27 |
| 6 | **WP-08** collections index and covers, material browsing, elements explainer | WP-03; Q-19 (shares the material field with WP-05) | WP-05/06 UI | Q-02, Q-19 |
| 7 | **WP-07** USD: `ExchangeRate` table, lazy daily refresh, `formatUsdApprox`, wire into PriceDual everywhere | Q-03; PriceDual from WP-03 | backend from step 3 onward | Q-03 |
| 8 | **WP-04** homepage: schema extension + admin editor + MCP checks in one PR, then the 12 sections | Rail, ProductWall, DarkBand, CollectionCover, MaterialPanel (WP-03, WP-08), ServiceCard band variant, ShowroomCard | content work runs after deploy | Q-01, Q-13, Q-14, Q-18, Q-25, Q-26, Q-29 |
| any time | **WP-10** brand voice: `BrandVoice` model, admin page, `get_brand_voice`/`update_brand_voice`, listing workflow rewrite (11.3 plus the extra fixes in 6.4 item 8) | none (independent of the UI) | everything | Q-06 |
| any time | **WP-13 (new, proposed)** MCP coverage and roles: safe reads (6.3 items 1-6), patch tools `set_product_copy` and `set_product_flags`, role alignment, `list_missing_nepali` fixes | Q-21 | everything | Q-21 |
| after WP-10, WP-13 | **WP-11** catalogue clean-up, per collection, owner-approved batches; redirects for changed slugs; reset `isNewRelease` | WP-10 (guide), WP-13 (patch tools) | UI track | Q-07, Q-08, Q-09 |
| continuous, closes after WP-04/08/11 | **WP-09** Nepali parity: UI strings in every PR; content parity measured with the fixed audit tool | WP-13 audit fixes; final pass after WP-04, WP-08, WP-11 | everything | Q-28 |
| last | **WP-12** quality pass: Lighthouse, a11y, JSON-LD, links, SEO, image sizes | all UI WPs | — | Q-29 |

Tracks that can run in parallel: **UI** (01 → 02 → 03 → 05/06 → 08 → 04 → 12), **content and MCP** (00b, 10, 13 → 11, 09), **FX** (07 backend once Q-03 is answered).

### 9.3 Open questions mapped to WPs

Spec questions:

| Q | Short form | Blocks |
|---|---|---|
| Q-01 | Signature 8 and wall 8-12 pieces | WP-04 content (build with `isFeatured` + collection-top placeholders) |
| Q-02 | Review 21 category and 9 collection covers | WP-08 polish |
| Q-03 | NPR→USD rate source | WP-07 |
| Q-04 | Nav labels "Shop · Sessions · Stories · Showrooms" (and does Showrooms mean a new `/showrooms` page or `/contact`?) | WP-02 |
| Q-05 | Price above which a piece is always concierge | WP-06 |
| Q-06 | Does the voice guide govern blog, service pages, WhatsApp replies? | WP-10 |
| Q-07 | Rewrite all 349 listings, and in what order? | WP-11 |
| Q-08 | Which pieces are sourced outside Nepal? | WP-11 |
| Q-09 | Can "saur wood sourced from sustainable timber" be backed? (AnantaVriksha also says "We source from carvers in Kathmandu's old quarters") | WP-11 |
| Q-10 | Domain email to replace Gmail? | WP-02 footer, `/contact` |
| Q-11 | International card payments and fixed shipping planned? | WP-06 copy |
| Q-12 | Launch date or occasion | scheduling |
| Q-13 | Facts for the four material stories | WP-04 content |
| Q-14 | Showroom or process photography for magazine blocks | WP-04 content |

New questions found in discovery:

| Q | Question | Blocks |
|---|---|---|
| Q-15 | You asked for a properly Notion-themed admin. That theme is on unmerged `redesign/admin-departments` (`107f70f`, plus radii in `0a4dcb7`; head `ecde157`, still moving). (a) Is that the theme you want, or is more admin work wanted? Its coverage of the 49 admin pages was not assessed here. (b) No WP in the spec owns the admin theme: keep it on its own branch, or add it to the plan? (c) Land it before WP-01, so WP-01 cannot restyle the admin? (d) What happens to the eight `ui/*` admin branches that also edit `globals.css` but lack the Notion commit: merge, rebase or drop? | WP-01 |
| Q-16 | A code merge to `main` deploys to production with migrations. How should each WP PR be previewed (local with mock seed, a staging box, a sanitised copy of live data), and who merges? Can PRs stay open until you approve each? | every code WP |
| Q-17 | Add to cart: live pages allow it on up to 287 of 288 priced products because untracked stock (`stockQuantity` null) counts as in stock. Spec F-04/WP-06 implies about 37. Keep today's rule, apply "online stock > 0" literally (concierge-only for about 250 products), or treat untracked as concierge? | WP-06 |
| Q-18 | Is Jhamsikhel (Ruby's Collection) an open showroom? Live: active, four showrooms everywhere. Repo `a0365b8` (2026-07-20) removed it from seed and mock data and asked for the live row to be deleted. Also: `contact.address` names only Thamel and Gongabu; Jhamsikhel shares position 1 with Gongabu | WP-02, WP-04 §11, `/contact`, local preview data |
| Q-19 | Structured details: add nullable product columns `material`, `care`, `finish` (+ Nepali twins, one migration) or use a tag convention? Is `finish` free text or the six values of 9.5? Controlled material list for browsing (wood, brass, shell, stone, bamboo, …)? | WP-05, WP-08, WP-04 material panels |
| Q-20 | "Highest quality first" has no data behind it. Use the manual `Product.position`, collection order, or a new rank field you set? | WP-03 |
| Q-21 | "Make MCP access each and everything proper": which of (a) safe reads and lookups plus `create_review` and patch tools, (b) role alignment (`list_admin_activity` is owner-only in admin but viewer in MCP; customer PII readable with a viewer token), (c) money, stock and reporting writes (conflict with the server's "stock is never written through MCP" and spec 13)? Proposed home: a new WP-13 | WP-13, WP-11 |
| Q-22 | Approve a small WP-00b safety PR before WP-01: site save wiping module flags, admin homepage save dropping `badgeLabelNe`, missing `wholesale` flag, unvalidated HTTP homepage PUT, `create_product` defaulting to published? | WP-01, WP-04, WP-11 |
| Q-23 | `themeTokens` and `branding.colors` in site config are read by nothing, and `locales: ["en"]` and the configured SEO title are not used either. Remove them from the schema and admin, or wire them up? | WP-01, WP-12 |
| Q-24 | Exemptions from "no hard-coded colours outside the token file": Fonepay red `#ce2027` in checkout, transactional email (dark and `#c4a35a` gold), the dormant under-construction page, `global-error.tsx`. Accept, or retheme the email too? | WP-01 |
| Q-25 | Service names and order: CMS "Sound Healing Session (Private)" (45 mins) and "Sound Healing (Stupa)" vs spec "Private Sound Healing" and "Stupa Sound Healing"; all three at position 0. Rename (a CMS write) and set the order? | WP-04 sessions band, WP-11 |
| Q-26 | Homepage "Stories: latest two": the latest by date are two 16 Nov guides; today the home curates the two Episodes. Latest by date or curated? | WP-04 |
| Q-27 | "Reserve this piece" message: SKU only when present and unique (82 have none, 29 shared, one "(will update soon)")? Drop the price (included today)? Where does the visitor choose a showroom (none of the UI asks today), given all four share one WhatsApp number? | WP-06 |
| Q-28 | Who writes or approves Nepali content (about 194 product rows, 9 collection subtitles, 4 pages, 8 guides, showrooms, 11 category names)? Is a machine draft with your review acceptable? | WP-09 |
| Q-29 | Lighthouse ≥ 85 likely needs caching of catalogue and homepage reads with revalidate-on-save. Caching was removed after stale-content bugs (#42, #43). Allow tag-based caching? | WP-12, WP-04 |
| Q-30 | Correct the spec's F-facts to the live numbers (F-02 13 drafts / 363; F-04; F-05 168 published; F-06 water 90; F-10 photo 3:4 and multi-image; F-17 10 posts; 10.3 counts are all-status) and record them in `docs/rebuild/DECISIONS-LOG.md`? | acceptance criteria of WP-06, WP-09 |

---

## Appendix: not verified
- That production runs `origin/main` (`6611e25`).
- Any runtime behaviour: no dev server, build, tests or browser run against the repo. Live behaviour comes only from read-only page loads and MCP reads.
- Checkout behaviour (COD, Fonepay, whether an untracked-stock product can be ordered); the exact count of enabled Add to cart buttons (287 is an upper bound from 13 sampled pages).
- That Fire or Ether fail to save through MCP (no write attempted; Zod in the code rejects them).
- Hero tiles arriving late (F-08 second half); F-09 photo styles by count; banned words in descriptions (names only were scanned); the seal's exact colour.
- Homepage query count per render; `toLocaleString()` hydration differences; carousel keyboard behaviour; `usePathname()` under the `/ne` rewrite.
- The Notion admin branch's PR state, whether the `ui/*` branches are superseded, and the admin itself beyond the token and colour scans.
- Network reach from the production box to an FX source; the live production env file (not read).
- `origin/main` was not fetched: "unmerged", "N commits ahead" and the branch heads rest on local refs at the time of checking (the admin branch moved during this run).
- The 15-versus-12 reveal reconciliation is an inference from code defaults (`lib/site-modules.ts`) plus the live `get_modules` result `{}`.
