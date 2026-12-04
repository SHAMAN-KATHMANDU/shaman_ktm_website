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
- "Notion-like" from the first message is read as structure (quiet chrome, one column of content, few controls on screen), not looks; colours, type and square corners stay Stone Temple Trinity, as the second brief requires.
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
