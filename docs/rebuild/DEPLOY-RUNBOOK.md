# Deploy runbook: what to do on the live site after each deploy

Branch `rebuild/owner-decisions-1205` (the owner's answers of 5 Dec 2026, D-114 to D-129) on top of `rebuild/combined`. Nothing in this file has been done on the live site. Every step below is a live write made by the main session (or the owner) **after** the named deploy, in the order given. Read tools are free; write tools are the Shaman Kathmandu MCP tools `update_*`, `set_*`, `create_*`, and the admin.

Rules for every step: read the row first (`get_*`/`list_*`) and send back the **full** object (update tools replace); prices, stock, orders and payments are never touched; write each change down in `Inbox/Updates.md` as one line; check the page on the live site afterwards. A merge to `main` deploys to production and runs migrations (D-99), so deploy deliberately.

Ordering note: sections A and B are about the two PRs that carry the MCP and admin changes; section C is the storefront deploy. If all three ship together, do A and B's checks first, then C in order. Within C, do step C0 first and **step C6f (the renamed showrooms story) immediately after the deploy** (C6d is on hold until R4-1): its old address redirects in code to the new one, so it answers 404 until the CMS row is renamed.

---

## A. After the MCP PR (WP-10 and WP-13: brand voice tools, access rules)

D-101 gives AI connections exactly the rights of the approving person's admin role, and raises many reads from viewer to staff.

1. **Before deploying**, open Connections in the admin and write down every connection that was approved as **viewer** (a reporting or vault pull is the likely one) and every **editor** connection.
2. **After deploying**, these stop working until re-approved: a viewer connection loses the reads of orders, customers, CRM, sales, B2B, stock, delivery, footfall, social metrics, ad spend and member leads; an editor connection loses `list_admin_activity` (owner only). **Re-approve** the ones that should keep reading, at staff or above (Connections, or disconnect and connect again in Claude). Staff may approve from the admin only after section B.
3. **Brand voice.** Call `get_brand_voice`. If `updatedAt` is null the bundled default is serving, and it is already the new guide (details are fields, "Natural oil" is natural, no city in search descriptions). If `updatedAt` is set, a stored guide overrides the default: replace it with `update_brand_voice` and the text of `docs/rebuild/brand-voice.md` (or paste it in Admin, Brand voice). Check the text contains `"Natural oil" is natural`.
4. **Listing workflow.** Call `get_product_listing_workflow`; it must say "The description is prose only" and mention `set_nepali_fields`.
5. Read `get_homepage_config` once and confirm every referenced product, post, service and collection still exists (a dangling reference renders nothing). The old `featuredPostIds` holds `post-shaman-stories-the-origin`, which exists.

## B. After the admin PR (the admin restructure)

1. **Connections page.** Sign in as a staff user and open Connections: staff can approve a connection (D-101). Needs section A deployed with it.
2. **Showrooms.** Admin, Website, Showrooms now has an Active setting; `update_showroom` and `create_showroom` take `active`. It is used in C4. Nothing is closed until then.
3. **Arrange order (D-96).** Products, Arrange order: the shop's default order reads `Product.position`, and every position is 0 until the owner arranges it. Drag statues and home objects to the top (D-44) and save. New products go last.
4. The admin fields "Product enquire button text" (R5-4) and the header and footer link fields (R4-9) are still unanswered questions: leave them as they are.

## C. After the storefront deploy (this branch and everything under it)

### C0. Check the deploy

- The `Deploy prod` run is green; `/` and `/ne` answer 200; `/products` shows 36 tiles on page 1 and the tiles carry the grade.
- Migrations applied (all add columns or tables only): `20261204230000_brand_voice`, `20261205090000_fx_rates`, `20261205100000_product_details` and the earlier ones in `prisma/migrations`. An image rollback does not undo them.
- The box can reach `nrb.org.np` (WP-07): a product card shows `approx. USD` under the NPR price. If it only shows NPR, the rate fetch is blocked.
- `get_modules` returns `{}` today: no flag is stored, so the code defaults apply (every homepage section on, campaign and clearance off, Member Circle off, see C9).
- Redirects (R5-9, R4-7) ship switched OFF (`lib/category-merges.ts`: the live maps are empty) so no old address points at a page that does not hold the content yet. After C5 (products moved, Furniture renamed) and C6f (story renamed), switch them on in a small follow-up deploy: set `CATEGORY_MERGES = PLANNED_CATEGORY_MERGES` and `STORY_SLUG_REDIRECTS = PLANNED_STORY_SLUG_REDIRECTS`, then `curl -sI https://<site>/categories/mirrors` answers `308` with `location: /categories/wall-decor`.

### C1. Homepage picks (D-80, D-129)

Resolve each slug to its live product id with `get_product` (it accepts a slug), then `get_homepage_config`, replace only these two keys and send the whole object back with `update_homepage_config`. The other three new keys (`magazineBlocks`, `materialPanels`, `storySlugs`) stay as they are when left out.

- `wallProductIds` (12, in this order):
  1. `rudrakastha-vinayak-hand-carved-wooden-ganesha-statue`
  2. `divyamurti-ganesha-hand-carved-wooden-ganesha-statue`
  3. `relaxed-buddha`
  4. `praying-buddha`
  5. `hand-carved-grazing-wooden-rhinoceros-sculpture`
  6. `ganesh-folding-panel`
  7. `macrame-lounge-chair`
  8. `wooden-mosaic-storage-box-variasi`
  9. `padmamandala-ganesha-hand-carved-wooden-wall-panel`
  10. `cowrie-shell-wall-medallion`
  11. `natural-bamboo-pendant-lamp-35cm`
  12. `cowrie-shell-wall-mirror`
- `signatureProductIds` (exactly 8, in this order):
  1. `anantavriksha-ganapati-hand-carved-wooden-ganesha-statue`
  2. `pushpamala-ganapati-hand-carved-wooden-ganesha-statue`
  3. `namaste-buddha-2-74`
  4. `laughing-buddha-wooden-sculpture-2-292`
  5. `buddha-folding-wooden-wall-panel-painting`
  6. `tibetan-carpet-teakwood-chair`
  7. `natural-bamboo-ring-table-lamp-40cm`
  8. `macarame-seashell-chandelier`

Unknown ids fail with `availableOptions`; if a slug is not found it was renamed or unpublished, so stop and ask. Check `/` and `/ne`: the wall shows 12 tiles, Signature 8, the page 41 pieces in all (D-114). `cowrie-shell-wall-mirror` is also moved to Wall Decor in C5; that does not change the pick.

### C2. Material values (M-1 to M-8, D-127) and the "Other materials" family

Values are in `docs/rebuild/WP-08-materials.json` (351 rows: 347 with a Material and its Nepali twin, 4 without material text). The family is derived by the storefront from the text, never stored. Use `scripts/load-material-values.ts`, from a checkout of this branch:

1. Open an SSH tunnel to the production database so it appears on `localhost` (read the connection string on the box without printing it; never paste it into chat or a file), and set `DATABASE_URL` for the shell only.
2. **Dry run first** (the default): `pnpm exec tsx scripts/load-material-values.ts`. Expect `to set 347` on a database with no materials. Read the conflicts: a piece that already holds a different material is left alone.
3. `pnpm exec tsx scripts/load-material-values.ts --apply`. Add `--overwrite` only after deciding about each conflict. A script refuses `--apply` for a host that is not `localhost` or `127.0.0.1` unless `--allow-remote` is given (a tunnel counts as local, so read the database name in the dry-run output).
4. Run the dry run again: it must say `already the same 347, conflicts 0, to set 0`.
5. The script does not bump the storefront caches; they refresh within 60 seconds, or save any product. Then check `/products?material=other` (29 pieces), the Shop panel (seven families listed; Clay has 1 piece and is hidden, D-118) and `/products?material=clay` (still works).

If the script cannot be run against production, the same values go through `update_product` (material, materialNe) one product at a time; do not do 347 calls by hand without asking.

### C3. The four cover swaps (D-81)

Image-field changes only, one `set_entity_image` call each (`target`, `entityId` = the slug, `url`). Source: `scratchpad/wp08-covers.json` (`/private/tmp/claude-501/-Users-rpandox-Work/6be42a24-0b0b-5479-bcee-6d863fd603bd/scratchpad/wp08-covers.json`).

| # | target | entityId | current | new url | reason |
|---|---|---|---|---|---|
| 1 | `category.imageUrl` | `home-and-altar` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-06-27/db939062-822e-41ac-8c57-2a0407f840b5-9x407Ti7.png` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-06-08/whatsapp-image-2026-06-08-at-2-37-00-pm-SSsoWqXi.jpeg` | the current cover is a pizza on a board; the photo is of `hand-turned-barrel-style-wooden-honey-pot-with-dipper-set` |
| 2 | `category.imageUrl` | `table-decor` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-06-08/whatsapp-image-2026-06-08-at-3-20-50-pm-C7KT98I7.jpeg` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-05-26/img-8917-alKI9L0o.png` | the current cover has a mark burned into the photo; the photo is of `om-standing-wood-sculpture-rustic-gold-and-more` |
| 3 | `collection.heroImageUrl` | `shell-and-light` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-08-10/2-288-I4uPImWD.png` | `https://ims-shaman-photos.s3.ap-south-1.amazonaws.com/uploads/2026-08-12/3-261-VQBW-HBw.png` | the current cover shows a bamboo lamp, no shell; the photo is of `plain-seashell-chandelier-short` |
| 4 | `collection.heroImageUrl` | `sound` | `https://www.shamankathmandu.com/singing%20bowl%201.png` | `/singing%20bowl%202.png` (a file in `public/`) | the current cover is the same file as the Singing Bowls category cover, on a host `next/image` does not serve. The proposal's own address was `https://www.shamankathmandu.com/singing%20bowl%202.png`; the local path is used so the optimiser serves it. The photo is of `singing-bowl-650g` |

If `set_entity_image` is stopped by the session's safety check, the owner changes the four image fields in the admin (Categories, Collections). Check `/`, the collections strip and the two category pages afterwards.

### C4. Showrooms: the Thamel address (D-123) and Jhamsikhel closed (D-103)

`list_showrooms` today: `thamel` (name Thamel, address "Mandala Street, Thamel, Kathmandu 44600", position 0), `gongabu` (position 1), `jhamsikhel` (position 1, address "Ruby's Collection, Jhamsikhel, Lalitpur 44700", has a map embed), `gatthaghar` (name "Gatthaghar, Bhaktapur", position 2). All are `active: true`; all have the WhatsApp number `9779820151135`.

`update_showroom` takes the full payload and `currentKey`. For each, call `list_showrooms`, copy the row, change only what is listed, send it back:

1. `thamel`: `address` = `Sherbhawan, Thamel, Kathmandu 44600`; `addressNe` = `शेरभवन, ठमेल, काठमाडौं ४४६००` (the Nepali spelling is a transliteration: **a Nepali reader checks शेरभवन first**); `nameNe` = `ठमेल`.
2. `gongabu`: `nameNe` = `गोंगबु`; `addressNe` = `घलेपुल, गोंगबु, काठमाडौं ४४६००`.
3. `gatthaghar`: `nameNe` = `गठ्ठाघर, भक्तपुर`; `addressNe` = `ब्लिङ ब्लिङ होम्स, गठ्ठाघर, भक्तपुर ४४८००`.
4. `jhamsikhel`: `active` = `false` (kept in the CMS, never deleted, history kept); fill `nameNe` = `झम्सिखेल` and `addressNe` = `रुबीज कलेक्सन, झम्सिखेल, ललितपुर ४४७००` so the row is not left empty.

Check `/contact`, `/ne/contact` and the homepage showrooms section: three showrooms, no Jhamsikhel, no count printed. **Checkout (R4-1, D-130):** Jhamsikhel is no longer offered as a delivery zone (live since PR #161). Earlier note: (`app/checkout/page.tsx`); the owner has not answered R4-1, so it stays until answered. The delivery FAQ text (C6, R4-5) says "Thamel or Gongabu": use it only once the zone is removed.

### C5. Categories (R5-9, D-119)

The old addresses redirect only after the follow-up deploy that switches the maps on (see C0). First the data:

1. Move the 6 published products to their new categories (admin product editor, Category field, or `update_product` after `get_product`, whole object back):
   - `cowrie-shell-wall-mirror` (Mirrors) to **Wall Decor** (`wall-decor`, id `cmpmcvvev002tn3012t8orygp`)
   - `driftwood-brass-bee-hanging-sculpture` (Hanging Decoration) to **Wall Decor**
   - `mother-of-pearl-trays` (Seashell Items) to **Home & altar** (`home-and-altar`, id `cat-home-and-altar`)
   - `rattan-macrame-storage-basket-large`, `woven-basket-macrame-fringe`, `woven-basket-rope-spike-trim-medium` (Boxes & Storage) to **Furniture** (`furniture`, id `cmpt7qelg009vn301187vig5j`)
2. Rename Furniture: `update_category` for `furniture` with `name` = `Furniture and Storage`, `nameNe` = `फर्निचर र भण्डारण` (new Nepali wording: Nepali reader to check). Keep the slug `furniture`: the redirect points there.
3. Wellness (1 piece) stays. Do not delete the four emptied categories (there is no delete tool, and the old addresses redirect); a category with no published piece drops out of the Shop panel by itself.
4. Do this soon after the deploy: until the products move, the Shop panel still lists the four small categories and their links open the bigger category without the piece. Check `/categories/wall-decor` (19 pieces), `/categories/home-and-altar` (24), `/categories/furniture` (10) and that the Shop panel no longer lists the four.

### C6. The approved round 4 texts (D-124)

Texts below are the "Proposed" texts of the decision page (`scratchpad/decisions/shaman-decisions.html`, R4-2 to R4-7), completed where the page said "rest unchanged" from the live text (read 5 Dec 2026), with the Thamel address as Sherbhawan (D-123). Use `get_faq` / `update_faq` for FAQ rows (one row per question, EN + Nepali; send the whole row back), `get_page` / `update_page` for the About page, `get_blog_post` / `update_blog_post` for the story.

**C6a. FAQ "Where are your showrooms?"** (`faq-showroom-locations`, topic showrooms; R4-2).

English answer:

```
We have three showrooms:

- **Thamel** — Sherbhawan, Thamel, Kathmandu
- **Gongabu** — Ghalepul, Gongabu, Kathmandu
- **Gatthaghar** — Bling Bling Homes, Gatthaghar, Bhaktapur

WhatsApp us before you head over so we can check that the piece you want is in that showroom. Addresses and maps are on our [contact page](/contact).
```

Nepali answer (`answerNe`):

```
हाम्रा तीन शोरुम छन्:

- **ठमेल** — शेरभवन, ठमेल, काठमाडौं
- **गोंगबु** — घलेपुल, गोंगबु, काठमाडौं
- **गठ्ठाघर** — ब्लिङ ब्लिङ होम्स, गठ्ठाघर, भक्तपुर

तपाईंले खोजेको सामान त्यो शोरुममा छ कि छैन भनेर जाँच्न जानुअघि WhatsApp गर्नुहोस्। ठेगाना र नक्सा [सम्पर्क पृष्ठ](/contact) मा छन्।
```

**C6b. FAQ "Where can I buy singing bowls and handicrafts in Thamel?"** (id `cmvp85q4d004npj017gzvelp9`; R4-3). Live text says "on Mandala Street": changed to Sherbhawan (D-123), "four" to "three".

English: `Our Thamel showroom is in Sherbhawan, Thamel, Kathmandu. Stock is spread across our three showrooms, so message us on WhatsApp at +977 982-015-1135 with the product name or link before you visit, and we will check that the piece you want is in Thamel. You can also order online for delivery in the Kathmandu Valley. Find directions on our [contact page](/contact).`

Nepali: `हाम्रो ठमेल शोरुम शेरभवन, ठमेल, काठमाडौंमा छ। सामान हाम्रा तीन शोरुममा बाँडिएको हुन्छ, त्यसैले आउनुअघि सामानको नाम वा लिंक +977 982-015-1135 मा WhatsApp गर्नुहोस्; तपाईंले खोजेको सामान ठमेलमा छ कि छैन हामी हेरिदिन्छौं। काठमाडौं उपत्यकाभित्र डेलिभरीका लागि अनलाइन अर्डर पनि गर्न सक्नुहुन्छ। बाटो हाम्रो [सम्पर्क पृष्ठ](/contact) मा हेर्नुहोस्।`

**C6c. FAQ "Do you have a showroom in Lalitpur or Bhaktapur?"** (id `cmvp85rfv004qpj01nhoy40v2`; R4-4), exact proposed text:

English: `Our Bhaktapur showroom is at Bling Bling Homes, Gatthaghar. We have no showroom in Lalitpur at the moment. We also have showrooms in Thamel and Gongabu in Kathmandu, and we deliver inside the Kathmandu Valley. Stock is spread across our three showrooms, so message us on WhatsApp before you go to check the piece you want is there. Addresses are on our [contact page](/contact).`

Nepali: `भक्तपुरमा हाम्रो शोरुम गठ्ठाघरको ब्लिङ ब्लिङ होम्समा छ। अहिले ललितपुरमा हाम्रो शोरुम छैन। काठमाडौंको ठमेल र गोंगबुमा पनि हाम्रा शोरुम छन्, र हामी काठमाडौं उपत्यकाभित्र डेलिभरी गर्छौं। सामान हाम्रा तीन शोरुममा बाँडिएको हुन्छ, त्यसैले जानुअघि तपाईंले खोजेको सामान त्यहाँ छ कि छैन WhatsApp गरेर सोध्नुहोस्। ठेगाना हाम्रो सम्पर्क पृष्ठमा छन्।`

(The Nepali has no link where the live one has `[सम्पर्क पृष्ठ](/contact)`; use the live link form: `ठेगाना हाम्रो [सम्पर्क पृष्ठ](/contact) मा छन्।`)

**C6d. FAQ "Do you deliver inside Kathmandu Valley?"** (checkout no longer offers Jhamsikhel since PR #161, D-130) (`faq-delivery-kathmandu-valley`; R4-5, which follows R4-1).

English: `Yes. At checkout, choose the delivery zone closest to you — Thamel or Gongabu — and we deliver from that showroom.`
Nepali: `गर्छौं। चेकआउटमा आफूनजिकको डेलिभरी क्षेत्र — ठमेल वा गोंगबु — छान्नुहोस्, हामी सोही शोरुमबाट डेलिभरी गर्छौं।`

Until R4-1 is answered and the zone is removed, leave the live text: it names Jhamsikhel and checkout still offers it.

**C6e. About page** (`about`; R4-6).

Body (English):

```
Shaman Kathmandu is a small showroom group in the Kathmandu Valley. We curate objects and services around six elements — Metal, Earth, Wood, Plant, Water, Air.

We source where we can; we make where we can't. We try to keep the chain short and the prices honest.

Three locations: Thamel and Gongabu in Kathmandu, and Gatthaghar in Bhaktapur. WhatsApp the showroom that's closest — most enquiries are answered the same day.
```

`seoDescription`: `Curated in Kathmandu. From the world. For the world. Three showrooms across the valley.`
Nepali body and search description: the Nepali is already written for three showrooms in `WP-09-batch-1.json` (`about`, `bodyMarkdownNe` and `seoDescriptionNe`); apply them in C7.

**C6f. The showrooms story** (slug `visit-our-four-showrooms-in-the-kathmandu-valley`; R4-7, chosen: new text, new address, redirect). **Pair it with the redirect switch-on deploy (C0).** `update_blog_post` (whole post back):

- `slug`: `visit-our-showrooms-in-the-kathmandu-valley`. The old address redirects only once the follow-up deploy switches on `STORY_SLUG_REDIRECTS` (C0): do the rename and that deploy together, or keep the old slug until then.
- `title`: `Visit Us: Our Showrooms in the Kathmandu Valley`
- `excerpt`: `Thamel, Gongabu and Gatthaghar, Bhaktapur: where our showrooms are, what to expect, and how to plan your visit.`
- `seoTitle`: `Shaman Kathmandu Showrooms: Thamel, Gongabu, Bhaktapur` (54 characters)
- `seoDescription`: `Addresses of Shaman Kathmandu's three showrooms in Thamel, Gongabu and Gatthaghar (Bhaktapur), and how to plan a visit.` (119)
- `tags`: `Showrooms`, `Thamel`, `Gongabu`, `Bhaktapur`
- `bodyMarkdown` (the Jhamsikhel section and its link to the Jhamsikhel story are removed; "four" is "three"; the Thamel address is Sherbhawan; the rest is the live text):

```
Some things have to be seen, held or heard before you choose them. A singing bowl's tone. The grain of a carved statue. The weight of a chair. That is why we keep three showrooms across the Kathmandu Valley.

## Thamel

**Sherbhawan, Thamel, Kathmandu 44600**

In the heart of Kathmandu's travellers' quarter. A good place to hear singing bowls in person and find pieces to take home from Nepal.

## Gongabu

**Ghalepul, Gongabu, Kathmandu 44600**

Easy to reach from the north of the city and the Ring Road.

## Gatthaghar, Bhaktapur

**Bling Bling Homes, Gatthaghar, Bhaktapur 44800**

For homes on the Bhaktapur side of the Valley.

## Plan your visit

- **Message us first.** Stock is spread across our three showrooms and changes often. Send us the product link or a photo on WhatsApp at +977 982-015-1135 and we will tell you which showroom has it.
- **Check opening hours** on WhatsApp before you travel, especially on public holidays and festival days.

All addresses, with maps where available, are also on our [contact page](/contact).

## Can't visit?

Browse the [full collection online](/products) and order on the website, or tap **Enquire on WhatsApp** on any product. We deliver inside the Kathmandu Valley and send orders by courier anywhere in Nepal. See our [FAQ](/pages/faq) for delivery details.
```

Then: the Nepali title, excerpt and body for this post do not exist yet (`titleNe` null): `list_missing_nepali` shows it; a Nepali draft goes through the Nepali reader (D-111). Check `/stories/visit-our-four-showrooms-in-the-kathmandu-valley` answers 308 to the new address, and `/stories` lists the post once.

**C6g. Other live text that still names the old Thamel address or four showrooms** (found reading the live posts, pages and FAQ on 5 Dec 2026; the owner's texts do not cover them, so each needs a one-line owner OK, or do them as the plain "Sherbhawan" and "three" replacements):

- Story `how-to-choose-a-tibetan-singing-bowl`: "at our showroom on Mandala Street, Thamel" and "Visit our showroom on Mandala Street, Thamel" (two places) become "in Sherbhawan, Thamel".
- Story `the-six-elements-of-nature` and the old showrooms post link to `/stories/unique-home-decor-in-jhamsikhel`: nothing to do while that slug stays (see C8).
- CMS page `faq-legacy` ("FAQ", slug `faq-legacy`, reachable at `/pages/faq-legacy`): it still says "four showrooms", Mandala Street, Jhamsikhel and the delivery zones in English and Nepali. Apply the same edits as C6a, or ask the owner to retire it; the live FAQ is the FAQ module.
- Footer tagline (`homeCopy.footerTagline`, Admin, Brand and SEO, home copy): STATUS records "Four showrooms across the valley". Change to "Three showrooms across the valley" (the wording the owner approved for the About search description). Derived, not separately approved.

### C7. Nepali batch 1 (N-1 to N-6) and the service renames (D-109)

All approved (D-126). The rows are in `docs/rebuild/WP-09-batch-1.json` (68 rows: `entityType`, `slug`, `field`, `nepaliProposed`, `action` fill/change/keep). Write only `fill` and `change` rows with `set_nepali_fields` (`entityType`, `id` = slug or key, `fields` = `{ <field>: <nepaliProposed> }`; one call per entity, several fields at once). `Category` rows address by **id**, not slug (take the ids from `list_categories`); `Collection` rows by id (from `list_collections`); `Showroom` by key; `Service` and `Page` by slug.

- By entity, rows in the file and rows to write (fill + change): Category 21 rows, 10 to write (nameNe); Collection 18 rows, 12 to write (2 change, 10 fill; titleNe, subtitleNe); Page 12 rows, 12 to write (about, exchange, privacy, terms); Service 9 rows, 6 to write (all change, the D-109 renames); Showroom 8 rows, 8 to write (C4 covers them). Total 68 rows, 48 to write; the other 20 are `keep`.
- The Thamel `addressNe` in the file already reads शेरभवन (D-123).
- The `about` Nepali body and search description are already the three-showroom text; do not use the English `english` column of the file as the live text (it is the old four-showroom text; use C6e).
- The 211 new UI strings (N-6) are already in the code (`ne.json`).

**The service renames (D-109)** are a separate write because the CMS refuses a full save of the two sound-healing services while their related product `singing-bowl` is set and no longer exists:

1. `get_service` for `sound-healing-session-private` and `sound-healing-stupa`; read `relatedProductSlugs`.
2. **Owner decision needed first**: which singing bowl to link in place of `singing-bowl` (candidates that exist: `singing-bowl-350-grams`, `singing-bowl-650g`), or none. Replace or remove the dead slug in both.
3. Rename: `sound-healing-session-private` `name` = `Private Sound Healing`; `sound-healing-stupa` `name` = `Stupa Sound Healing`; `tibetan-bowl-therapy` keeps its name. Order by price (D-109): `position` 0 for Tibetan Bowl Therapy (NPR 2,500), 1 for Private Sound Healing (3,500), 2 for Stupa Sound Healing (5,000); the homepage already sorts by price.
4. Nepali names, from N-3: `tibetan-bowl-therapy` `nameNe` `तिब्बती गायनकटोरा थेरापी`; `sound-healing-session-private` `nameNe` `निजी साउन्ड हिलिङ`; `sound-healing-stupa` `nameNe` `स्तूप साउन्ड हिलिङ`; summaries as in the batch file.
5. Check `/energy`, the homepage Sessions band and `/ne/energy`. The story `sound-healing-in-kathmandu-guide` still uses the old names in its headings (live text; part of a later text batch).

### C8. The "Unique Home Decor in Jhamsikhel" rewrite (R4-8, D-125)

**Do not apply until the owner approves `docs/rebuild/R4-8-story-draft.md`.** Then `update_blog_post` with the approved title, excerpt, body, tags and SEO fields; the Nepali through `set_nepali_fields` after the Nepali reader. Keep the slug `unique-home-decor-in-jhamsikhel` unless the owner wants the new one: two live stories link to it, and a renamed slug needs a code redirect added (`lib/category-merges.ts`, like the showrooms story) and those two links updated. Until approved, the live post keeps naming Jhamsikhel and a showroom that is closed; that is the owner's call and already known.

### C9. Member Circle (R5-1, D-128)

It stays behind its module flag `homeMemberCircle` (the old homepage form; the new homepage shows it at the very end, after Stories). **The owner said member sign-ups are important: switching it on starts collecting them**, they appear in Admin, Customers, Member sign-ups (`list_member_leads`), and each one is a real person's phone or email to be answered. So switch it on only when someone is ready to follow up. How: Admin, Website modules, Member Circle (or `update_modules` with the whole object from `get_modules`, which is `{}` today, adding `homeMemberCircle: true`). Check the form at the end of `/` and `/ne`, send a test sign-up, and mark it rejected with `update_member_lead_status`.

### C10. Last checks (after C1 to C9)

- `/`, `/ne`: 41 pieces, wall and Signature as C1, no Jhamsikhel in Showrooms, three showrooms everywhere (`/contact`, About, FAQ, the story, footer).
- `/products?material=other` 29 pieces; the Shop panel lists seven families; `/categories/mirrors` and `/ne/categories/boxes-and-storage` redirect.
- A product page's search description ends with the material, not "Kathmandu." (`view-source`, `<meta name="description">`).
- An unpaid order's page says "Payment pending" (after the first real order; there were 0 online orders on 4 Dec 2026).
- Product tiles are graded (`filter: saturate(0.94) contrast(1.05)`), the product page gallery is not.
- Lighthouse on production for `/`, a listing and a product page (WP-12 measured 83 / 85 / 83 on a laptop; the box and photos decide).
- One line per step in `Inbox/Updates.md`.

## Still open (owner questions without an answer in this batch)

All round 4 to 7 questions are answered (D-114 to D-138).
