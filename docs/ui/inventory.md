# UI inventory: admin and operations screens

Phase 1 of the UI restructure (see `component-rules.md`, `flows.md`, `decisions.md`). Read from `main` at `6611e25` (2026-12-04). Nothing in this file was changed by the restructure; it is the "before".

## 1. Stack and where things live

| What | Where |
|---|---|
| Framework | Next.js 16.2 (App Router, Turbopack), React 19.2, TypeScript; one app serves the storefront and the admin |
| Admin | `app/sysuser/**` (pages, mostly client components that fetch `app/api/sysuser/**`), behind iron-session login; roles owner ⊃ editor ⊃ staff ⊃ viewer (`lib/auth/roles.ts`), enforced per API route by `requireRole` and per page by `RoleGate` |
| Styling | Tailwind CSS 4 (`@theme` tokens) plus daisyUI 5 (installed; the admin does not use its components) |
| Design system | **Stone Temple Trinity v3.0**: tokens in `app/globals.css` (`--color-bone`, `ink`, `metal`, `accent`, `rakta`, `info`, element colours, `shadow-card`/`shadow-lift`, Cormorant + DM Sans + Mukta); square corners everywhere, gated by `test/design/no-border-radius.test.ts`. There was no written design-system document in the repo; `docs/ui/README.md` now indexes it |
| Shared components | `components/ui/*` (30 primitives) and `components/sysuser/*` (admin-specific editors and pickers, plus an older duplicate form kit `form.tsx`) |
| Icons | lucide-react |
| Admin language | English only (the storefront is bilingual; admin forms edit both languages through `BilingualField`) |
| Data | Prisma 6 on Postgres; prices are whole NPR rupees |
| Tests and gates | Vitest (`test/**`), ESLint, `tsc`, `pnpm verify` (typecheck + lint + test + i18n parity) |

## 2. Every admin and operations route

54 screens and shared editors. Department and frequency are the auditors' reading of each screen's purpose (frequency is an assumption for the owner to correct). "Flags" = controls judged the wrong component (details in `component-fit.md`).

| Route | Files | Department | What staff come here to do | Used | Controls | Flags |
|---|---|---|---|---|---|---|
| `(shell)` | components/sysuser/admin-shell.tsx, components/ui/command-palette.tsx | All departments | Navigate the admin by role-scoped sidebar or Cmd+K palette, view the site, sign out. | daily | 8 | 0 |
| `/sysuser` | page.tsx | Team/Admin (landing page for every role, including staff) | Glance at content counts and jump into a content section. | daily | 2 | 0 |
| `/sysuser/crm` | crm/page.tsx | Sales (CRM / enquiries) | Record every enquiry (WhatsApp, calls, walk-ins) and see the lead pipeline by status. | daily | 19 | 10 |
| `/sysuser/crm/[id]` | crm/[id]/page.tsx | Sales (CRM / enquiries) | Read one lead's history, log a follow-up, and move its status. | daily | 7 | 2 |
| `/sysuser/delivery` | delivery/page.tsx | Orders | Read the delivery event log across orders: what was packed, dispatched, delivered or failed, by which courier, and how much COD was collected. | daily | 5 | 3 |
| `/sysuser/footfall` | footfall/page.tsx | Shop floor/Showrooms | Record who came into a showroom, what they asked about and whether it sold, and read visitor and conversion totals. | daily | 16 | 9 |
| `/sysuser/member-leads` | member-leads/page.tsx | Sales (Member Circle leads) | Work the homepage Member Circle sign-ups: contact, activate or reject them, and copy good ones into the CRM. | daily | 5 | 1 |
| `/sysuser/orders` | orders/page.tsx | Orders (online store fulfilment) | Find website orders and see which ones need to be confirmed, shipped or delivered. | daily | 4 | 2 |
| `/sysuser/orders/[id]` | orders/[id]/page.tsx, components/sysuser/orders/delivery-log-panel.tsx | Orders (online store fulfilment) | Read one order, move its status on, and log what happened to the parcel. | daily | 12 | 6 |
| `/sysuser/sales` | sales/page.tsx | Sales / Shop floor (showroom, online, event and wholesale sales) | Record a sale and review sales by status, channel and showroom. | daily | 20 | 10 |
| `/sysuser/sales/[id]` | sales/[id]/page.tsx | Sales / Shop floor | Confirm a draft sale (which takes stock), discard it, or void a confirmed sale. | daily | 8 | 3 |
| `/sysuser/stock` | stock/page.tsx | Stock | See stock movements and per-showroom balances, move goods from the Online pool into a showroom, and record a physical count correction. | daily | 15 | 5 |
| `(shared) ImageUploader: used by products/[id], bundles/[id], collections/[id], media, SeoPanel, homepage, blog, site, practitioners` | components/sysuser/image-uploader.tsx | Catalog / Content | Upload a file or pick one already in the media library. | weekly | 5 | 1 |
| `/sysuser/b2b` | b2b/page.tsx | Wholesale/B2B | See trade accounts and what each still owes, and add a new account. | weekly | 19 | 8 |
| `/sysuser/b2b/[id]` | b2b/[id]/page.tsx | Wholesale/B2B | Follow one trade account: open deals and move them through stages, and record money received. | weekly | 12 | 3 |
| `/sysuser/blog` | blog/page.tsx | Content (Marketing) | Find a blog story, start a new one, or delete one. | weekly | 6 | 0 |
| `/sysuser/blog/[id]` | blog/[id]/page.tsx, components/sysuser/markdown-editor.tsx, components/sysuser/seo-panel.tsx, components/sysuser/bilingual-field.tsx | Content (Marketing) | Write, edit and publish one blog story with its hero, tags and SEO. | weekly | 35 | 7 |
| `/sysuser/customers` | customers/page.tsx | Sales / Orders (customer lookup) | Look up a registered website customer. | weekly | 2 | 0 |
| `/sysuser/homepage` | homepage/page.tsx, components/sysuser/product-picker.tsx, components/sysuser/curation-picker.tsx, components/sysuser/image-uploader.tsx | Marketing | Curate the home page: hero, art-wall tiles, offers, seasonal campaign and clearance rails, section colours and the picked products, stories and services. | weekly | 36 | 7 |
| `/sysuser/login` | app/sysuser/login/page.tsx | Team/Admin | Sign in to the admin. | weekly | 3 | 0 |
| `/sysuser/marketing` | marketing/page.tsx | Marketing | Record daily ad spend with its FX rate, import the Meta or social CSV exports, and read social metrics and the content log. | weekly | 13 | 8 |
| `/sysuser/media` | media/page.tsx, components/ui/drawer.tsx | Content / Marketing | Upload photos and videos, find a file, copy its URL, fix alt text, delete unused files. | weekly | 14 | 2 |
| `/sysuser/products` | products/page.tsx, components/sysuser/product-export-menu.tsx, components/ui/data-table.tsx, components/ui/pagination.tsx | Catalog | Find a product and open it, add a new one, bulk-mark featured/new, export the catalog to Excel. | weekly | 17 | 3 |
| `/sysuser/products/[id]` | products/[id]/page.tsx, components/sysuser/seo-panel.tsx, components/sysuser/markdown-editor.tsx, components/sysuser/bilingual-field.tsx, components/ui/slug-input.tsx, components/ui/number-input.tsx, components/ui/money-input.tsx, components/ui/tag-input.tsx | Catalog | Create or correct one product listing: name, photos, description, price, stock, variants, publish state, SEO. | weekly | 56 | 19 |
| `/sysuser/reviews` | reviews/page.tsx | Marketing (reviews and testimonials) | Approve or remove customer reviews, and type in testimonials received elsewhere. | weekly | 10 | 2 |
| `(shared) CurationPicker: used only by /sysuser/homepage (homepage/page.tsx:885, :943; that screen is in another slice)` | components/sysuser/curation-picker.tsx | Marketing / Content | Tick and order items for a homepage section. | monthly | 4 | 1 |
| `(shared) ProductPicker: used by /sysuser/bundles/[id], /sysuser/collections/[id], /sysuser/homepage` | components/sysuser/product-picker.tsx | Catalog / Marketing | Pick and order products for a bundle, collection or homepage slot. | monthly | 8 | 1 |
| `/sysuser/announcement` | announcement/page.tsx | Website settings | Write, style and switch on the top-of-site announcement strip. | monthly | 7 | 3 |
| `/sysuser/bundles` | bundles/page.tsx | Catalog / Marketing | See and search the product bundles, add a new one, delete one. | monthly | 6 | 0 |
| `/sysuser/bundles/[id]` | bundles/[id]/page.tsx, components/sysuser/form.tsx | Catalog / Marketing | Name a bundle, set its price and picture, and pick the products in it. | monthly | 9 | 4 |
| `/sysuser/collections` | collections/page.tsx | Marketing / Catalog | See and search curated collections, add a new one, delete one. | monthly | 6 | 0 |
| `/sysuser/collections/[id]` | collections/[id]/page.tsx, components/sysuser/form.tsx | Marketing / Catalog | Name a collection, set its hero image and pick its products. | monthly | 7 | 2 |
| `/sysuser/faqs` | faqs/page.tsx | Content (Customer support) | Add and edit FAQ questions for /pages/faq, category pages and the home teaser; hide or show them. | monthly | 14 | 4 |
| `/sysuser/pages/[slug]` | pages/[slug]/page.tsx, components/sysuser/markdown-editor.tsx, components/sysuser/seo-panel.tsx | Content | Edit a static page's title, body (EN + Nepali) and SEO. | monthly | 7 | 2 |
| `/sysuser/services` | services/page.tsx | Content (Energy services) | See the energy services, add one, order them, or delete one. | monthly | 8 | 1 |
| `/sysuser/services/[slug]` | services/[slug]/page.tsx | Content (Energy services) | Edit one energy service: name, element, duration, price, hero, summary, what to expect, related products, SEO. | monthly | 11 | 3 |
| `/sysuser/site` | site/page.tsx, components/sysuser/nav-editor.tsx, components/sysuser/link-destination-picker.tsx, components/sysuser/bilingual-field.tsx | Website settings | Edit brand, every home and sub-page text (EN + Nepali), header/footer navigation, contact, SEO defaults and locale. | monthly | 146 | 27 |
| `/sysuser/staff` | staff/page.tsx | Team/Admin | Keep the list of people who record sales, leads, stock and footfall: name, phone, Telegram ID, default showroom, active. | monthly | 8 | 4 |
| `(shared) ReorderControls: used by /sysuser/categories, /sysuser/elements, showrooms, services` | components/sysuser/reorder-row.tsx | Catalog / Content | Move a row up or down one place. | rare | 1 | 0 |
| `/sysuser/account` | account/page.tsx | Team/Admin | Change your own sign-in password. | rare | 4 | 0 |
| `/sysuser/activity` | activity/page.tsx, activity/activity-client.tsx | Team/Admin | Owner reads the audit trail of who changed what in the CMS. | rare | 0 | 0 |
| `/sysuser/blog/categories` | blog/categories/page.tsx | Content (Marketing) | Create, rename or delete blog categories. | rare | 10 | 1 |
| `/sysuser/blog/tags` | blog/tags/page.tsx | Content (Marketing) | Clean up blog tags: rename (merge) or remove a tag from all posts. | rare | 5 | 0 |
| `/sysuser/categories` | categories/page.tsx, components/sysuser/reorder-row.tsx, components/ui/accordion.tsx | Catalog | Add, rename, re-image, reorder or delete product categories. | rare | 11 | 4 |
| `/sysuser/elements` | elements/page.tsx, components/sysuser/reorder-row.tsx, components/ui/accordion.tsx | Catalog / Content | Edit the six nature elements' names, icon, colour and copy, and their order. | rare | 13 | 2 |
| `/sysuser/mcp-tokens` | mcp-tokens/page.tsx | Team/Admin | Copy the MCP endpoint for AI clients and review, rename or revoke connected clients. | rare | 6 | 0 |
| `/sysuser/modules` | modules/page.tsx | Website settings | Turn public site sections and features on or off without code, including the emergency coming-soon overlay. | rare | 2 | 1 |
| `/sysuser/oauth-consent` | oauth-consent/page.tsx, oauth-consent/oauth-consent-client.tsx | Team/Admin | Owner approves or denies an AI client's OAuth connection and picks the role it gets. | rare | 2 | 1 |
| `/sysuser/pages` | pages/page.tsx | Content | See the static pages (about, privacy, terms…), add one or delete one. | rare | 5 | 2 |
| `/sysuser/practitioners` | practitioners/page.tsx | Content (Energy services) | Add and edit the people who lead services, link them to services, hide or show them. | rare | 14 | 3 |
| `/sysuser/redirects` | redirects/page.tsx | Website settings | Forward old URLs to new ones after a slug changes. | rare | 12 | 4 |
| `/sysuser/reset` | app/sysuser/reset/page.tsx | Team/Admin | Request a password-reset link, or set a new password from that link. | rare | 5 | 0 |
| `/sysuser/showrooms` | showrooms/page.tsx | Website settings (Showrooms) | Keep each showroom's name, address, WhatsApp and map on the website, and their order. | rare | 13 | 2 |
| `/sysuser/users` | users/page.tsx, users/users-client.tsx | Team/Admin | Owner manages admin logins: create a login (optionally with a linked staff record), change roles, reset passwords, delete. | rare | 13 | 4 |

API routes behind them: 95 handlers under `app/api/sysuser/**` (unchanged by this work except the additive `auth/me` field in `decisions.md`).

## 3. UI primitives in use and their variants

Counted across `app/sysuser/**` and `components/sysuser/**` on `main` (JSX element uses, so one `<Select>` in a loop counts once).

| Job | Component(s) in use | Uses (files) | Variants and notes |
|---|---|---|---|
| Buttons | `ui/Button` | 177 (46) | variants primary, secondary, ghost, danger, outline; sizes sm, md, lg; 32–36 px tall, below 44 px on touch |
| | raw `<button>` with its own classes | 51 (18) | icon-only removes, toggles, chips, status pickers; most without `aria-label`/tooltip |
| | `sysuser/form` `Button` | in 13 files | a second button with different padding |
| Choose one of several | `ui/Select` (custom popover) | 72 (21) | `searchable` set by hand on some; used for 2–5 options in dozens of places (see `component-fit.md`) |
| | native `<select>` | 3 (2) | order delivery panel (event, courier), `sysuser/form` Select; cannot be styled on iOS |
| | `ui/RadioGroup` | 5 (5) | `segmented` (orders status filter) and `card` variants |
| | hand-rolled button groups | several | order status picker, status chips; no radio semantics |
| Yes / no | `ui/Switch` | 22 (15) | used both for instant changes and inside forms submitted later |
| | `ui/Checkbox` | 7 (5) | |
| | native checkbox | 3 (2) | `DataTable` selection, `sysuser/form` Checkbox |
| Text | `ui/TextInput` | 131 (31) | no `type="tel"` anywhere; 3 `type="email"`; **0 `inputMode` in the whole admin** |
| | `sysuser/form` `TextInput` | in 13 files | different height and focus ring |
| | raw `<input>` | 37 (26) | search boxes, delivery panel, login and reset |
| | `ui/Textarea` 30 (18); raw `<textarea>` 8 (7) | | |
| Numbers and money | `ui/NumberInput` (stepper) | 9 (2) | |
| | `ui/MoneyInput` | 4 (1) | |
| | `type="number"` inputs | 7 (6) | |
| | plain text inputs for numbers | many | quantities, counts, prices, discounts typed with the letter keyboard (sale form, stock, footfall, marketing, b2b) |
| Dates | `ui/DateTimeInput` | 1 (1) | blog publish date; showed UTC, 5:45 early (fixed, see `decisions.md`) |
| | native `type="date"` / `datetime-local` | 3 (2) | delivery log from/to |
| Tags, slugs, colours | `ui/TagInput` 2, `ui/SlugInput` 3, `ui/ColorPicker` 3 | | |
| Lists | `ui/DataTable` | 17 (14) | fixed 640 px minimum width: sideways scrolling on every phone |
| | raw `<table>` | 5 (5) | dashboard-style and nested tables |
| | `ui/Pagination` | 22 (21) | page-size dropdown of 4 sizes |
| Overlays | `ui/Dialog` | 17 (11) | used for long create forms (new sale, new lead, stock, footfall) as well as confirms |
| | `ui/Drawer` | 9 (8) | right panel only, no phone sheet |
| | `confirm()` (ui) | 26 (24) | some without naming the record |
| | `prompt()` (ui) | 3 (2) | |
| Tabs | `ui/Tabs` | 38 tabs on 10 screens | status views (good) and record sections |
| Feedback | toasts | 165 calls in 42 files | also used for errors the user must act on, which vanish after 6 s |
| | `ui/EmptyState` | 31 (27) | |
| | bare "Loading…" text | 44 (41) | no skeletons; three pages show their empty state while loading |
| Page frame | `ui/PageHeader` | 35 (33) | breadcrumbs that disagree with the sidebar groups; long description paragraphs |
| | `ui/Card` | 122 (41) | stat cards and form panels |
| | `ui/StickySaveBar` | 5 (5) | advertised ⌘S on pages that had no handler |
| | `ui/Badge` 66 (28), `ui/Accordion` 5 (5), `ui/Section` 2 (1) | | |
| Navigation | `admin-shell.tsx` sidebar | 1 | 6 groups, 30 items, 3 routes missing (Reviews, My account, OAuth consent is a flow page); phone drawer; palette offered owner-only pages to editors |
| Admin editors | `BilingualField` 95 (12), `ImageUploader` 15 (9), `ReorderControls` 8 (4), `ProductPicker` 5 (3), `SeoPanel` 4 (4), `MarkdownEditor` 3 (3), `LinkDestinationPicker` 3 (1), `CurationPicker` 2 (1), `NavEditor` 1 | | |

## 4. Duplicates doing the same job

| Job | How many ways | Where |
|---|---|---|
| Form kit (field, input, select, button, checkbox) | **2**: `components/ui/*` and `components/sysuser/form.tsx` | `form.tsx` in 13 screens (bundles, collections, categories, elements, pages, services, showrooms, homepage, account) |
| Pick an outlet (showroom) | **4** shapes: Select with "All showrooms", Select with "My default", Select with "Floater" placeholder, Select with "Floater" option; two different data sources (`stock/pools` vs `showrooms`) | stock, footfall, staff, users, crm, sales |
| Change a record's status | **5**: order status button picker + Update; sale confirm dialog; lead status dialog with Select + Save; deal stage Select; review approve buttons | orders/[id], sales/[id], crm/[id], b2b/[id], reviews |
| Create or edit a record | **4** surfaces: Dialog, Drawer, full page, inline row | dialogs for long forms (sale, lead, stock, footfall, marketing, staff), drawers for short ones (users, redirects) |
| Search a list | **3**: live debounced raw input (orders, customers), TextInput + Find button (crm, b2b), hand-rolled input with icon (redirects) | |
| Status filter on a list | **2**: `Tabs` (5 screens) and `RadioGroup` segmented (orders) | |
| Yes/no in a submitted form | **2**: `Switch` (most) and `Checkbox` (few) | crm, staff, redirects, announcement, faqs, practitioners |
| Number entry | **4**: `NumberInput`, `MoneyInput`, `type="number"`, plain text | |
| Password entry | **4** builds with 3 different rules shown | login, reset, account, users |
| Loading | **3**: "Loading…" text, empty state while loading, nothing | |
| Save on settings pages | **2** Save buttons on one page (header + sticky bar) | modules, announcement |
| Open a record from a list | **3**: row click, title link, visible Edit button | staff vs users vs redirects |

The full per-control list (every control with file, line, what is chosen, option count, static or loaded, how often used) is in the audit data behind `component-fit.md`, which lists every control judged the wrong fit.

## 5. Features that do not work as labelled (owner decision list)

From 321 features listed per screen, these were marked **broken** (wired but cannot work as labelled), **fake** (does nothing or shows made-up data) or **missing** (the API supports it, or the page promises it, but no control exists) by reading the code and the API route, and re-checked by the verifiers. Each one is fixed, wired or removed in its screen's migration and the outcome is listed in `report.md`; none is dropped silently.

| Screen | Feature | Status | Why |
|---|---|---|---|
| `/sysuser/crm` | Visit date / follow-up due on a new lead | missing | The API accepts them but the form has no date input, so 'Follow-up due' on the detail page is always '—' for leads made in the admin. (verifier: The new-lead form (crm/page.tsx:366-465) has no date field and claims none; POST accepts visitDate/followUpDate (lib/crm/index.ts:156-157). 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/crm/[id]` | Follow-up due / Visit date / Assigned / Showroom fields | missing | The page shows these fields, but no admin UI sets or corrects them after creation. The detail PATCH exists only for the API/MCP. (verifier: The fields display correctly (crm/[id]/page.tsx:243-265), but nothing on the page offers to edit them; PATCH /api/sysuser/crm/[id] has no UI caller. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/crm/[id]` | Convert wholesale lead to trade account | missing | The B2B empty state (b2b/page.tsx:362) tells users to convert a lead from the CRM, but no button exists here or anywhere else. (verifier: No control on crm/[id] mentions converting; POST /api/sysuser/b2b/convert-lead has no UI caller (grep). The promise lives in the B2B empty state, which is marked broken there. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/sales` | Date range filter | missing | The API supports from/to; the page offers no date control, so today's or this month's revenue cannot be seen. (verifier: The page offers no date control and claims none; listSales accepts from/to (lib/sales/index.ts:766-786). 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/sales` | Line discount | missing | There is state (line 112) and payload (line 227) but no input, so it is always 0. (verifier: lineDraft.lineDiscount (sales/page.tsx:112) is dead state with no input. It is never non-zero from this form, but no control pretends to set it. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/sales` | Book a sale to a trade account / link a CRM lead | missing | Choosing channel 'Wholesale / B2B' does not ask which account, so an admin-made sale never shows as Invoiced on a B2B account. grep finds no b2bAccountId or crmLeadId in the sales UI. (verifier: The 'Wholesale / B2B' channel option records the channel correctly; nothing on the form offers an account or lead link. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/b2b` | Empty-state hint: 'convert a wholesale lead from the CRM' | broken | No screen offers a convert action. (verifier: This is copy, not a control, so 'fake' (a control that does nothing) does not fit. It sends the user to an action that exists nowhere in the admin (b2b/page.tsx:362; convert-lead has no UI caller): a labelled path that cannot work as labelled.) |
| `/sysuser/b2b/[id]` | Quote lines table | missing | The table shows quote lines, but no admin UI can add or edit them. (verifier: The table renders correctly when lines exist (b2b/[id]/page.tsx:459-470); PUT /api/sysuser/b2b/deals/[id]/quote-lines has no UI caller (grep finds only the route), and nothing on the page offers to add lines. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/b2b/[id]` | Edit account (status, tier, owner, contact, PAN) | missing | Once created, an account's status, tier and owner cannot be changed in the admin. (verifier: The detail card is display-only and claims no edit; PATCH /api/sysuser/b2b/accounts/[id] has no UI caller. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/reviews` | Sidebar entry | missing | Confirmed: /sysuser/reviews is not in the admin-shell NAV (admin-shell.tsx:72-160), and no admin page links to it, so it is reachable only by typing the URL. The breadcrumb still says 'Content'. (verifier: The page works. On origin/main (6611e25) no nav, palette or page links to /sysuser/reviews. Commit 22f1344 on this worktree's branch (not origin/main) adds it at components/sysuser/nav.ts:70. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/footfall` | Converted-entries and conversion-rate cards | broken | The visitors card works. Entries saved from this form can never count as converted: the form sends neither convertedToSale nor linkedSaleId, and a 'Sold' inquiry does not set it (lib/marketing/index.ts:210). No other in-repo code writes it (the MCP tool in lib/mcp/tools/marketing.ts:40-51 only filters on it), so only an external caller of POST /api/sysuser/footfall could move these two cards. |
| `/sysuser/footfall` | Record footfall | broken | Works only when a showroom is picked by hand; the default '- My default -' sends no showroomKey and FootfallSchema requires it (lib/validation/schemas.ts:1213). Also returns 409 when the admin has no linked active staff record (lib/staff/index.ts:24-37). |
| `/sysuser/staff` | Link a web login (adminUserId) | broken | The API accepts adminUserId (lib/validation/schemas.ts:573, staff/[id]/route.ts:86) but the dialog has no field. The 'Web login: not linked' column (151-163) and the 409 message in lib/staff/index.ts:28 ('set its login to this account' under Operations -> Staff) send people here to do something they cannot do. |
| `/sysuser/account` | Page reachability | missing | Not in NAV, not in the header (the avatar/email at admin-shell.tsx:334-343 is not a link), not in the palette; no file references /sysuser/account. Reachable only by typing the URL. (verifier: Same as Reviews: the page works, but nothing links to it on origin/main. Commit 22f1344 (branch only) adds it at components/sysuser/nav.ts:118 and admin-shell.tsx:228. 'missing' = the API supports it but no control on this screen offers or promises it. That is a gap, not 'broken' (wired but cannot work as labelled) or 'fake' (a control that does nothing).) |
| `/sysuser/modules` | Save shortcut hint (Cmd+S) in StickySaveBar | fake | components/ui/sticky-save-bar.tsx:55-57 shows Cmd+S but this page registers no handler (only products/[id] and blog/[id] do). |
| `/sysuser/announcement` | Save shortcut hint (Cmd+S) in StickySaveBar | fake | No Cmd+S handler on this page. |
| `(shell)` | Palette quick actions '+ New blog post / product / page' | broken | Labelled 'New' but they only open the list pages; no /new route or query param exists (admin-shell.tsx:233-251). |
| `/sysuser/products/[id]` | Keep IMS code, QR code and Nepali SEO on save | broken | The payload (:390-460) omits legacyImsCode, qrPayload, seoTitleNe, seoDescriptionNe; updateProduct writes '?? null' (lib/cms/products.ts:405-413), so every admin save erases them. |
| `/sysuser/bundles/[id]` | Keep SEO fields and item quantities on save | broken | The payload (:80-95) has no SEO fields, so updateBundle writes null/false (lib/cms/bundles.ts:124-131), and every item is sent with quantity 1 (:92), wiping SEO and quantities set over MCP. |
| `/sysuser/collections/[id]` | Keep SEO fields on save | broken | The payload (:74-83) has no SEO fields; updateCollection writes null/false (lib/cms/collections.ts:101-108), wiping SEO set over MCP. |
| `/sysuser/categories` | Reorder | broken | Swaps position values; categories created here all get position 0, so swapping two of them changes nothing while the toast says 'Order updated'. |
| `/sysuser/elements` | Create element | unknown | The API exists but the page has no create button. |
| `/sysuser/elements` | Element edits reach product editor chips | fake | products/[id]/page.tsx:219-226 and product-picker.tsx:24 hard-code names and colours. |
| `/sysuser/media` | Pick from library (header uploader) | fake | Picking an existing file just toasts 'Uploaded' and reloads. |
| `/sysuser/blog/[id]` | Hero image upload / library | unknown | shared uploader, not traced end to end |
| `/sysuser/services` | Reorder | broken | payload omits nameNe/durationNe/summaryNe, so each click wipes the Nepali name, duration and summary of both rows; table rows also do not move until reload |
| `/sysuser/practitioners` | Photo upload | unknown | shared uploader, not traced end to end |
| `/sysuser/showrooms` | Create | broken | posts address '' and whatsapp '' which ShowroomSchema rejects (min 1); the response is ignored, so '+ New' silently does nothing |
| `/sysuser/homepage` | Element spotlights | fake | stored and echoed by GET /api/public/v1/homepage, but no storefront component renders it (the page itself says unused) |
| `/sysuser/site` | Site name | unknown | no storefront reader found; only echoed by GET /api/public/v1/site |
| `/sysuser/site` | Logo URL | broken | hint says 'Shown in the public header & footer' but the Logo component uses static /shaman_gold_icon.png; logoUrl only feeds JSON-LD (app/page.tsx:43, app/contact/page.tsx:37) |
| `/sysuser/site` | Brand colours | fake | no storefront reader found (verifier: git grep at HEAD finds no reader of branding.colors outside the admin, schema and MCP files, so the controls save to the database but nothing on the site uses the values.) |
| `/sysuser/site` | Dead home copy and nav fields | fake | hero CTA label and link (Home copy), floating chips top-left and bottom-right, card caption text, newsletter heading and description, Nature page heading and subheading, contact subheading, hero scroll-down link, newsletter button label: no storefront reader |
| `/sysuser/site` | Social links (Navigation) | broken | 'Empty a destination to hide that icon' cannot be done (picker refuses empty) and the footer falls back to hard-coded links when empty (components/site/layout/footer.tsx:29-40) |
| `/sysuser/site` | SEO default title / description | fake | layout uses dictionary strings (app/layout.tsx:66-67), not these; only echoed by the public site API (verifier: app/layout.tsx:66-67 uses getDictionary('en').seo.home. The only site.seo value read is ogImage (lib/site-content.ts:636); title and description are only echoed by the public site API.) |
| `/sysuser/site` | Currency / default locale / locales | fake | no storefront reader found; locales box cannot take a typed comma (verifier: defaultLocale and locales are referenced only by lib/api/types.ts. Currency is read only by the MCP marketing tool (lib/mcp/tools/marketing.ts:175). No storefront code reads any of the three.) |
| `/sysuser/marketing` | Content log: 'Log what was published' (empty-state call to action) [new entry] | broken | verifier: The Content log tab's empty state (marketing/page.tsx:425-428) tells the user to log what was published. There is no add form (Record spend shows only on the Ad spend tab, 330), and Import accepts only ad_spend and social_metrics (555-558), although a POST content-log route exists. Slice B listed the list as 'working', which is right for the list but hides this broken call to action. |

## 6. Bugs found while reading (not component choice)

| File:line | Bug |
|---|---|
| `lib/sales/index.ts:818` | 'Net revenue (filtered)' (sales/page.tsx:344-346) ignores the status tab: the aggregate spreads the filters and then sets status {not: 'draft'}, overwriting the tab's status, so the figure is the same on All, Drafts, Confirmed and Void and only channel and showroom change it. |
| `sales/[id]/page.tsx:480` | Choosing '— Unchanged —' sends paymentMethodId null (line 125), and confirmSale writes any non-undefined value (lib/sales/index.ts:459-461), so 'Unchanged' clears the payment method. A blank reference likewise clears paymentRef (line 126). |
| `sales/[id]/page.tsx:267` | Discard deletes the draft sale with one click and no confirmation (DELETE /api/sysuser/sales/[id]). |
| `sales/page.tsx:190` | A unit price of 0 falls back to the catalog price (Number(x) \|\| variation.price), so a free or zero-priced line cannot be recorded; '1,500' also falls back silently. |
| `sales/page.tsx:219` | Number('1,000') is NaN, so a discount or delivery fee typed with a comma is silently dropped from the saved sale and from the preview total (line 164), with no error. |
| `sales/page.tsx:112` | lineDiscount has state and is sent in the payload (191, 227), but there is no input for it; line discounts are always 0 from the admin. |
| `sales/page.tsx:214` | The new-sale body never sends b2bAccountId or crmLeadId, so a 'Wholesale / B2B' sale made in the admin is never invoiced to a trade account, and the B2B 'Invoiced' figures cannot be produced from the admin. |
| `reviews/page.tsx:216` | Delete toasts 'Deleted' without checking res.ok. DELETE is editor-only, so staff (and any failed request) see a false success. |
| `orders/[id]/page.tsx:348` | The items table uses productId as the row key, so two variations of the same product in one order produce duplicate React keys. |
| `orders/[id]/page.tsx:77` | A non-404 load failure sets error and order stays null, so the page says 'Order not found'. The error text is only rendered inside the status panel, which is not shown. |
| `components/sysuser/orders/delivery-log-panel.tsx:107` | The log only offers Delivered after a logged Dispatched event. If staff set 'Shipped' with the status panel (orders/[id]:401), the log has no Dispatched event, so the two status paths drift and the log cannot record Delivered without inventing a dispatch. |
| `customers/page.tsx:51` | The page number is not reset when the page size changes (only on search), so moving from page 5 at 25 rows to 100 rows shows an empty 'No customers found' table. |
| `crm/[id]/page.tsx:241` | interest.replace('_', ' / ') renders custom_order as 'custom / order' and wholesale_b2b as 'wholesale / b2b'; the list uses the proper INTERESTS labels. |
| `crm/[id]/page.tsx:270` | 'Linked sale' and 'Linked B2B account' show raw database ids instead of links (sales/[id]:410 does the same for the website order). |
| `b2b/[id]/page.tsx:691` | The 'Closing sale' options exclude only drafts, so voided sales are offered, although the hint says only confirmed sales are eligible. |
| `b2b/page.tsx:362` | The empty state tells users to 'convert a wholesale lead from the CRM', but no admin UI calls POST /api/sysuser/b2b/convert-lead. |
| `orders/page.tsx:65` | The list fetches have no error handling, so a failed request or a non-JSON response leaves the page on 'Loading…' forever. The same pattern is at customers:39, member-leads:46, crm:109, sales:121, b2b:102 and reviews:183. |
| `reviews/page.tsx:184` | Reviews are fetched with pageSize=100 and no pagination, so anything past the newest 100 in a tab cannot be seen or moderated. |
| `components/ui/datetime-input.tsx:17` | Shows new Date(value).toISOString().slice(0,16) in a datetime-local input, i.e. UTC wall time: in Nepal every stored time displays 5:45 earlier than it is, and 'Now' (36) shows a time 5:45 behind the clock. (Line numbers are HEAD/origin-main. At audit time the worktree held another session's uncommitted edit to this file that addresses it; not verified here.) |
| `components/ui/datetime-input.tsx:30` | onChange parses the input value with new Date('YYYY-MM-DDTHH:mm'), which is browser-local, so any edit (even changing only the date) re-reads the UTC-shown time as Nepal time and moves the stored instant 5:45 earlier; the only caller is blog/[id]/page.tsx (publish scheduling). Fix: display with the local offset (d - getTimezoneOffset) or format in Asia/Kathmandu. (Line numbers are HEAD/origin-main. At audit time the worktree held another session's uncommitted edit to this file that addresses it; not verified here.) |
| `footfall/page.tsx:160` | '- My default -' sends showroomKey undefined, but FootfallSchema requires showroomKey (lib/validation/schemas.ts:1213), so the form's default choice always fails with 'Validation failed'; the hint 'Blank uses your default' (373) is false. |
| `footfall/page.tsx:159` | The POST never sends convertedToSale or linkedSaleId and a 'Sold' inquiry does not set it (lib/marketing/index.ts:210); no other in-repo code writes it (MCP only filters), so entries made here always count as not converted and the two conversion cards stay at 0 for them. |
| `footfall/page.tsx:149` | Save ignores an inquiry that was filled in but not 'Added' (inqDraft), silently dropping it. |
| `staff/page.tsx:258` | Default showroom options have no empty 'Floater' entry, so once a showroom is set it can never be cleared back to floater from the UI. |
| `staff/page.tsx:224` | No field to link a web login (adminUserId), though the API accepts it; lib/staff/index.ts:28 tells an admin without a linked staff record to fix it here, so they cannot record footfall (409) and cannot fix it in the UI. |
| `delivery/page.tsx:74` | new Date(from) parses a date-only string as UTC midnight (05:45 Nepal time) while 'to' (75) is parsed as local time, so the first 5h45m of the From day are excluded from the log and counts. |
| `marketing/page.tsx:83` | Default spend date is the UTC date, so between 00:00 and 05:45 Nepal time the form defaults to yesterday. |
| `marketing/page.tsx:101` | All three tabs show only the first 100 rows (API default limit) with no pagination, while the totals cover every row. |
| `account/page.tsx:18` | Client accepts 8+ character passwords but the server requires 12 + lower/upper/digit/symbol (api/sysuser/auth/change-password/route.ts:13-19) and answers only 'Invalid request', so the user never learns which rule failed. |
| `account/page.tsx:51` | Copy says the bootstrap password is 'changeme'; the seed takes it from ADMIN_BOOTSTRAP_PASSWORD, so the text is stale and misleading. |
| `account/page.tsx:6` | Orphan route: nothing in the nav, header, palette or any file links to /sysuser/account. |
| `components/sysuser/admin-shell.tsx:223` | Palette uses FLAT_NAV for every non-staff role, so editors and viewers are offered owner-only Team and Activity. |
| `components/sysuser/admin-shell.tsx:233` | '+ New blog post / product / page' quick actions link to the list pages; nothing new is created or opened. |
| `components/sysuser/admin-shell.tsx:440` | pathname.startsWith(item.href) marks 'Blog' active on /sysuser/blog/categories and /sysuser/blog/tags, so two nav items are highlighted. |
| `components/ui/select.tsx:61` | Select (HEAD line 61) and Dialog (components/ui/dialog.tsx:35) / Drawer (drawer.tsx:27) all close on a window-level Escape listener, so pressing Escape to close an open dropdown inside a dialog also closes the dialog (stock, footfall, marketing, staff, users, redirects forms). (Line numbers are HEAD/origin-main. At audit time the worktree held another session's uncommitted edit to this file that addresses it; not verified here.) |
| `redirects/page.tsx:125` | Delete ignores the response and always toasts 'Deleted', even on 403 or 500. |
| `users/users-client.tsx:251` | Role dropdown applies on select with no confirm or undo; the change signs that user out (sessionVersion bump) and a demotion revokes their MCP grants (api users/[id]/route.ts:74-97). |
| `users/users-client.tsx:221` | Shows the raw defaultShowroomKey instead of the showroom name. |
| `stock/page.tsx:294` | 'Count correction' is shown to the staff role but POST /api/sysuser/stock/movements is editor-only, so staff fill the dialog and get a 403. |
| `mcp-tokens/page.tsx:147` | clipboard.writeText is not awaited or caught; the 'Copied' toast shows even when copying fails. |
| `activity/activity-client.tsx:25` | No catch and no res.ok check: a network failure leaves 'Loading...' forever and a 403 shows 'No activity yet'. |
| `announcement/page.tsx:48` | Load fallback colours (#c4a35a / #0a0806, old dark theme) differ from the initial defaults (#7e6939 / #faf9f3 at 28-29). |
| `components/ui/sticky-save-bar.tsx:52` | Shows a Cmd+S hint on Modules and Announcement, where no Cmd+S handler exists. |
| `products/[id]/page.tsx:390` | The save payload omits legacyImsCode, qrPayload, seoTitleNe and seoDescriptionNe, and updateProduct writes '?? null' for them (lib/cms/products.ts:405-413), so every admin save erases them; the Telegram sales bot resolves products by qrPayload/legacyImsCode (lib/telegram/core.ts:276), so a saved product stops matching its printed QR/IMS code. |
| `bundles/[id]/page.tsx:80` | The save sends no SEO fields, so updateBundle writes null/false over them (lib/cms/bundles.ts:124-131), and every item is sent with quantity 1 (:92), erasing SEO and item quantities set over MCP. |
| `collections/[id]/page.tsx:74` | The save sends no SEO fields, so updateCollection writes null/false over them (lib/cms/collections.ts:101-108), erasing SEO set over MCP. |
| `components/ui/slug-input.tsx:32` | Link state is a ref: unlinking does not re-render, so the icon keeps showing 'linked'; products created from the list prompt load linked (slug == slugify(name)), so renaming a published product silently changes its URL on save (products/[id]/page.tsx:645). |
| `products/[id]/page.tsx:499` | Delete ignores the response status: it toasts 'Deleted' and navigates to the list even when DELETE failed. |
| `products/[id]/page.tsx:527` | removeImage does not clear thumbnailUrl, so removing the starred photo leaves the product thumbnail pointing at a photo no longer in its gallery. |
| `components/ui/number-input.tsx:28` | At HEAD 6611e25: with step 0.1 the stepper adds floats ((value ?? 0) + 0.1), producing values like 0.30000000000000004, and inputMode='numeric' (:45) hides the decimal key on phones; affects all dimension fields (products/[id]/page.tsx:1001-1049). An uncommitted edit in this worktree (another session) switches to inputMode='decimal' for fractional steps; the float noise remains. |
| `categories/page.tsx:109` | New categories are created without a position (schema default 0); swapAdjacentInOrder (:151-172) swaps position values, so moving between two categories that both have 0 changes nothing while the toast says 'Order updated'. |
| `categories/page.tsx:205` | Edit cards render in fetch order, not by position, so after a move the card stays put; with a search active the card arrows swap with neighbours that are hidden. Same render-order problem on elements/page.tsx:173. |
| `components/ui/data-table.tsx:35` | Select-all replaces the whole selection with the current page, and products/page.tsx never clears selection when search, status or page changes (:71-73), so bulk actions can hit rows the user cannot see. |
| `components/sysuser/product-export-menu.tsx:104` | Export sends only the list's search (as q), not its status filter, and the export route matches q against name only (export/route.ts:43) while the list matches name or slug, so 'export what I see' can return different rows. |
| `components/sysuser/product-picker.tsx:294` | ui/Checkbox renders a <button>, nested inside the row <button> (:284): invalid HTML and two click handlers for one action. |
| `components/sysuser/product-picker.tsx:135` | Picked items are looked up in the loaded catalog, so while it loads (or if the fetch fails) the picker shows 'No products selected yet' for a bundle or collection that has products. |
| `media/page.tsx:166` | The header uploader's 'Pick from library' calls onUploaded, which toasts 'Uploaded' and reloads although nothing was uploaded. |
| `app/api/sysuser/media/cleanup/route.ts:19` | Cleanup scans only the newest 500 rows (take: BATCH_LIMIT) yet the UI reports 'All N rows look clean'; the comment promises a concurrency cap but Promise.all fires every HEAD at once. |
| `components/sysuser/image-uploader.tsx:216` | Library drawer loads only the newest 100 files with no paging, and refetches on every keystroke of the search (no debounce). |
| `bundles/[id]/page.tsx:97` | Bundle save (and collections/[id]/page.tsx:85) shows nothing on success and has no unsaved-changes guard, so staff cannot tell a save happened and lose edits on leaving. |
| `components/sysuser/form.tsx:14` | Field renders <label htmlFor={id}> but no child gets that id, and the label wraps interactive content such as ProductPicker and ImageUploader buttons (bundles/[id]/page.tsx:188-206). |
| `products/[id]/page.tsx:219` | Element options and colours are hard-coded here and in product-picker.tsx:24, so renames, colour changes and deletes made on /sysuser/elements never reach the product editor or picker. |
| `products/[id]/page.tsx:278` | If the product fetch returns 404 or fails, the editor renders a blank 'Untitled product' form with no error. |
| `products/page.tsx:46` | reload() has no try/finally (same pattern in bundles, collections, categories, elements), so a failed request leaves the page on 'Loading…' forever. |
| `app/api/sysuser/products/export/route.ts:62` | The export filename date uses UTC (toISOString), so exports made between 00:00 and 05:45 Nepal time carry yesterday's date. |
| `media/page.tsx:117` | The delete dialog says the file is removed from storage permanently, but objects outside uploads/ (shared IMS bucket) only lose their DB row (api/sysuser/media/[id]/route.ts:60-64). |
| `services/page.tsx:48` | servicePutPayload omits nameNe, durationNe and summaryNe; the PUT route writes `?? null`, so every reorder click wipes the Nepali name, duration and summary of both swapped services. |
| `services/page.tsx:169` | After a swap the rows are not re-sorted, so the table row does not move although 'Order updated' shows; same at showrooms/page.tsx:140 for cards. |
| `showrooms/page.tsx:93` | Create posts address '' and whatsapp '', which ShowroomSchema rejects (min 1); the response is ignored, so '+ New' silently does nothing. |
| `showrooms/page.tsx:143` | Reorder sends the full in-memory rows, so unsaved edits typed into the two swapped cards are saved without pressing Save. |
| `blog/[id]/page.tsx:182` | After Publish (header or Visibility radio) the client keeps publishedAt null, so each later Save sends a fresh now() (lines 152-155) and the published date drifts to the last edit. |
| `blog/[id]/page.tsx:219` | Delete ignores the response and shows 'Deleted' even when it failed; same at blog/categories/page.tsx:119, faqs/page.tsx:161, practitioners/page.tsx:142. |
| `pages/page.tsx:34` | Slug from window.prompt is not slugified; the API requires lower-kebab-case, so 'About Us' fails with alert('Create failed') and no reason (line 43). |
| `pages/[slug]/page.tsx:67` | Save gives no success feedback and there is no unsaved-changes guard; same in services/[slug]/page.tsx:86 and homepage/page.tsx:238. |
| `services/[slug]/page.tsx:88` | Save always PUTs to the route slug; after a slug change the URL is not updated (pages editor does router.push), so the next Save targets a slug that no longer exists. |
| `services/[slug]/page.tsx:84` | An unknown slug leaves 'Loading…' forever (no not-found state); site/page.tsx:438 and homepage/page.tsx:236 do the same when the load fails. |
| `homepage/page.tsx:210` | campaignRail and clearance are rebuilt without badgeLabelNe, and the PUT replaces the whole config, so saving the homepage wipes Nepali badge labels set through MCP. |
| `homepage/page.tsx:267` | Ticking 'Configure' without choosing a collection silently saves null and removes the campaign or clearance section, with no message. |
| `site/page.tsx:1140` | Who-we-are paragraphs re-split and drop empty lines on every keystroke, so Enter at the end does nothing; same for Member benefits at 1191. |
| `site/page.tsx:1782` | Locales box re-splits on every keystroke and drops the empty item, so a typed trailing comma vanishes and a second locale cannot be typed. |
| `site/page.tsx:518` | Logo URL hint says it is shown in the public header and footer, but the Logo component renders static /shaman_gold_icon.png; logoUrl only feeds JSON-LD. |
| `site/page.tsx:623` | Twelve fields have no storefront reader and change nothing: heroCtaLabel/heroCtaHref (623, 653), heroChipTopLeft/BottomRight (661, 670), heroCardBody (689), naturePageHeading/Subheading (1440, 1448), contactSubheading (1573), newsletterHeading/Description (1597, 1606), nav.heroScrollHref (nav-editor.tsx:170), nav.ctaNewsletterButtonLabel (nav-editor.tsx:394). |
| `components/sysuser/nav-editor.tsx:359` | Editing one social link moves it to the end of footerSocials, and the footer renders in array order (components/site/layout/footer.tsx:79), so icon order changes on every edit. |
| `components/sysuser/link-destination-picker.tsx:180` | The picker refuses an empty URL and has no Clear, yet nav-editor.tsx:233 and 336 tell staff to empty a destination to hide an icon; for socials the footer also falls back to hard-coded links when empty (footer.tsx:29-40). |
| `components/sysuser/nav-editor.tsx:699` | HrefPicker passes only next.href, so the picker's 'Opens in new tab' switch (link-destination-picker.tsx:266) does nothing for logo, login, search, wishlist and social destinations. |
| `components/sysuser/link-destination-picker.tsx:174` | Picking a listed target forces external:false, silently undoing the row's External switch (nav-editor.tsx:528, 736). |
| `components/sysuser/nav-editor.tsx:656` | Icon-only 'remove column' button has no aria-label. |
| `components/sysuser/bilingual-field.tsx:62` | EN and NE inputs have no id/aria-label (the header is a span), so screen readers announce unlabeled fields; the required asterisk is visual only. |
| `blog/categories/page.tsx:141` | No loading state: the 'No categories yet' empty state shows until data loads; same at faqs/page.tsx:182 and practitioners/page.tsx:160. |
| `blog/[id]/page.tsx:510` | Featured switch says the homepage editor must still pick the post, but curated picks ignore isFeatured; it only raises the post in the fallback order (lib/api/server/homepage.ts:297). |
| `components/sysuser/link-destination-picker.tsx:130` | Dialog always opens on Sections (or the given defaultKind), not on the kind of the current value, so the current target is not shown as 'current' until the right kind is clicked. |
