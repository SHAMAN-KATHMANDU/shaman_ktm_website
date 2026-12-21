# UI restructure: decisions

One line each, with the reason. Newest at the bottom of each section. Dates are 2026-12-04 unless stated.

## Process

- Work on branch `redesign/admin-departments` from `main` at `6611e25` (PR #160) in a separate worktree; the root checkout sits on an older branch with uncommitted owner edits, so it is left alone.
- Merge to `main` deploys to production on this repo, so nothing is merged or pushed as part of this work; the branch is handed over for review.
- Screens were checked against a throwaway local Postgres created for this work in the session scratchpad (migrated and seeded there only), never a shared or production database.
- `next build` takes about 30 s here, so every screen commit runs typecheck, lint, the unit tests and a full build.
- The audit (control inventory, fit judgement, feature status) was done by four read-only reviewers, one per department, and checked line by line by two more reviewers before anything was changed.

## Scope and brief

- The second brief (restructure, rulebook, flows) replaces the first message's "stop and show me before changing anything": it says to work through all phases and stop only before irreversible changes.
- The first message asked for department tabs on top with a side nav under them; the rulebook in the second brief says top-level sections live in the sidebar, never in tabs. The rulebook wins; the departments became the seven sidebar sections.
- "Notion-like" from the first message was first read as structure only, because the second brief said "do not restyle". The owner then asked explicitly for "proper Notion themed" admin (2026-12-04), which overrides that for the admin only: see "Admin theme" below. The storefront keeps its own look.
- The repo has no written design-system document, only tokens (`app/globals.css`) and components (`components/ui`). `docs/ui/README.md` is added as that index and links the rulebook.

## Components

- `components/sysuser/form.tsx` (a second, older kit with a native `<select>` and checkbox) is retired; its 13 users move to `components/ui`. One kit, one look and one keyboard behaviour.
- `Select` turns searchable at 6+ options by default instead of each caller remembering `searchable`; this makes "6 or more → searchable combobox" automatic.
- `RadioGroup variant="segmented"` now renders `SegmentedControl`, so there is one segmented implementation (with radio-group keyboard support and wrapping on phones).
- `Field` now wires its label to the control (`htmlFor` + `id`) and links hints and errors with `aria-describedby`; before, no admin label was attached to its input.
- `Dialog` and `Drawer` share `useOverlay`: focus moves in, Tab stays in, focus returns to the opener, and Escape is handled on the panel so an open `Select` closes alone instead of also closing the dialog (audit bug).
- `Drawer` is a bottom sheet below 640 px, so its footer action is in thumb reach.
- `DataTable` renders a card list below 640 px instead of a sideways-scrolling table, and opens the record from anywhere on the row or card (`rowHref`), keeping a real link in the first cell for keyboard and middle-click.
- `StickySaveBar` now owns ⌘S/Ctrl+S. It advertised the shortcut on every form but only the product and blog editors had a handler; those two page handlers were removed in favour of the bar's.
- `DateTimeInput` shows and saves local (Nepal) time; it showed UTC wall time, 5:45 early, and shifted the stored time on every edit (audit bug; only caller: blog publish date).
- `MoneyInput` uses the numeric keypad (whole rupees, no decimals); `NumberInput` picks numeric or decimal from its step.
- Touch targets: buttons, inputs, selects, segmented options and menu items are 44 px tall on touch screens (`pointer-coarse:`), unchanged with a mouse; inputs use 16 px text on touch screens so iOS does not zoom on focus.
- New, once each, in `components/ui`: `SegmentedControl`, `DateInput`, `SearchInput`, `ListToolbar`/`FilterField`, `StatusActions`, `Menu`, `IconButton`, `Skeleton`/`SkeletonRows`, `ErrorState`, `Banner`, `TabLinks`, `useListState`/`useScrollRestore`, `useOverlay`. No new dependency was needed.
- Toasts take an optional action (Undo) and stay 7 s when they carry one.
- `useUnsavedGuard` now also catches links inside the admin (sidebar, back links), not only reloads.
- No component gallery route was added: the brief does not ask for one and every component is exercised on the migrated screens.

## Navigation

- The navigation is data (`components/sysuser/nav.ts`) read by the sidebar, the phone bottom bar, the Menu sheet, the section strip and the command palette, so they cannot drift apart; a unit test guards it.
- Built in phase 4 (it is the page shell) and revisited in phase 6 once screens were migrated.
- Seven sections: Home, Sell, Stock, Customers, Products, Website, Settings, named for the job; pages renamed to staff words (Footfall → Walk-ins, CRM leads → Leads, Member leads → Member sign-ups, Delivery log → Deliveries, Media → Photos & files, MCP Connections → AI connections, Team → Team logins).
- Below 1024 px (phones and the counter tablet) a bottom bar (Home, Sell, Stock, Customers, Menu) replaces the sidebar, and a strip above the page lists the current section's pages; from 1024 px the sidebar shows the active section opened.
- Role visibility is unchanged from the old sidebar (staff see operations items, owner-only Team logins and Activity log); the command palette now uses the same filtered list, which fixes editors being offered owner-only pages.
- Reviews and My account had routes but no nav entry; they now sit under Customers and Settings.
- The palette's "+ New blog post / product / page" actions only opened list pages; they were removed rather than kept misleading.

## Backend (additive only)

- `GET /api/sysuser/auth/me` also returns `staff` (the linked staff record: id, name, defaultShowroomKey, active) so forms can prefill outlet and "sold by"; existing fields unchanged.

## Admin theme (owner request, 2026-12-04)

- The admin gets a Notion-like theme: white page, light grey sidebar, `#37352F` text, system sans-serif type with semibold titles, sentence-case labels, grey hover and selection, blue (`#1867B7`) for the one primary action, links and focus, soft tag colours for status.
- Implemented as one token block in `app/globals.css` scoped with `:root:has([data-admin-theme])` (the attribute sits on the `/sysuser` layout), so every page, dialog, drawer, menu and toast in the admin follows it and the storefront is untouched. Pages keep the same semantic classes (`bg-bone`, `text-ink`, `bg-metal-ink` …); only their values change.
- Shared components were restyled once (field labels, table headers, page title, cards, tabs, segmented control, empty state, badges, sticky save bar, sidebar, bottom bar, menu sheet).
- Contrast is AA: ink on white 12.3, secondary text 5.3, white on the primary blue 5.7, input outlines 3.4 (a new `line-strong` token, darker than Notion's own faint borders, so inputs stay visible).
- Corners: the owner chose small Notion-like radii for the admin only (decision page, 2026-12-04, A-1): 4 px on controls, buttons, inputs and tags, 6 px on panels and popovers, 8 px on dialogs, a 12 px top edge on phone sheets. Set only in `:root:has([data-admin-theme])` rules in `app/globals.css` through `data-panel` / `data-popover` / `data-dialog` / `data-tag` / `data-control` hooks on the shared components; the storefront stays square. `AGENTS.md` rule 6 and `test/design/no-border-radius.test.ts` were narrowed to say exactly that (rounded* classes and inline radius stay banned everywhere).
- Fonts: the system UI stack (as Notion uses), with Mukta behind it for Devanagari; nothing new is downloaded for the admin.

## Owner answers (decision page, 2026-12-04)

- A-2: AI connections (MCP) get exactly the rights of the person's admin role.
- A-3: AI connections may record sales, move stock and log payments for staff and above, recorded against the staff member, as in the admin.

## Consolidation pass (2026-12-04)

- Item pickers (sale lines, stock moves and counts, walk-in enquiries, quotes) read `GET /api/sysuser/products?view=variations` through `useVariationOptions`: one row per active variation of a non-archived product, plus a single option for a product without variations. `?all=1` also lists inactive variations and archived products; stock uses it because stock can still sit on them.
- `Drawer` owns the discard question: `dirty` asks before a backdrop tap, Escape or X throws input away; `discardTitle` names the record; a Cancel button takes the guarded close from `footer={(close) => ...}`. Screens no longer hold their own `confirmDiscard` or close guards.
- One API error reader, `components/sysuser/api-error.ts`; a generic "Validation failed" shows the first field error.
- Navigation that looks like a button is a `ButtonLink` (real link). `router.push` stays after a save and in toast actions.
- A panel (`data-panel`) lets an open popover escape its clipped corners (`:has([data-popover])`), so cards can hold selects and menus.
- Showrooms have an optional `active` (admin and MCP; omitted = unchanged). Jhamsikhel's closing is an owner action in the admin, not a data change made here.
- Brand & SEO no longer shows the brand colours (D-98); stored colours and theme tokens round-trip untouched.

## Manual shop order (2026-12-05, owner decision D-96)

- **Where:** a second tab on the Products area, "Arrange order" (`/sysuser/products/arrange`), next to "All products" (`TabLinks`, the Blog pattern). Not a new sidebar item and not a column on the list: the list pages, filters and bulk actions stay as they were. The tab and the page are editor and above, like the API.
- **What it shows:** published products by `Product.position` ascending, ties by name, with a category filter (counts are published products). A Save writes only the products on screen, so arranging one category never moves the rest. The category filter is locked while there are unsaved changes ("Save or discard to switch").
- **How to move a row:** drag the handle (native pointer events, mouse and touch, the page scrolls at the screen edge; no new dependency), or the row's Move menu (Move to top, Move up, Move down) for keyboard and screen readers. A polite live region announces the new place. Unsaved changes use the sticky save bar (Cmd+S) and the unsaved guard; the toast says how many products moved.
- **API:** `PUT /api/sysuser/products/order` `{ids}` (editor and above). In one transaction the position values already held by exactly those ids are sorted ascending and dealt to the ids in the new order. Unknown ids answer 400 with the ids, duplicates are refused. Rewriting a position does not touch `updatedAt` (it is not an edit of the product). One audit entry per save; the product and homepage caches are bumped.
- **Ties:** new products all start at position 0, so a fresh catalogue holds no order to re-deal. When the held values are not all different, the ids get consecutive positions from the lowest held value (the spec's "all share one value" case, widened so a partly tied set cannot lose its order). Those numbers can tie with a product outside the set; ties fall back to name. Arranging the whole catalogue first, then single categories, avoids this.
- **AI parity (D-101):** MCP `reorder_products({ids})` in the products tool module, editor role, the same lib function (`lib/cms/product-order.ts`); `list_products` now also returns `position`. The MCP instructions mention it.
- **Additive reads:** `GET /api/sysuser/products?light=1` also returns `categoryId`, `position` and `priceOnEnquiry`. No change to pricing, stock, orders or the storefront; the storefront rebuild reads `Product.position` for its default order.

## Staff can approve their own AI connection (2026-12-05, owner decision D-101)

- **Screen only on this branch.** `oauth-consent` opens to staff (`RoleGate min="staff"`). The route (`/api/sysuser/oauth-consent/[requestId]`, owner-only here) is changed on `rebuild/wp-13-mcp-access`: staff allowed, role `staff` accepted, the granted role capped at the approver's own role. The two must be deployed together.
- **Role choice:** only the approver's own role and below (owner: owner, editor, staff, viewer; editor: editor, staff, viewer; staff: staff, viewer), one list in `lib/oauth/consent-roles.ts` with a unit test. Preselected: the approver's own role, but never above editor, so an owner must pick Owner on purpose. Each role has a short plain description (Staff: records sales, orders, stock moves, leads and walk-ins; cannot change products, pages or settings).
- **Until the server change is live:** a 403 (on opening the request or on Approve) shows "Only the owner can approve AI connections on this version. Ask the owner to approve it." instead of a generic error. The screen has no Nepali strings, so the message is English only like the rest of it. If the server rejects the Staff role (400), the banner says this version cannot give it yet.
- `test/lib/page-role-gates.test.ts` now expects the oauth-consent page to gate at staff and no longer requires the API to be owner-only for that section, so it passes before and after the MCP branch merges.

## Shop order, review fixes (2026-12-05)

- **Stale list on category switch (fixed):** the working order now carries its category, so an order is never shown under another category, and a move that lands back on the saved order is no unsaved change.
- **Arranging one category first (decided, option a):** while two published products share a position (today every product is at 0, or an older product was left at 0 beside an arranged catalogue), the category filter is locked to "All categories" with a one-line hint. The first Save numbers every published product; then a category can be arranged without moving the rest. The API and the MCP tool keep the spec rule; the MCP description tells an AI to pass the whole catalogue first on an unarranged shop.
- **`position` is optional (D-101 parity):** `ProductSchema.position` has no default. An update that omits it keeps the shop place (MCP `update_product` and the PUT route), so an AI editing a description no longer sends the product to the top. The admin editor still sends it.
- **New products go last (decided):** a product created without a position gets `max(position) + 1`, so it does not jump to the top of an arranged shop; the owner moves it from Arrange order. A product created before this change and still at 0 beside an arranged catalogue shows the "share a place" hint until the next full Save.
- Small: the drag handle is no tab stop (the Move menu is the keyboard path), Products shows no tab bar when only one view exists (staff, viewer), category-view copy says "first in this category", the consent hint says "Selected: Staff", and the staff-role 400 message no longer names roles.


## Public pages on the rulebook (2026-12-05, WP-14)

- The admin kit carries a `storefront` variant instead of a second kit: same components, same keyboard and ARIA, public size and look. Defaults render the admin as before. The card `RadioGroup` gained arrow keys and a single tab stop.
- The Fonepay red, the four delivery zones and the request bodies of checkout and account forms are unchanged (D-113, R4-1, the brief).
- `POST /api/customer/orders` accepts `delivery.notes: null` (the form sends it when the box is empty; the schema refused it). Account change-password has a screen at `/account/password`; the endpoint is unchanged.

## Admin light and dark mode (2026-12-05, owner request)

- **Choice:** System, Light or Dark, remembered per browser (`localStorage` key `sk-admin-theme`, every access in try/catch), System follows `prefers-color-scheme` live. Top bar from 768 px (icon-only `SegmentedControl`), labelled in the phone Menu sheet. The login and reset pages follow the saved choice or the system but have no control.
- **Scope:** the dark tokens live in one rule, `:root:has([data-admin-theme][data-admin-mode="dark"])` in `app/globals.css`, with `color-scheme: dark`. The storefront never renders `[data-admin-theme]`, so it is untouched (storefront screenshots at 375 and 1280 for `/`, `/products` and a product page are pixel-identical to before; one baseline run differs from another by about 200 px on `/products` at 1280 from image decoding, and the after run matches the other baseline exactly).
- **Palette (Notion-like):** page `#191919`, sidebar and headers `#202020`, hover `#2b2b2b`, text `#e6e6e4`, secondary `#9b9b99`, one blue accent. Same token names as the light set. Because `text-bone` (now the dark page colour) sits on fills (primary button, checked box, danger button), the fills are lighter blues and a lighter red than in light mode. `test/design/admin-contrast.test.ts` checks every pair the components use for both sets: text 4.5:1, outlines and focus 3:1.
- **No flash:** an inline script as the first child of the admin layout sets `data-admin-mode` on its parent before first paint. The CSP already allows inline scripts, so `next.config.ts` is unchanged and no nonce was added (a nonce would switch `'unsafe-inline'` off for scripts). The layout div has `suppressHydrationWarning` because the attribute is set before React sees it. `ThemeSync` re-applies it after mount, on live changes and after client-side navigation (inline scripts do not run on a client render). The control reads the saved value with `useSyncExternalStore` (server snapshot "system"), so there is no hydration warning; checked under `next dev`.
- **Scrims:** `bg-ink/55` on the dialog, drawer, palette and sheet would be a pale veil in dark (ink is light), so one dark-scope rule turns it into `rgba(0,0,0,.6)`. The components are shared with nothing on the storefront, so their classes did not change.
- **Literal colours:** the Google result preview now uses tokens (it was white with Google's blues; in dark mode Google's own results page is dark too). The film icon over a photo and the swatch icon over a user-chosen colour are plain white (a token flips in dark). Left literal on purpose because they are real output: the announcement bar preview, colour swatches and the colour picker's palette, and the logo tile (it inverts: light tile, dark letter).

- **Loading fallback (fix round, 2026-12-05):** `app/loading.tsx` is the root Suspense fallback and, on a cold server, can stream before the admin layout and its theme script. For `/sysuser` paths it now renders its own `[data-admin-theme]` wrapper with the same inline script (and sets the mode on mount for client renders), so a dark admin never paints the light default. The section tabs use `aria-current="true"` (the sidebar item keeps `"page"`), and the narrow-screen strip is named "{Section} page links" so it does not share a landmark name with the sidebar rail.

## Top bar sections, sidebar pages (2026-12-05, owner request)

- **Top bar = sections.** From 768 px the seven sections are tabs (links in `nav aria-label="Sections"`, `aria-current="page"` on the section of the current page, the existing `activeNav` rule, role-filtered by `navForRole`). Each links to the section's first page. When they do not all fit (about 768 to 1100 px) the row scrolls sideways with a fade on the side that has more and the active tab is scrolled into view; it never wraps. Tabs are 56 px tall, with a visible focus outline.
- **Sidebar = pages of the active section** (section name, its pages with icons, current page highlighted, collapsible to an icon rail with labels as tooltips), from 1024 px. `sectionPages()` in `nav.ts` is the one rule (unit-tested per role). It returns nothing for a one-page section (Home, Stock; Website for staff) and for a page with no nav home (the AI approval screen): a sidebar with one link is chrome with no job, and the tab already says where you are. In those cases the collapse button is hidden too.
- **Tablet (768 to 1023 px):** the top bar tabs replace the bottom bar, so the bottom bar and Menu sheet now hide from 768 px (were 1024), and the pages of the section stay as the strip above the page. The sticky save bars that sat above the bottom bar moved their `lg:bottom-0` to `md:bottom-0` (sticky-save-bar, sales/new, homepage, site, collections, bundles).
- **Phone (below 768 px):** unchanged: bottom bar with Home, Sell, Stock, Customers, Menu; the sheet lists every section and now holds the theme control.
- **Account menu:** the email link and Sign out button became one menu (the staff initial): My account, View site, Sign out. View site also stays in the bar from 1280 px. The brand name shows from 1280 px and on phones; the search label too. `Menu` gained an optional `icon`.
- **Landmarks:** the two navs have different labels ("Sections", "{Section} pages"); the radius rule in `globals.css` was updated to the new labels.
