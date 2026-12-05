# Rebuild status

One row per work package. Updated as each WP moves. Spec: `docs/SHAMAN-LUXURY-REBUILD-SPEC.md`. Decisions: `DECISIONS-LOG.md`. Questions the owner still has open live on the decision page https://claude.ai/artifact/BkjtswqJ9KfZtySmrLExbQ (round 2: Q-21 to Q-31).

**How work reaches the owner (D-99).** Each WP is a branch `rebuild/wp-XX-…` with a draft pull request and local run steps. Nothing is merged by Claude: a merge to `main` deploys to production and runs migrations.

| WP | Status | Branch / PR | Left to do | Waiting on |
|---|---|---|---|---|
| WP-00 Discovery | Done 2026-12-04 | `rebuild/wp-00-discovery` | — | Owner asked to continue into the redesign without a separate approval stop |
| WP-01 Tokens and type | Next | `rebuild/wp-01-tokens` | Gallery-plaster tokens scoped to the storefront, Marcellus/Mulish/Mukta, gold out of the UI, motion that waits at opacity 0 removed | Q-31 (colour exemptions: Fonepay, email) |
| WP-02 Global chrome | Planned | | Header, Shop panel, footer, account menu, Bundles link hidden while empty | Q-21 (Jhamsikhel), Q-22 (Showrooms page or Contact) |
| WP-03 Card and listings | Planned | | One 4:5 card, filters, manual sort (D-96), photo-grade approval (D-54) | — |
| WP-04 Homepage | Planned | | Section order 3.5, homepage config and MCP schema extension, editor | Q-28 (stories), Q-27 (service names) |
| WP-05 Product page | Planned | | Layout D-60, details block, Material/Care/Finish fields (D-97) | Q-23 (finish list) |
| WP-06 Concierge and cart | Planned | | Add to cart only with online stock (D-84, D-85), Reserve this piece, viewing and delivery panels | Q-25, Q-26 (message contents, showroom choice) |
| WP-07 USD pricing | Planned | | Daily Nepal Rastra Bank rate with last-good fallback (D-82) | — |
| WP-08 Collections and material | Planned | | Collection pages, material browsing, elements filter, cover review (D-81) | Q-24 (material families) |
| WP-09 Nepali parity | Planned | | UI strings with every WP; content drafts in approval batches | Q-29 (who writes Nepali) |
| WP-10 Brand voice in CMS and MCP | Next | `rebuild/wp-10-brand-voice` | BrandVoice record, admin page, get/update_brand_voice, listing workflow rewrite (11.3) | — |
| WP-11 Catalogue clean-up | Next (proposals only) | `rebuild/wp-11-catalogue` | Batch 1 proposal (statues and home objects) as an approval page; nothing written before approval (D-87) | Owner approval per batch |
| WP-12 Quality pass | Planned | | Lighthouse, accessibility, SEO, structured data | Q-30 (caching) |
| WP-13 AI connections (MCP) access | Next | `rebuild/wp-13-mcp-access` | CMS integrity fixes (site save wiping modules, homepage Nepali badge label, wholesale flag, homepage reference checks); roles matched to the admin (D-101); missing reads; staff-attributed writes for sales, stock, payments, leads, walk-ins, deliveries (D-102) | — |

## Decided by Claude (recorded, reversible)

- WP-13 is added for the owner's request "make MCP access each and everything proper"; the spec has no package for it. The CMS integrity fixes discovery found (report Q-22) go first in WP-13 rather than in a separate WP-00b.
- The admin's Notion theme lives on `redesign/admin-departments` and scopes itself with `:root:has([data-admin-theme])`. WP-01 scopes the storefront the same way, so the two land in any order without restyling each other (report Q-15).
- The spec's facts are corrected to the live numbers of 4 Dec 2026 below; acceptance criteria use these numbers (report Q-30).

## Facts corrected to the live site (4 Dec 2026)

| Spec | Live |
|---|---|
| F-01 four showrooms | Four active in the CMS, Jhamsikhel included (owner to confirm, Q-21) |
| F-02 12 drafts | 13 drafts, 363 products in all statuses |
| F-04 37 with online stock show Add to cart | 37 have online stock, but product pages show an enabled Add to cart on up to 287 priced products, because untracked stock counts as in stock (fixed by D-84, D-85 in WP-06) |
| F-05 177 jewellery | 177 in all statuses, 168 published |
| F-06 water 91 | water 90 published |
| F-07 gold `#C4A35A`, green CTAs | UI golds are `#a98e52`, `#7e6939`, `#7a6638`; primary CTAs are gold-brown; only WhatsApp buttons are green; `#C4A35A` is in site config data only |
| F-10 one square photo | Card images are 3:4; many products have several photos |
| F-17 two episodes, both 13 May | 10 published posts; Episode 01 is dated 2 May, Episode 02 13 May, 8 guides 16 Nov |
