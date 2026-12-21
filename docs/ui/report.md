# Admin restructure: report

Branch `redesign/admin-departments` (108 commits on top of `main` at `6611e25`, 2026-12-04 to 12-05). Nothing is merged or pushed; a merge to `main` deploys to production. Docs: `inventory.md` (before), `controls.md`, `component-fit.md`, `flows.md` (targets), `component-rules.md` (the rulebook), `decisions.md`.

## Result in one paragraph

Every one of the 46 admin and operations screens now uses the component the rulebook names for each job, with one shared kit (`components/ui`) instead of two, one navigation config with seven sections, and the every-screen standard (loading, empty and error states; title and back link; filters, search and page kept in the address; defaults from the signed-in staff member; a next step after each action; 44 px touch targets). The owner then asked for a Notion-like admin: it is one token layer scoped to the admin, with small corner radii in the admin only; the storefront is untouched. The top counter task, recording a sale, went from 13 clicks over 2 pages to 3 clicks on 1 page.

## Top tasks: before and after

Counted from the Dashboard (`/sysuser`), common case, as in `flows.md`. "After" was measured with Playwright on the finished branch against a local copy of the app with demo data, at 1280 px with a mouse and at a phone width with touch, by an independent verifier and re-checked after the last fixes (2026-12-05). Clicks / page loads / fields typed.

| # | Task | Before | Target | After, desktop | After, phone | Met |
|---|---|---|---|---|---|---|
| 1 | Record a showroom sale and settle it | 13 / 2 / 1 | 3 / 1 / 1 | **3 / 1 / 1** (Dashboard Record sale, type and Enter, Confirm sale) | **3 / 1 / 1** (search opens on arrival) | yes |
| 2 | Find an online order and move its status on | 4 / 2 / 1 | 3 / 2 / 1 (row: 2 / 1 / 1) | **2 / 1 / 1** from the list row; 3 / 2 / 1 through the order page | 3 / 1 / 1 row (Menu, then Online orders) | desktop yes; phone +1 tap |
| 3 | Record a delivery update | 7 / 2 / 1 | 4 / 2 / 1 | **4 / 2 / 1** (event preselected, courier remembered) | **4 / 2 / 1** | yes, after first use |
| 4 | Move stock into an outlet | 7 / 1 / 2 | 4 / 1 / 1 | **3 / 1 / 1** | **3 / 1 / 1** | yes |
| 5 | Correct a stock count | 7 / 1 / 2 | 4 / 1 / 2 | **4 / 1 / 2** | **4 / 1 / 2** | yes |
| 6 | Record walk-ins | 5 / 1 / 1, default failed | 2 / 1 / 0 | **2 / 1 / 0** | **2 / 1 / 0** | yes |
| 7 | Log a new enquiry | 5 / 1 / 2 | 2 / 1 / 2 | **2 / 1 / 2** (source remembered) | **2 / 1 / 2** | yes, after first use |
| 8 | Follow up a lead | 5 / 2 / 0 | 3 / 2 / 0 | **3 / 2 / 0** (Leads now one click in the sidebar; status one tap) | 4 / 2 / 0 (Menu, then Leads) | desktop yes; phone +1 tap |
| 9 | Look up a customer and their orders | 3 / 2 / 2 | 2 / 2 / 1 | **2 / 2 / 1** | **2 / 2 / 1** | yes |
| 10 | Add a product with photos | 8 / 2 / 2 | 6 / 2 / 2 | **7 / 2 / 2** | 8 / 2 / 2 | no, see below |
| 11 | See today at a glance | not possible | 0 / 0 / 0 | **0** (the Dashboard is "Today") | **0** | yes |

Notes on the misses:
- **First use in a browser** adds one pick (open and choose) to tasks 1, 3 and 7 until the payment method, courier or lead source is remembered. Pre-choosing cash, a courier or a source for everyone would silently record wrong data, so the first pick stays.
- **Phone, tasks 2 and 8:** the bottom bar holds Home, Sell, Stock, Customers and Menu; Online orders and Leads are the second page of their section, so they cost one extra tap (Menu, or the section strip). The Dashboard tiles ("Orders to confirm", "Leads to follow up") open those lists directly, which meets the target from Home.
- **Task 10:** the target of 6 did not add up to its own listed steps: the category is a required choice from a list (2 clicks) and photos are added from the file picker. 7 is what the task needs.

## What changed

**Navigation (phase 6).** Seven sections in one config (`components/sysuser/nav.ts`), named for the job: Home, Sell (Sales, Online orders, Wholesale, Deliveries), Stock, Customers (Customers, Leads, Walk-ins, Member sign-ups, Reviews), Products (Products, Bundles, Collections, Categories, Elements, Photos & files), Website (Homepage, Pages, Blog, FAQ, Services, Practitioners, Showrooms, Announcement bar, Ads & social), Settings (Brand & SEO, Website modules, Redirects, Staff, Team logins, Activity log, AI connections, My account). Pages renamed to staff words (Footfall → Walk-ins, CRM leads → Leads, Media → Photos & files, MCP Connections → AI connections …). Desktop sidebar keeps the daily sections open; phones and the counter tablet get a bottom bar and a section strip. Every page's title equals its nav label (test-guarded). Reviews and My account, which had no nav entry, have one. No route moved, so no redirects were needed. Possible merges listed below for the owner.

**Screens migrated (46, in 12 groups, each built, independently verified with real clicks and one fix round):**
- Sell: Sales list, Record sale (new page `/sysuser/sales/new`), Sale record; Online orders list, Order page with delivery log; Deliveries; Wholesale list, new account, Wholesale account.
- Stock: Stock (movements and levels, Move stock and Correct a count drawers); Walk-ins.
- Customers: Customers (opens their orders), Leads list and Lead page, Member sign-ups, Reviews.
- Home: Dashboard rebuilt as "Today" (sales per outlet, orders waiting, leads due, walk-ins) with quick actions.
- Products: Products list and product editor; Bundles, Collections, Categories, Elements, Photos & files.
- Website: Homepage, Pages and page editor, Blog posts, post editor, categories and tags (one area with tabs), FAQ, Services and service editor, Practitioners, Showrooms, Announcement bar, Website modules, Redirects, Brand & SEO, Ads & social.
- Settings: Staff, Team logins, Activity log, AI connections, My account; Sign in, Password reset, the AI connection approval screen.

**Data-loss and correctness bugs fixed on the way** (all from the audit, `inventory.md` section 6): saving a product erased its IMS code, QR code and Nepali SEO; saving a bundle or collection wiped SEO and bundle quantities set through MCP; reordering services wiped their Nepali names; categories reorder did nothing; the Walk-ins form's default outlet always failed; walk-in conversions could never count; renaming a published blog post, page or product moved its web address on the next save; the publish date showed and saved UTC (5:45 off in Nepal); Delivery and Ads & social dates used the UTC day; the role dropdown signed people out without a word; the AI connection copy said "Copied" when it was not; Escape in a dropdown closed the whole dialog; new showrooms silently failed to save; and others listed per commit.

## Primitives removed or consolidated

- `components/sysuser/form.tsx`, the second form kit (its own Field, TextInput, Textarea, native `<select>`, native checkbox and Button), deleted after its 13 users moved to `components/ui`.
- Native `<select>` in the delivery log, and every Select used for 2 to 5 options, replaced by `SegmentedControl` (or radio cards); 6+ options use the one `Select`, now searchable automatically.
- `Switch` inside submitted forms replaced by `Checkbox`; switches only where they save on change (with Undo).
- Plain text inputs for numbers, money, phones and emails replaced by `NumberInput` (stepper), `MoneyInput`, `type="tel"` and `type="email"` inputs with the right keyboard.
- Long Dialog forms (new sale, new lead, stock, walk-ins, marketing, staff) moved to Drawers (bottom sheet on phones) or pages; Dialog kept for confirmations.
- Per-screen copies of helpers (discard guards, API error readers, secondary action rows, tab counters, "More details" toggles, scroll-restore workarounds) replaced by one shared version each.
- New, once each, in `components/ui`: SegmentedControl, DateInput, SearchInput, ListToolbar, StatusActions, Menu, IconButton, ButtonLink, Disclosure, Skeleton, ErrorState, Banner, TabLinks, useListState, useScrollRestore, useOverlay. No new dependency.

## Backend changes (all additive)

- `GET /api/sysuser/auth/me` also returns the linked staff record (prefills outlet and "sold by").
- `GET /api/sysuser/orders` adds `counts` per status (tab counts).
- `GET /api/sysuser/sales` and `lib/sales` `listSales` accept `q` (search); `lib/sales/ui.ts` period helpers.
- `GET /api/sysuser/stock/movements` and `/stock/levels` accept `q`.
- `GET /api/sysuser/crm` accepts `due=1` (follow-ups due); `lib/dates` adds `kathmanduDayBounds`.
- `GET /api/sysuser/activity` accepts `offset`, `action`, `q` and returns `total`.
- `GET /api/sysuser/member-leads` adds `crmLeadId`.
- `GET /api/sysuser/products?view=variations` (a light list for pickers: 41 KB to 3 KB on the demo data).
- `ShowroomSchema.active` (optional; admin and MCP can mark a showroom closed; omitted = unchanged).
- `lib/markdown` renders `![alt](url)` images for site paths and https only.
- No change to pricing, billing, stock counts, checkout, or any existing request or response field; no MCP contract change except the optional showroom field.

## Checks

On the final branch: `pnpm typecheck` passes; `pnpm lint` 0 errors (39 warnings, down from 54 on `main`); `pnpm test` 818 passed, 33 skipped; `pnpm i18n:parity` OK; `next build` passes. Every admin route rendered at 375, 768 and 1280 px with no horizontal overflow, an h1 on each, and no page errors other than analytics and media hosts that are offline locally.

## Left undone, with the reason

- **Phone, one extra tap to Online orders and Leads** (see notes above): a five-slot bottom bar; changing it is a navigation design choice for the owner.
- **Merges proposed, not made** (no page is removed without the owner): Leads + Member sign-ups; Staff + Team logins; Homepage + the Brand & SEO home copy; Deliveries as a tab of Online orders; Categories + Collections + Elements as tabs; Announcement bar into Homepage or Brand & SEO.
- **Staff approving their own AI connection (D-101):** the approval screen is staff-ready (it offers only the approver's own role and below, default own role but never above editor) but the server is not: until the MCP role work (storefront rebuild branch `rebuild/wp-13-mcp-access`: staff allowed on `GET` and `POST /api/sysuser/oauth-consent/[requestId]`, role `staff` accepted, grant capped at the approver's role) is deployed, a staff login gets "Only the owner can approve AI connections on this version", and the owner cannot yet grant the Staff role (the server rejects it). Deploy the two together.
- **Manual shop order (D-96) is built** (Products > Arrange order, `PUT /api/sysuser/products/order`, MCP `reorder_products`); the storefront's default order (WP-03, another branch) still has to read `Product.position`. Until the owner arranges it, every position is 0 and the order falls back to name. The owner must arrange all products once before arranging one category (the screen says so). Two saves at the same moment are not serialised (last writer wins per row).
- **Jhamsikhel** can be marked closed once this branch is deployed (the setting now exists); no live data was changed.
- **Cosmetic:** the command palette and colour picker keep small uppercase labels; a few bordered boxes inside editors are still square.
- ~~**Checkout and the public pages**~~ Done after this report (2026-12-05): the storefront rebuild applied the same rules to cart, checkout, account, contact, content pages, stories, sessions, search, bundles and wholesale (WP-14, `docs/rebuild/WP-14.md`), through a `storefront` variant of the shared kit; checkout and account requests are byte-identical to before.
- **Not tested in a browser with a staff-role login** (only an owner login exists in the local data): role-dependent hiding was checked in code and tests.

## After this report (2026-12-05)

- **List search kept losing letters** typed while the list reloaded: `SearchInput` reset the box to the address-bar value on every navigation. Fixed in the shared component (commit `62fea27`): it ignores echoes of what it sent itself; Clear filters and Back still reset it. Found by the storefront WP-14 check.
- **Arrange order (D-96)** and **staff approval of AI connections (D-101)** were added (see `decisions.md`).
- **Combined with the storefront rebuild** on `rebuild/combined`: the homepage editor has a "Page blocks" tab for the new homepage, the product editor a Details card (Material, Care, Finish), and Settings > Brand voice. Both editors were clicked through and saved on the combined branch.

## After this report, part 2 (2026-12-05)

- **Dark mode** for the admin (System, Light, Dark) and **top bar tabs for the sections** with a sidebar that lists only the pages of the current section: see the two entries at the end of `decisions.md`, and section 5 of `component-rules.md`.
- Checked in a browser, light and dark, at 375, 768 and 1280 px, on 21 admin routes (dashboard, new sale, orders list and order, stock, customers, leads, products list and editor, arrange order, homepage editor, pages, blog post editor, site, staff, AI connections, account, photos, announcement, modules, activity): no horizontal overflow, an h1 on each; in dark no element with a near-white background or text under 4.5:1 apart from the deliberate logo tile and the announcement colour swatch. Palette, confirm, drawer, select popover, menu and the phone sheet were opened in dark.
- **Left:** the toast, the date picker and the AI approval screen were verified through their tokens and the contrast test, not opened in a browser; the palette and colour picker keep their small uppercase labels.
