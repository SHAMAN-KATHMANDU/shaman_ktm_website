# Admin UI: design system index

The admin (`/sysuser`) and the storefront share one set of token names in `app/globals.css`. The storefront uses **Stone Temple Trinity v3.0** values; the admin re-points them to a **Notion-like theme** (white, light sidebar, system sans, one blue accent) with `:root:has([data-admin-theme])`.

| Part | Where | Rule |
|---|---|---|
| Tokens: colours, type, shadows, motion | `app/globals.css` (`@theme`) | Use the tokens; never hard-code a colour |
| Square corners | `test/design/no-border-radius.test.ts` and the catch-all in `app/globals.css` | No `rounded*`, no `border-radius` |
| Components | `components/ui/*` (shared primitives), `components/sysuser/*` (admin editors and pickers) | One component per job |
| **Which component does which job** | [`component-rules.md`](component-rules.md) | Read this before adding or changing any control |
| Navigation | `components/sysuser/nav.ts` (one config for the top bar tabs, sidebar, bottom bar, menu, palette) | Seven sections at most: top bar = sections, sidebar = pages of the current section |
| Light and dark mode | `app/globals.css` (dark block), `components/sysuser/theme.tsx` | Tokens only; `test/design/admin-contrast.test.ts` checks every pair |

Docs from the 2026-12 restructure:

- [`component-rules.md`](component-rules.md): the rulebook (job → component), and the standard every screen meets (states, location, persistence, defaults, next step, touch).
- [`inventory.md`](inventory.md): the stack, every admin route, every primitive and its duplicates, broken or fake features, bugs found (the "before").
- [`controls.md`](controls.md): every interactive control on every screen, before.
- [`component-fit.md`](component-fit.md): every control that was the wrong fit, ranked by use, with the replacement and clicks before and after.
- [`flows.md`](flows.md): the top staff tasks with steps before and the target.
- [`decisions.md`](decisions.md): every non-obvious decision with its reason.
- [`report.md`](report.md): what was done, measured against `flows.md`.
