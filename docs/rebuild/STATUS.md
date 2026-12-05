# Rebuild status

One row per work package. Updated as each WP moves. Spec: `docs/SHAMAN-LUXURY-REBUILD-SPEC.md`. Decisions: `DECISIONS-LOG.md`. All questions on the decision page https://claude.ai/artifact/BkjtswqJ9KfZtySmrLExbQ are answered (rounds 1 and 2); see DECISIONS-LOG.md.

**How work reaches the owner (D-99).** Each WP is a branch `rebuild/wp-XX-…` with a draft pull request and local run steps. Nothing is merged by Claude: a merge to `main` deploys to production and runs migrations.

| WP | Status | Branch / PR | Left to do | Waiting on |
|---|---|---|---|---|
| WP-00 Discovery | Done 2026-12-04 | `rebuild/wp-00-discovery` (not pushed: R3-1) | — | Owner asked to continue into the redesign without a separate approval stop |
| WP-01 Tokens and type | Built, verified, fixed (local) | `rebuild/wp-01-tokens` (not pushed: R3-1) | — | Owner's publishing choice (R3-1) |
| WP-02 Global chrome | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-02-chrome` (not pushed: R3-1) | Nepali nav strings to the D-111 reader batch; the admin's header and footer link cards no longer drive the storefront | Owner: keep or retire those admin link fields |
| WP-03 Card and listings | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-03-cards` (not pushed: R3-1) | Photo grade stays off until approved; campaign badges and member price are no longer drawn on cards | Owner: photo grade on the picks page; how a campaign is marked (WP-04) |
| WP-04 Homepage | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-04-home`, merged into `rebuild/stage-c` | 48 pieces and 65 % of the old page length (spec: about 24, about half); Member Circle form not placed; live homepage picks to write after deploy | Owner: Member Circle place, trim or keep, copy approval (WP-04-copy.md) |
| WP-05 Product page | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-05-product`, merged into `rebuild/stage-c` | Migration `20261205100000_product_details` (add columns only); Material/Care/Finish values are empty live | Owner: Finish word in Nepali; brand voice details lines vs fields |
| WP-06 Concierge and cart | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-06-concierge`, merged into `rebuild/stage-c` | JSON-LD and the Meta feed still say InStock for untracked pieces (WP-12) | Owner: message language, panel copy (WP-06-copy.md) |
| WP-07 USD pricing | Built, verified (one blocker: cart overlap at 375 px), fixed (local) | `rebuild/wp-07-usd` (not pushed: R3-1) | Check that the production box can reach nrb.org.np before release (otherwise prices show NPR only) | — |
| WP-08 Collections and material | Built, verified (pass with gaps), fixed (local) | `rebuild/wp-08-collections`, merged into `rebuild/stage-c` | Material values for 347 products proposed (WP-08-materials.json), local only; 4 cover swaps proposed, not applied (the session's safety check stopped the live write); category merges proposed | Owner: materials approval, covers (or a permission rule for set_entity_image), merges |
| WP-09 Nepali parity | Batch 1 drafted, verified (pass with gaps), fixed (local) | `rebuild/wp-09-nepali`, merged into `rebuild/combined` | Batch 1 (categories, collections, services, showrooms, pages) and the 211 new UI strings await approval (decision page round 6); product Nepali waits for the approved English listings (D-87) | Owner or a Nepali reader (D-111) |
| WP-10 Brand voice in CMS and MCP | Built, verified, fixed (local) | `rebuild/wp-10-brand-voice` (not pushed: R3-1) | — | R3-1 |
| WP-11 Catalogue clean-up | Batch 1 (80 statues and home objects) fact-checked and on the approval page https://claude.ai/artifact/AwczhBbnmhwSD8xPSmRqRR | `rebuild/wp-11-catalogue` (docs) | Apply approved listings; batches 2 and 3; Nepali batches (D-111) | Owner approval; a permission rule for the MCP write tools (the session's safety check stopped a live write) |
| WP-12 Quality pass | Built, verified (pass with gaps), fixed (local); freshness re-run on `rebuild/combined`: 39 of 39 | `rebuild/wp-12-quality`, merged into `rebuild/combined` | Lighthouse mobile 92 / 98 / 90 (home, listing, product) when WP-12 measured; re-measured on `rebuild/combined` the same day 83 / 85 / 83 (median of 3), and the WP-12 branch measured back to back scored the same (82 to 84), so the gap is the machine and the remote photos (LCP about 4.5 s), not the merge; measure on production after deploy. Accessibility 98 to 100; 0 broken internal links; 39 of 39 cache-freshness paths fresh on the next request; honest availability in JSON-LD and the Meta feed; real 404s; /ne lang, canonical and hreflang | Owner: tracker loading (R7-1), product description tail (R7-2), Meta feed value (R7-3) |
| WP-14 Public pages and checkout on the rulebook | Built, verified (one blocker: search dropped letters), fixed (local) | `rebuild/wp-14-public`, merged into `rebuild/combined` | Checkout, account, cart and content pages on the rulebook; request bodies byte-identical; found three live bugs (see below) | Owner: copy (round 7) |
| WP-13 AI connections (MCP) access | Built, verified, fixed (local) | `rebuild/wp-13-mcp-access` (on top of WP-10; not pushed: R3-1) | Admin consent page must let staff approve (admin branch) | R3-1, R3-2 |

## Decided by Claude (recorded, reversible)

- WP-13 is added for the owner's request "make MCP access each and everything proper"; the spec has no package for it. The CMS integrity fixes discovery found (report Q-22) go first in WP-13 rather than in a separate WP-00b.
- The admin's Notion theme lives on `redesign/admin-departments` and scopes itself with `:root:has([data-admin-theme])`. WP-01 scopes the storefront the same way, so the two land in any order without restyling each other (report Q-15).
- The spec's facts are corrected to the live numbers of 4 Dec 2026 below; acceptance criteria use these numbers (report Q-30).

- Stage C works from one integration branch, `rebuild/stage-c` = WP-01, WP-02, WP-03, WP-07, WP-10, WP-13 and the stage A docs (2026-12-05). Each stage C package branches from it. The two material-family lists from WP-02 and WP-03 are now one (`lib/catalogue/filters.ts`).
- Code defaults say "three showrooms" (D-103 wording; commits `21f3fbe` on WP-02 and `677e7b1` on the admin branch). Jhamsikhel must be switched off before that copy ships; live CMS copy that says four goes to the owner's text batch.
- The USD figure uses Nepal Rastra Bank's buying rate (WP-07). Buying and selling differ by well under 1 %; switch in `lib/fx` if the owner prefers selling.
- "Ready to ship" and Add to cart follow checkout's own stock rule (`placeOrder`): product-level count for products without variations, the Online pool for variations; untracked shows Reserve only (D-85). One rule, so the button never offers what checkout refuses.
- Local checks for stage C run on a mirror of the live public catalogue (349 published products, 21 categories, 9 collections, 3 services) in a throwaway local database, one copy per package. Nothing is written to the live site.

- Stage C (2026-12-05) is merged into `rebuild/stage-c` without conflicts; on the merged branch typecheck, 1,235 tests, i18n parity (497 keys) and the build pass. Two follow-ups there: breadcrumbs say Shop and Sessions with no element in the product path (D-83, D-47), and the Nepali home copy defaults say three showrooms.
- The admin follow-ups are on `redesign/admin-departments`: Products > Arrange order (D-96; new products go last, an update that leaves out position keeps it) and staff approval of AI connections (D-101; needs WP-13 deployed with it).

- `rebuild/combined` (2026-12-05) is the one branch to review: the admin restructure (`redesign/admin-departments`) merged with every storefront package (WP-01 to WP-14 except WP-11, which is docs). Five merge conflicts were resolved there (admin editors keep the rebuild's new fields; Brand voice is in the admin menu). On it: typecheck, 1,366 tests, i18n parity (569 keys), lint 0 errors and the build pass.
- Live bugs found by WP-14 and checked against `main` and live data (0 customer accounts and 0 online orders ever): the account form buttons never submit, checkout refuses an empty "special instructions" box, and a placed order lands on an empty cart. A minimal fix from `main` is on its own branch `fix/account-buttons-and-checkout-notes` (`f9bdefe`), tested end to end locally; it is the owner's call to ship (R3-3).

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

## Needs the owner now

- **Service renames (D-109).** Two ways: (a) in the admin, Website → Services, rename "Sound Healing Session (Private)" to "Private Sound Healing" and "Sound Healing (Stupa)" to "Stupa Sound Healing", and set positions 1 and 2; or (b) allow Claude to update services through the AI connection (a permission rule for the Shaman Kathmandu `update_service` tool). Either way the related product `singing-bowl`, which no longer exists, has to be replaced or removed on both services first: say which singing bowl to link, or none.
- **Jhamsikhel (D-103).** Switched off once the `active` setting ships (WP-13 and the admin branch); until then it still shows as a fourth showroom.

- **Homepage picks and photo grade (D-80, D-54).** On https://claude.ai/artifact/DdedxF8kMBNyMSmWagevnp: 8 signature pieces and 12 wall pieces are pre-ticked; adjust and Confirm. The same page asks whether the mild photo grade goes on every product tile.
- **Footer tagline.** The live CMS copy says "Four showrooms across the valley" (`homeCopy.footerTagline`); part of the D-103 text batch.
- **Publishing (R3-1, R3-2, R3-3; D-138).** Done 5 Dec 2026: PR #161 (sign-in and checkout fix), #162 (MCP and brand voice) and #163 (admin) merged and deployed. Access findings stay in the owner's private note; with #162 live they are closed.
- **Applying approved listings (WP-11).** Writing approved copy to the live CMS needs the owner to allow the Shaman Kathmandu MCP write tools (update_product and set_nepali_fields) for this work; the session's safety check stops them otherwise.

## Owner decisions of 5 Dec 2026 (branch `rebuild/owner-decisions-1205`, D-114 to D-129)

Built locally on top of `rebuild/combined`, not pushed: homepage trimmed to 41 pieces (D-114), details live in the product fields (D-115, D-116), eighth material family `other` and menus hide families under 5 pieces (D-117, D-118), four categories and the showrooms story redirect (D-119, D-124), search descriptions without the city (D-120), order wording (D-121), photo grade on every tile (D-122), Thamel in Sherbhawan (D-123), `scripts/load-material-values.ts` (D-127). Live steps for after each deploy: `DEPLOY-RUNBOOK.md`. Story rewrite draft for the owner: `R4-8-story-draft.md`. Still open: R4-1, R4-9, R5-3, R5-4, R5-10, R5-11, R7-1, R7-3.
