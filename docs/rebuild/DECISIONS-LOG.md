# Decisions log

New decisions by the owner, dated, with a D- id, continuing the spec's numbering. Spec decisions D-01 to D-79 stay in `docs/SHAMAN-LUXURY-REBUILD-SPEC.md`. Source of each answer: the decision page https://claude.ai/artifact/BkjtswqJ9KfZtySmrLExbQ (collection `answers`).

## 2026-12-04 (answers to Q-01 to Q-20 and A-1 to A-3)

| ID | Answers | Decision |
|---|---|---|
| D-80 | Q-01 | Claude picks the 8 signature pieces and the 8 to 12 wall pieces from the live catalogue (statues and home objects first, D-44) and sends them as a picker page with the picks pre-ticked; the owner adjusts there, and later in the admin. (Updated in round 2: "picker" with the note "You pick".) |
| D-81 | Q-02 | Claude reviews the 21 category covers and 9 collection covers and swaps any where a better existing product photo fits ("You do it"). Image-field changes only; logged per change. |
| D-82 | Q-03 | The daily NPR→USD rate comes from Nepal Rastra Bank's published daily rate. |
| D-83 | Q-04 | Main navigation: Shop · Sessions · Stories · Showrooms (section 4 proposal accepted). |
| D-84 | Q-05 | No price threshold: Add to cart appears whenever there is online stock; "Reserve this piece" appears on every product. |
| D-85 | Q-15 | A product with no stock count recorded (untracked) shows "Reserve this piece" only, until a stock count is entered. |
| D-86 | Q-06 | The brand voice guide governs all customer-facing text: products, collections, pages, services, blog posts and WhatsApp replies. |
| D-87 | Q-07 | All 349 listings are rewritten to the guide, in this order: statues and home objects, then the nine collections, then jewellery. Each batch goes to the owner as a table and is written only after approval. |
| D-88 | Q-08 | Origin: say nothing about where a piece comes from unless the owner has confirmed it. |
| D-89 | Q-09 | "Saur wood sourced from sustainable timber" on the Ganesha listings can be backed: keep it. |
| D-90 | Q-10 | Keep shamankathmandu@gmail.com for now. |
| D-91 | Q-11 | No international card payments or fixed shipping rates: international orders by WhatsApp quote. |
| D-92 | Q-12 | No fixed launch date. |
| D-93 | Q-13 | Claude drafts the four material stories (saur wood, brass, cowrie, bamboo) from facts already on the listings; the owner approves before they go live. |
| D-94 | Q-14 | Magazine blocks use the best existing product photos for now. |
| D-95 | Q-16 | Superseded by D-103: Q-16 said the site had removed Jhamsikhel, which was wrong (only the demo data had). Re-asked as Q-21. |
| D-96 | Q-19 | Default shop order is a manual order the owner sets in the admin (drag to sort), statues and home objects first. |
| D-97 | Q-20 | Products get Material, Care and Finish fields, in English and Nepali; "By material" browsing uses the Material field. |
| D-98 | Q-17 | The unused theme mode and brand-colour settings are hidden in the admin; the tokens in code decide the look. |
| D-99 | Q-18 | Each work package reaches the owner as a draft pull request with local run steps; the owner merges (a merge to main deploys to production). |
| D-100 | A-1 | The admin uses small Notion-like corner radii; the storefront stays square. |
| D-101 | A-2 | AI connections (MCP) get exactly the rights of the person's admin role. |
| D-102 | A-3 | AI connections may record sales, move stock and log payments for staff and above, recorded against the staff member. |

## 2026-12-04, round 2 (answers to Q-21 to Q-31)

| ID | Answers | Decision |
|---|---|---|
| D-103 | Q-21 | Jhamsikhel (Ruby's Collection) is closed. Unpublish it (kept in the CMS, never deleted) and say three showrooms everywhere. Note: nothing can mark a showroom closed today (the `active` field exists and the storefront honours it, but neither the admin nor MCP can set it); WP-13 and the admin add it, then it is switched off. Copy that says "four showrooms" (the 16 Nov blog post, the homepage stats row, `contact.address`) goes to the owner in a text batch. |
| D-104 | Q-22 | "Showrooms" in the main navigation opens the existing Contact page (which lists the showrooms). |
| D-105 | Q-23 | Finish is one of a fixed list: oiled, polished, brushed, painted, plated, natural. |
| D-106 | Q-24 | Material families for browsing: wood; brass and metal; shell and pearl; stone and crystal; bamboo and rope; textile; clay. |
| D-107 | Q-25 | "Reserve this piece" message: product name, link and price, plus the SKU only when it is unique. |
| D-108 | Q-26 | An optional "Preferred showroom" choice next to Reserve, remembered for the visit, added to the message when chosen. |
| D-109 | Q-27 | Rename the services to the spec's names (Tibetan Bowl Therapy, Private Sound Healing, Stupa Sound Healing) and order them by price. Not yet applied: the live write was stopped by the session's safety check, and both sound-healing services link to a related product `singing-bowl` that no longer exists, so the CMS refuses any full save of them until that link is changed. Needs the owner (see STATUS.md). |
| D-110 | Q-28 | Homepage stories are curated in the admin (the two Episodes for now). |
| D-111 | Q-29 | Claude drafts Nepali in batches; the owner or a Nepali reader approves each batch before it is written. |
| D-112 | Q-30 | Pages may cache catalogue and homepage reads and refresh on every save (tag-based revalidation). |
| D-113 | Q-31 | Keep Fonepay's red (their brand); restyle the order emails to the new look; leave the dormant coming-soon page and the crash page as they are. |

## 2026-12-05, rounds 4 to 7 (answers to R4 to R7, C-1 to C-8, N-1 to N-6, M-1 to M-8 and the picks page)

Source: the decision page https://claude.ai/artifact/BkjtswqJ9KfZtySmrLExbQ. Ids below cite the question that was answered. Questions the owner has not answered in this batch (R4-1, R4-9, R5-3, R5-4, R5-10, R5-11, R7-1, R7-3) get no D- id here; they stay open in STATUS.md.

| ID | Answers | Decision |
|---|---|---|
| D-114 | R5-2 | Trim the homepage: the new-arrivals and gifts rails show 6 pieces and each magazine block shows 3. The wall stays up to 12 and the signature rail 8. With the owner's picks that is 41 pieces (12 + 8 + 9 + 6 + 6), down from 48. The stored config schema still accepts what it accepted (a block may hold up to 4 picked products, the new-arrivals field is unchanged); the page does the trimming. |
| D-115 | R5-5 | Material, Care and Finish live in the product fields only. Descriptions stop repeating them: the brand voice guide (sections 3, 4, 5 and the checklist), the listing checker and the MCP listing workflow no longer ask for those lines, and a description that still carries them is flagged as duplicated. The details are written with `update_product` (material, care, finish) and the Nepali with `set_nepali_fields` (materialNe, careNe). Dimensions and Element are unchanged: they stay as the Dimensions field and the element tags. |
| D-116 | R5-6 | A listing whose Finish says "Natural oil" maps to the finish `natural` (not `oiled`). Written into the listing prompt and the brand voice guide. |
| D-117 | R5-7 | Add an eighth material family for the 29 pieces in glass beads, resin and coconut shell: slug `other`, label "Other materials" in English and "अन्य सामग्री" in Nepali. The decision page called it "Other natural materials". That wording is not used: glass and resin are not natural, and the brand voice forbids a claim the listing cannot back (section 10). The four homepage material panels stay as they are. |
| D-118 | R5-8 | The Shop panel and the phone menu list a material family only when it has at least 5 published pieces. Its `/products?material=` page keeps working for any family. |
| D-119 | R5-9 | Merge four small categories by permanent redirect, with the `/ne` twins: `mirrors` and `hanging-decoration` into `wall-decor`, `seashell-items` into `home-and-altar`, `boxes-and-storage` into `furniture`. Wellness (1 piece) stays. Moving the products and renaming Furniture to "Furniture and Storage" are live CMS changes made after deploy (runbook). |
| D-120 | R7-2 | Product search descriptions drop ", Kathmandu.": they keep the opening line and the material. A city after a material can read as a claim about where a piece was made (D-88). |
| D-121 | R7-4 | Order pages say "Payment pending" for any unpaid order and "Cash on delivery" only for cash-on-delivery orders, in English and Nepali. |
| D-122 | D-54 (picks page) | The photo grade is approved, "apply as shown": the `.photo-grade` class (saturate 0.94, contrast 1.05) goes on every product tile photo (cards, grids, rails, the wall), not on the product page gallery. |
| D-123 | R4-2 (owner note) | The Thamel showroom is in Sherbhawan, not on Mandala Street. Address: "Sherbhawan, Thamel, Kathmandu 44600" (Nepali "शेरभवन, ठमेल, काठमाडौं ४४६००"; the Nepali spelling of Sherbhawan is Claude's transliteration and needs a Nepali reader's check). Code defaults and mocks change now; the live showroom record, FAQ and About text change after deploy (runbook). |
| D-124 | R4-2 to R4-7 | The round 4 proposed texts are approved: FAQ showrooms (three, not four), FAQ Thamel handicrafts, FAQ Lalitpur or Bhaktapur, FAQ delivery zone wording (R4-5, which follows R4-1: it is applied only once Jhamsikhel leaves checkout, and R4-1 is still open), About text and search description, and the story "Visit Us: Our Showrooms in the Kathmandu Valley" with the new slug `visit-our-showrooms-in-the-kathmandu-valley` and a redirect from the old address (a code redirect in `next.config.ts`, because the CMS redirect table has no consumer). The Thamel address in those texts reads Sherbhawan (D-123). |
| D-125 | R4-8 | "Unique Home Decor in Jhamsikhel" is rewritten as a general styling story with no showroom. Claude drafts it for the owner's approval (`docs/rebuild/R4-8-story-draft.md`); nothing is changed on the live post. |
| D-126 | C-1 to C-8, N-1 to N-6 | All round 7 and round 6 copy is approved, English and Nepali: homepage blocks, material stories, headings, product page labels, Reserve and viewing text, material pages, checkout and account messages, search titles, and Nepali batch 1 (categories, collections, services, showrooms, pages, 211 UI strings). The copy tables carry the approval line. |
| D-127 | M-1 to M-8 | The proposed Material values are loaded for all eight groups, including the 29 pieces with no family (now the family "Other materials", D-117). Values are in `WP-08-materials.json`; `scripts/load-material-values.ts` writes them (dry run by default). |
| D-128 | R5-1 | Member Circle stays behind its module flag (`homeMemberCircle`), at the end of the homepage. The owner said member sign-ups are important: switching the flag on starts collecting them, so it is a deliberate step in the runbook. |
| D-129 | D-80 picks | The homepage picks are confirmed. Wall (12): rudrakastha-vinayak-hand-carved-wooden-ganesha-statue, divyamurti-ganesha-hand-carved-wooden-ganesha-statue, relaxed-buddha, praying-buddha, hand-carved-grazing-wooden-rhinoceros-sculpture, ganesh-folding-panel, macrame-lounge-chair, wooden-mosaic-storage-box-variasi, padmamandala-ganesha-hand-carved-wooden-wall-panel, cowrie-shell-wall-medallion, natural-bamboo-pendant-lamp-35cm, cowrie-shell-wall-mirror. Signature (8): anantavriksha-ganapati-hand-carved-wooden-ganesha-statue, pushpamala-ganapati-hand-carved-wooden-ganesha-statue, namaste-buddha-2-74, laughing-buddha-wooden-sculpture-2-292, buddha-folding-wooden-wall-panel-painting, tibetan-carpet-teakwood-chair, natural-bamboo-ring-table-lamp-40cm, macarame-seashell-chandelier. Written with `update_homepage_config` after deploy (runbook). |
| D-130 | R4-1 | Jhamsikhel leaves the checkout delivery zones for new orders; past orders keep their zone label. Live since PR #161 (deployed 5 Dec 2026); the storefront branch matches. |
| D-131 | R4-9 | The admin no longer shows the header and footer link lists: the storefront menu and footer are fixed in code (`lib/site-nav.ts`). Stored values stay and are saved back unchanged. |
| D-132 | R5-3 | The "Reserve this piece" WhatsApp message stays in the visitor's language (Nepali on `/ne`). |
| D-133 | R5-4 | The admin no longer shows the "Product enquire CTA" label: the product page button is fixed as "Reserve this piece" (D-63). |
| D-134 | R5-10 | The listing rewrite batches also remove the "Tags:" keyword lines and retag elements by material (Earth for stone, crystal and clay), shown in each batch for approval. |
| D-135 | R5-11 | The brand strip, the tagline strip and the offers grid stay off the new homepage. |
| D-136 | R7-1 | Meta Pixel and Google Analytics keep loading after the first scroll, tap or key press (or after 8 seconds). |
| D-137 | R7-3 | Untracked pieces go to the Meta catalogue as "available for order"; check the first catalogue import in Commerce Manager. |
| D-138 | R3-1, R3-2, R3-3 | Publishing: code and docs go up with access findings kept in a private note until the fix is live; order MCP, admin, storefront. On 5 Dec 2026 the owner said "merge all": PR #161 (sign-in and checkout fix), #162 (MCP and brand voice) and #163 (admin) were merged and deployed that day. |
