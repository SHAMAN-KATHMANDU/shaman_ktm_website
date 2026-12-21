# Component rules: which component does which job

The rulebook for every admin and operations screen under `/sysuser` (and, in a later pass, checkout and the public pages). It says **which component to use for which job**. How things look is set by the tokens in `app/globals.css`: the storefront uses Stone Temple Trinity, and the admin re-points the same tokens to a Notion-like theme (`:root:has([data-admin-theme])`, see `decisions.md`). This file decides component choice, not looks.

Use it like a lookup table: find the job, use the component in "Use", never the one in "Never". If a job is not here, add a row in the same change that needs it, and a line to `docs/ui/decisions.md`.

All components named below live in `components/ui/` unless the path says otherwise. `components/sysuser/form.tsx` is retired: its native `<select>` and checkbox broke these rules (see `inventory.md`), and its last uses were migrated.

## 1. Choosing and entering

| Job | Use | Never |
|---|---|---|
| Pick 1 of 2 to 5 short options | `SegmentedControl` (`segmented-control.tsx`); `RadioGroup variant="card"` when each option needs a description line | A dropdown (`Select`) |
| Pick 1 of 6 or more, or from loaded data (products, customers, staff, showrooms when 6+) | `Select`: it becomes a searchable combobox automatically at 6+ options | A plain non-searchable list; a native `<select>` |
| Pick several of up to ~8 | A row of `Checkbox` | A native multi-select |
| Pick several of many (tags, products) | `TagInput` for free tags; `ProductPicker` (`components/sysuser/product-picker.tsx`) for products | A native multi-select |
| On/off that applies instantly (publish, active, module on) | `Switch`, saves on change, shows a toast; reverts and shows an error if the save fails | `Switch` plus a Save button |
| On/off inside a form that is submitted | `Checkbox` | `Switch` |
| Date | `DateInput` (native date picker, right keyboard on phones) | Free text; three dropdowns |
| Date and time | `DateTimeInput` (shows and saves Nepal local time) | Free text |
| Money (whole NPR) | `MoneyInput` (numeric keyboard, thousands separators) | `TextInput` |
| Quantity or count | `NumberInput` (stepper, numeric keyboard, `min`) | `TextInput`; a dropdown of numbers |
| Other numbers (sort order, percentages, metrics) | `NumberInput` | `TextInput` without `inputMode` |
| Phone | `TextInput type="tel" inputMode="tel" autoComplete="tel"` | Plain text input |
| Email | `TextInput type="email" inputMode="email" autoComplete="email"` | Plain text input |
| Search a list | `SearchInput` inside `ListToolbar` (debounced, `type="search"`, clear button) | A search box that needs Enter or a button |
| Slug | `SlugInput` | `TextInput` |
| Colour | `ColorPicker` | Free hex text only |
| Long text | `Textarea`; Markdown content uses `MarkdownEditor` (`components/sysuser`) | |
| English + Nepali pair | `BilingualField` (`components/sysuser`) | Two unrelated inputs |
| Image or file | `ImageUploader` (`components/sysuser`) | A bare `<input type="file">` |
| Link target (page, product, collection, URL) | `LinkDestinationPicker` (`components/sysuser`) | Free URL text when the target is in the CMS |

Every field sits in a `Field` with a visible label. Required fields are marked. Errors appear under the field (`Field error=`), not only in a toast.

## 2. Records, lists and forms

| Job | Use | Never |
|---|---|---|
| List of records on desktop or tablet | `DataTable` inside a list page: `PageHeader` + `ListToolbar` (search, filters) + `DataTable` + `Pagination` | A table without search when the list can exceed one page |
| The same list on phone | `DataTable` renders cards below 640 px: the `primary` column is the title, `badge` columns sit beside it, `meta` columns become one line under it | A sideways-scrolling table |
| Frequent filters (status, outlet, channel) | Inline in `ListToolbar`: `Tabs` for the status views of the list, `SegmentedControl` for 2 to 5 options, `Select` for 6+ | Filters hidden in a menu or a drawer |
| Sort | Column header click when a table offers sort; otherwise a `Select` in the toolbar | |
| Edit 1 to 3 fields of a record | Inline edit in the row or a `Drawer`; the list stays visible | A full page |
| Short create or edit (up to about 6 fields) | `Drawer` (right panel on tablet and desktop, bottom sheet on phone) | A full page; a centred `Dialog` |
| Long form (7+ fields or several groups) | Its own page: `PageHeader` with back link, `Section`s, `StickySaveBar`, `useUnsavedGuard` | A `Dialog` or `Drawer` |
| Sequence with real dependencies (sale: items, then payment) | One page with numbered sections in the order of the job; a stepper only when a later step truly cannot be shown before an earlier one is done | A stepper for a simple form; one giant unordered form |
| Status change (order, sale, lead, deal, review) | `StatusActions`: one button per valid next state, labelled with the verb ("Mark shipped"), one tap; the destructive ones (cancel, void, reject) confirm first | A dropdown plus Save; a status picker followed by an Update button |
| Views of one record or one list | `Tabs` (status views, record sections such as Details / Stock / History) | Sidebar entries |
| Top-level sections | The tabs in the top bar of `AdminShell` (links in a `nav`, `aria-current`); on phone the bottom bar plus the Menu sheet | `Tabs`; sidebar entries for sections |
| Reorder | `ReorderControls` (`components/sysuser/reorder-row.tsx`) or drag handle with up/down buttons for keyboard | Typing sort numbers when the list is short |
| Reorder a long list (the shop order, hundreds of rows) | Drag handle plus a Move `Menu` (to top, up, down) on each row, a live-region announcement, the sticky save bar (`products/arrange`) | Typing sort numbers; saving on every drop |

## 3. Actions and feedback

| Job | Use | Never |
|---|---|---|
| Primary action | Exactly one `Button variant="primary"` per screen, per drawer and per dialog | Several competing primaries |
| A few related actions on a page or record | Visible `Button variant="secondary"` next to the primary | An overflow menu holding the only common action |
| Many or rare actions (export, duplicate, delete on a record page) | `Menu` (overflow "More" button) | A row of six buttons |
| Row actions in a list | Open the record by clicking the row (title is the link); at most one inline action per row; the rest live on the record | A button cluster on every row |
| Icon button | `IconButton`: icon with a visible label by default; icon-only only for universal icons (close, remove, more, search, back), always with `label` (becomes `aria-label` and tooltip) | An unlabelled icon |
| Success, low stakes | Toast; with an Undo action when the change can be reversed | A confirm dialog before the action |
| Saved | The save button shows "Saving…", then a "Saved" toast; on a form page the sticky bar disappears | Silent success |
| Error the user must act on | Inline at the field (`Field error=`) or a persistent `Banner` at the top of the form that says what went wrong and what to do | A toast that disappears |
| Failure to load a page or list | `ErrorState` with the reason and a Retry button | An endless spinner; an empty list |
| Navigation that looks like a button (Record sale, Open sale, New account) | `ButtonLink` (`button.tsx`): a real link | `Button` with `router.push`; hand-copied button classes on a `Link` |
| Close a drawer that holds typed input | `Drawer dirty={...}` (and `footer={(close) => ...}` for Cancel) | A per-screen confirm helper |
| Destructive or irreversible action (delete, void, cancel order) | `Button variant="danger"` plus `confirm({ variant: "danger" })` whose title names the thing ("Delete product 'Singing bowl 7 metal'?") and whose button repeats the verb | A normal button; a confirm on a harmless action; `window.confirm` |
| Ask for one value (rename, new slug) | `prompt()` from `prompt.tsx` | `window.prompt` |

## 4. The standard for every screen

**States.** Every screen and every list shows:
- **Loading:** `Skeleton` rows (or `Spinner` for a button) within 200 ms. Never a blank area and never a bare "Loading…" line.
- **Empty:** `EmptyState` that says what this list is and offers the first action ("No sales yet. Record the first sale." + button). A filtered-empty list says so and offers "Clear filters".
- **Error:** `ErrorState` (what failed, Retry). Form errors: `Banner` + field errors.
- **Saved:** a toast or the sticky bar disappearing; the record shows its new state.

**Location.** Every page has one `h1` title (`PageHeader`). A record page has a back link to its list (keeping the list's filters). The active section and page are highlighted in the sidebar (and in the bottom bar on phone).

**Persistence.** Filters, search, sort and page live in the URL (`useListState`), so they survive going into a record and back, a reload and a shared link. Scroll position is restored on back. Unsaved form input warns before leaving the page, for links inside the admin as well as reloads (`useUnsavedGuard`).

**Defaults.** Prefill everything the system can know: the staff member's own outlet (showroom), today's date, the logged-in staff member as "sold by", the last used channel and payment method, catalog price for a line. Ask only for what a person must supply.

**Next step.** After finishing an action, offer the likely next one in the success state: after recording a sale, "New sale" and "Open sale"; after adding a product, "Add another"; after confirming a stock count, "Record another".

**Touch.** Targets are at least 44 px on touch screens (`pointer-coarse`), primary actions sit within thumb reach on phone (sticky footer in drawers and forms), nothing is hover-only.

**Words.** Labels use the words staff use ("Outlet" is shown as the showroom's name; "Record sale", "Mark shipped"). One short line of description at most; explanations go into a field hint, not a paragraph above the page.

## 5. Navigation

- At most seven top-level sections, grouped by the job: **Home, Sell, Stock, Customers, Products, Website, Settings** (`components/sysuser/nav.ts` is the one source; the command palette and the phone menu read it too).
- **The top bar segregates the sections** (from 768 px): one tab per section, each a link to the section's first page; the section of the current page is marked (`aria-current`). The row scrolls sideways, with a fade on the side that has more, when the tabs do not all fit; it never wraps. Search, View site (from 1280 px), the theme control and the account menu sit at its right; View site and Sign out are always in the account menu.
- **The sidebar lists only the pages of the current section** (section name, then its pages, the current one highlighted; collapsible to an icon rail). A one-page section (Home, Stock) has no sidebar, and neither has a page without a nav home (`sectionPages` in `nav.ts`). Below 1024 px those pages are a strip above the page. The pages of one area that are views of the same thing (Blog posts, categories and tags) are one item with `Tabs` on the page.
- Phone (below 768 px): a bottom bar with Home, Sell, Stock, Customers and Menu; Menu opens a sheet with every section the role can see, the theme control, View site and Sign out.
- **Colour theme:** System, Light or Dark (`ThemeControl`, a `SegmentedControl`), remembered per browser, set before first paint. Components use the tokens only; a literal colour is allowed only where it is real output (the announcement bar preview, colour swatches, a white icon over a photo).
- Role filtering (`staff` sees the operations sections; owner-only pages) lives in `nav.ts` and is mirrored by the server checks, which stay the real gate.
- Routes never move without a redirect.

## 6. How to add or change a component

1. Look for a row above. If one fits, use it.
2. If the job is new, extend an existing component before adding one. Add a new one only once, in `components/ui/`, and add its row here.
3. Do not add a UI library for something these components can do. If a rule truly cannot be met, record why in `decisions.md`.
4. Corners stay square (`test/design/no-border-radius.test.ts`).

## 7. The public site (WP-14)

Checkout, the account and the public pages use the same rows. The shared components take `variant="storefront"` (or `tone="storefront"` on `RadioGroup`): 48 px fields at 16 px, surface ground, pine focus, 44 px or larger targets on every device, square corners. Extra rows for public pages:

| Job | Use | Never |
|---|---|---|
| Delivery zone, payment method (2 to 5 options with long labels or a hint) | `RadioGroup variant="card" tone="storefront"` | A native `<select>`, bare radios |
| Quantity in the cart, quantity in a form | `NumberInput variant="storefront"` with `min` and `max` (cart max is `MAX_QUANTITY`) | Hand-made − and + buttons |
| Site search, filter by type | `SearchInput variant="storefront"` plus `SegmentedControl variant="storefront"`; query and filter in the URL | A box without a label, state kept only in memory |
| Views of a signed-in account | `AccountNav` (`TabLinks`) | Links in a paragraph |
| Submit button in a form | `<Button type="submit">` (the shared `Button` defaults to `type="button"`) | A bare `<Button>` in a form |
| A refused order, login or save | `Banner tone="error"` at the top of the form, field errors under the fields, values kept | A toast that fades |
| A page that loads data | `loading.tsx` with `PageSkeleton`, `EmptyState surface`, `ErrorState retryLabel=` | A bare "Loading…" line, an error that looks like "nothing found" |
| A link that looks like a button | `Button href` | `<a><button>` |

Forms on the public site are `noValidate` and say what is wrong next to the field; the server still validates. `test/design/storefront-forms.test.ts` guards the habits above.
