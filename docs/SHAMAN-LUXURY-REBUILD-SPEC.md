# Shaman Kathmandu — Luxury Rebuild Spec

Handoff for Claude Code. Version 1, 4 Dec 2026. Owner: Pandox.
Site: https://www.shamankathmandu.com · CMS reached through the "Shaman Kathmandu Website" MCP server.

Everything in this file is either a **decision** the owner made (IDs `D-..`), a **fact** observed on the live site or CMS on 4 Dec 2026 (IDs `F-..`), a **work package** to build (IDs `WP-..`), or an **open question** (IDs `Q-..`). Nothing else is binding. Where this file is silent, ask before inventing.

---

## 0. Kickoff prompt

Save this file in the repo as `docs/SHAMAN-LUXURY-REBUILD-SPEC.md`, then paste this into Claude Code:

```text
Read docs/SHAMAN-LUXURY-REBUILD-SPEC.md in full before doing anything.

You are rebuilding the customer-facing front end of shamankathmandu.com on the
existing backend, CMS and MCP server. The spec is the source of truth: decisions
are marked D-, facts F-, work packages WP-, open questions Q-.

Do this in order:
1. WP-00 discovery. Map the repo against the spec and write docs/rebuild/00-discovery.md.
   Stop and show me that file before changing any code.
2. After I approve, work through WP-01 to WP-12 in order, one branch and one PR per
   work package, named rebuild/wp-XX-short-name.
3. For every work package: write the plan to docs/rebuild/WP-XX.md first, build it,
   check it against that package's acceptance criteria, and update
   docs/rebuild/STATUS.md (one row per WP: status, PR, what is left, questions).
4. Never guess at an open question (section 14). List it in STATUS.md and carry on
   with the parts that do not depend on it.

Rules: follow section 13 (guardrails) at all times. Do not touch prices, stock,
orders or customer data. Do not delete anything. Do not deploy to production;
give me a preview URL or local run instructions for each PR.
```

---

## 1. What this project is

Turn shamankathmandu.com from a mid-market handicraft shop into a premium "modern design store" that shows its products first. Same catalogue, same backend, new front end, new content rules.

**Brand facts (F-01)**
- Artisan lifestyle and home décor retailer in the Kathmandu Valley, plus sound healing sessions.
- Four showrooms: Thamel (Mandala Street), Gongabu (Ghalepul), Jhamsikhel (Ruby's Collection, Lalitpur), Gatthaghar (Bling Bling Homes, Bhaktapur).
- Tagline: "Curated in Kathmandu. From the world. For the world."
- Currency NPR. Payment today: cash on delivery, and Fonepay QR where shown at checkout.
- WhatsApp line: +977 982-015-1135 (`https://wa.me/9779820151135`).
- Languages: English and Nepali (`/ne`).
- Three services: Tibetan Bowl Therapy (NPR 2,500), Private Sound Healing (NPR 3,500), Stupa Sound Healing (NPR 5,000).

---

## 2. Audit of the live site (4 Dec 2026)

| ID | Finding |
| --- | --- |
| F-02 | 349 published products, 12 drafts, 1 archived. 21 categories. 9 collections (8 created today). 0 bundles. |
| F-03 | Prices NPR 350 to 75,000, median NPR 2,250. Bands: under 1,000: 55 · 1,000–3,000: 106 · 3,000–10,000: 60 · 10,000–30,000: 47 · 30,000+: 21 · price on enquiry: 61. |
| F-04 | Only 37 products have online stock and show Add to cart. The rest show "Enquire on WhatsApp". |
| F-05 | 177 of the products are jewellery (rings 63, bracelets 55, necklaces 40, earrings 19). |
| F-06 | Element tags on products: earth 155, wood 111, water 91, metal 89, air 33, plant 11. |
| F-07 | Live theme: cream ground `#faf9f3`, text `rgb(36,48,43)`, gold `#C4A35A`, green CTAs, Cormorant Garamond + DM Sans. Site config says `themeTokens.mode: "dark"` but the site renders light. |
| F-08 | Homepage is about 13 screens long (10,227 px at 1024 wide). Sections fade in on scroll from `opacity: 0`, which leaves blank or washed-out screens while scrolling. Hero tile images also appear late. |
| F-09 | Product photos come in three unrelated styles: dark styled scenes (statues), orange backdrops (rings), plain backgrounds (others). |
| F-10 | Product cards show element chips, a wishlist button, name, price and an "Enquire on WhatsApp" link. Product pages show the SKU code (e.g. `2.351`) as a chip, one square photo, the description in a tab, and a review form with zero reviews. |
| F-11 | Main nav holds Home, Natural Products, Energy Sessions, Shaman Stories, search, wishlist, cart, Login, Create Account, language switch. Footer links to Bundles, which is empty. |
| F-12 | 134 products carry `isNewRelease: true`, so the flag no longer means new. 4 products carry `isFeatured: true`. |
| F-13 | Product names follow several patterns: 56 start with "Handmade" or "Hand-", 22 include sizes, 9 use quoted Sanskrit names. Known slips: "Flourite" (Fluorite), "Macarame" (Macramé), "Southwater  Pearl Necklace" (double space), category "Wooden Sculptors" (Sculptures), "Luxury Gold & Crimson Coconut ..." (banned word). |
| F-14 | The MCP tool `get_product_listing_workflow` tells agents to "focus on healing properties", to avoid luxury copywriting, and to choose an element from Earth / Water / Fire / Air / Ether. The site's element slugs are metal, earth, wood, plant, water, air. Fire and Ether cannot be saved. |
| F-15 | Exchange policy: all purchases final, exchange only for delivery damage reported within 72 hours. |
| F-16 | Contact email is `shamankathmandu@gmail.com`. |
| F-17 | Shaman Stories has two episodes, both dated 13 May 2026. |

---

## 3. Decisions

### 3.1 Direction and scope

| ID | Topic | Decision |
| --- | --- | --- |
| D-01 | Luxury direction | Modern design store: bright, crisp, editorial grid |
| D-02 | Catalogue | All products stay in one shop with a premium design |
| D-03 | Buyers | Kathmandu homeowners, international and diaspora buyers, hotels/spas/interior designers, showroom visitors, gift buyers |
| D-04 | Feel | "The experience feels like nature": calm, unhurried, natural materials, generous space |
| D-05 | Build scope | New front end on the current backend. Keep CMS, products, orders, MCP |
| D-06 | Devices | Phone and desktop get equal care |
| D-07 | Logo | Keep the round gold seal as is |

### 3.2 Colour

| ID | Topic | Decision |
| --- | --- | --- |
| D-10 | Ground | "Gallery plaster": cool neutral ground, ink text, deep pine accent |
| D-11 | Light/dark | Light pages, with dark slate bands for signature pieces and sessions |
| D-12 | Gold | The seal only. No gold buttons, links, rules or prices |

Tokens (use these names; the same set drives both bands):

```css
:root {
  /* light pages */
  --ground:   #ECEBE6;  /* page background */
  --surface:  #F8F7F3;  /* tiles, cards, inputs */
  --ink:      #161714;  /* text, primary buttons on light */
  --mute:     #65665F;  /* secondary text */
  --line:     #D0CFC7;  /* hairlines, borders */
  --accent:   #2F4A3E;  /* deep pine: links, focus, primary CTA */
  /* dark bands */
  --band:        #20262B;  /* band background */
  --band-tile:   #2C343A;  /* tiles inside a band */
  --band-ink:    #E9E6DF;  /* text on band */
  --band-mute:   #A3A7A6;
  /* reserved */
  --seal-gold: #C4A35A;    /* logo asset only (D-12) */
}
```

Why this ground (keep in mind when judging any change): the catalogue is warm (amber saur wood, brass, shell, rope). A cool neutral pushes those pieces forward, and it sits calmly beside the three existing photo styles.

### 3.3 Type

| ID | Topic | Decision |
| --- | --- | --- |
| D-20 | Latin | Marcellus for display, Mulish for text and UI |
| D-21 | Devanagari | Mukta |

Notes for implementation:
- Marcellus ships in one weight (400) with no italic. Do not fake bold or italic. Build hierarchy from size, case and spacing.
- Marcellus has no Devanagari. On `/ne`, headings use Mukta 500/600 and text uses Mukta 400. Check line-height separately for Devanagari; it needs more.
- Self-host the fonts, subset, `font-display: swap`, preload the two used above the fold.
- Suggested scale (tune in WP-01): display 56/64, h1 40/48, h2 30/38, h3 22/30, body 16/26, small 13/20, label 11/16 uppercase with 0.16em tracking. Prices use tabular numerals.

### 3.4 Motion

| ID | Decision |
| --- | --- |
| D-30 | Slow and subtle. Card hover is a slow zoom of the image (about 1.03 over 600 ms). Soft page transitions are allowed. |
| D-31 | Nothing waits at `opacity: 0` for a scroll observer (fixes F-08). Content is visible on load. Respect `prefers-reduced-motion`. |

### 3.5 Homepage

| ID | Topic | Decision |
| --- | --- | --- |
| D-40 | Hero | Product wall: 8 to 12 pieces edge to edge, no headline |
| D-41 | Structure | "The Magazine": alternating large photograph and short text, each followed by the pieces it shows |
| D-42 | Volume | About 24 pieces on the page |
| D-43 | Rails | Signature pieces · New arrivals (last 30 days) · Gifts under NPR 3,000 · By material |
| D-44 | Lead | Statues and home objects lead. Jewellery appears lower |
| D-45 | Signature pieces | The owner chooses the list (see Q-01) |
| D-46 | Craft section | Material stories (saur wood, hand-hammered brass, cowrie, bamboo). No maker names |
| D-47 | Six elements | A story told once and a filter in the shop. Not the main navigation |
| D-48 | Sessions | Sound healing is equal to the shop: it gets its own dark band on the homepage and a top-level nav item |

Section order to build (WP-04):

1. Product wall hero (D-40). Each tile links to its product. Name and price appear beneath or on hover/tap; no slogan.
2. Signature pieces, 8 pieces, on a dark band (D-11).
3. Magazine block A: large photograph + two or three sentences + 4 pieces. Subject: statues and wood (Ganesha in Wood, Buddha in Wood).
4. Collections strip: covers for the collections in section 10.2.
5. Magazine block B: home objects (The Furniture Room, Walls and Mirrors, Shell and Light) + 4 pieces.
6. Material stories (D-46): four short panels, each linking to a material filter.
7. New arrivals rail (last 30 days by creation date; if fewer than 8, show the 8 newest).
8. Sessions band, dark: the three services with duration and price, one line of text, link to `/energy`.
9. Magazine block C: jewellery (Gem Rings) + 4 pieces.
10. Gifts under NPR 3,000 rail (collection `gifts-under-npr-3000`).
11. Showrooms: four, with address and a WhatsApp link each.
12. Stories: latest two, small.

Removed from the homepage: the values text ("Priced honest" etc.), the FAQ block, the six large element cards, the stats row. They stay available on About and FAQ.

The homepage must be editable from the CMS: wall pieces, signature list, magazine blocks (image, text, collection or product ids), material panels. The current `heroTiles` field allows 4 tiles; extend the homepage config for a wall of up to 12 and for the magazine blocks (WP-04).

### 3.6 Product cards and listings

| ID | Topic | Decision |
| --- | --- | --- |
| D-50 | Card | Large image with name and price beneath. No element chips, no wishlist button, no WhatsApp link on the card |
| D-51 | Tile shape | Portrait 4:5 |
| D-52 | Hover | Slow zoom |
| D-53 | Photography | Neutral studio is the house standard for future shoots |
| D-54 | Existing photos | No reshoot. Keep backgrounds; unify crop and colour |

Implementing D-54: every tile is 4:5 with `object-fit: cover`, centred on the object, on a `--surface` tile. Apply one shared, mild grade so the three photo styles sit closer together (test a small saturation and contrast normalisation; show before/after on 20 mixed products and get approval before applying site-wide). Do not cut out backgrounds.

Listing pages: filters for category, material, element (D-47), price band and "ready to ship". Default sort leads with statues and home objects, highest quality first, not newest (D-44). Wishlist stays available from the product page and account.

### 3.7 Product page

| ID | Topic | Decision |
| --- | --- | --- |
| D-60 | Layout | Tall gallery on the left that scrolls; name, price and actions sticky on the right. On phones: gallery, then details, with a sticky action bar |
| D-61 | Price | NPR and USD shown together |
| D-62 | USD rate | Automatic daily rate |
| D-63 | Buying | Concierge. Button label: "Reserve this piece" |
| D-64 | Cart | Add to cart where online stock exists; concierge everywhere else |
| D-65 | Services offered | Private showroom appointments · white-glove delivery and placement inside the valley |
| D-66 | Exchange policy | Unchanged: all purchases final, damage-only exchange (F-15) |

Details:
- The description is on the page, not in a tab. The details block (Material, Dimensions, Element, Care, Finish) is a structured list beside or below it.
- SKU codes and internal tags are never shown to customers (fixes F-10).
- Hide the review block until a product has at least one approved review; keep a quiet "Write a review" link.
- "Reserve this piece" opens WhatsApp with a prefilled message: product name, SKU, product URL, and the visitor's chosen showroom if any. Beside it, two secondary links: "Book a private viewing" and "Delivery and placement in the valley". No personal names for the concierge (see D-46 and section 9).
- USD: fetch one NPR→USD rate per day on the server, cache it, round USD to whole dollars, label it as approximate ("NPR 60,000 · approx. USD 4xx"). Checkout and orders stay in NPR. Rate source is Q-03.

### 3.8 Language and voice

| ID | Topic | Decision |
| --- | --- | --- |
| D-70 | Nepali | Full parity: every page and field in both languages |
| D-71 | Voice | Plain and honest |
| D-72 | Energy language | Soft energy language, one sentence at most |
| D-73 | Length | Tiered by price |
| D-74 | Names | Object, Material |
| D-75 | Details fields | Material, Dimensions, Element, Care, Finish |
| D-76 | Sanskrit names | Common spelling, diacritics once in the description |
| D-77 | Banned words | luxury, premium, exquisite, stunning, vibes, good energy |
| D-78 | Makers | No personal names can be supplied. Never invent makers, lineage, age or hours |
| D-79 | Guide location | Editable in admin, served by a `get_brand_voice` MCP tool |

The full guide is section 9.

---

## 4. Navigation (proposal, not yet a decision)

The owner has not chosen nav labels (Q-04). Build this default behind a single config so it is easy to change:

- Left: seal (home).
- Centre: **Shop** (opens a panel: collections first, then categories, then "By material") · **Sessions** · **Stories** · **Showrooms**.
- Right: search, account (one icon; Login and Create Account live inside it), wishlist, cart, language switch (EN / नेपाली).
- Footer: Shop, Sessions, Stories, About, FAQ, Contact, Exchange Policy, Privacy, Terms, social links, four showroom addresses. Hide the Bundles link while there are no published bundles.

---

## 5. Work packages

One branch and PR each. Write `docs/rebuild/WP-XX.md` before building.

### WP-00 Discovery (no code changes)
Map the repo: framework, routing, styling system, where theme tokens live, how the storefront reads the CMS, how `/ne` works, where the MCP server code lives, how homepage config and site config are consumed, image pipeline, deploy process. Note the existing "Stone Temple Trinity v3.0" design system if it is in the repo and say what can be reused.
**Done when:** `docs/rebuild/00-discovery.md` exists with a route map, a component inventory, a list of every place a colour or font is hard-coded, risks, and a proposed order of work. Owner has approved it.

### WP-01 Tokens and type
Implement section 3.2 tokens and section 3.3 type as the single theme source. Remove gold from UI (D-12). Fix the `themeTokens.mode` mismatch (F-07).
**Done when:** no hard-coded colours or font names remain outside the token file; light page and dark band both pass WCAG AA contrast for text; `/ne` renders in Mukta; fonts are self-hosted.

### WP-02 Global chrome
Header, Shop panel, footer, language switch, WhatsApp entry point (keep it, restyle it quietly), section 4.
**Done when:** nav works by keyboard and on a 375 px phone; Login/Create Account are behind one icon; Bundles link hides when empty.

### WP-03 Product card and listing pages
Section 3.6. One card component used everywhere.
**Done when:** every tile is 4:5; card shows only image, name, price (NPR + USD); filters and sort work on `/products`, category and collection pages; the grade approval step for D-54 is recorded.

### WP-04 Homepage
Section 3.5, including the CMS fields that make it editable and the matching MCP schema changes for `get_homepage_config` / `update_homepage_config`.
**Done when:** section order matches 3.5; about 24 pieces show; no section starts hidden (D-31); page length is roughly half of F-08; every block is editable from admin and through MCP.

### WP-05 Product page
Section 3.7 layout and details block. Needs structured `finish` if it does not exist as a field (dimensions and elements already exist on the product).
**Done when:** layout matches D-60 on desktop and phone; description is not in a tab; no SKU or tag chips are visible; review block hides when empty.

### WP-06 Concierge and cart logic
D-63, D-64, D-65.
**Done when:** products with `onlineStock > 0` show Add to cart and "Reserve this piece"; all others show "Reserve this piece" only; the WhatsApp message is prefilled as specified; private viewing and valley delivery have their own short pages or panels.

### WP-07 USD pricing
D-61, D-62.
**Done when:** every price on cards, product pages, cart and collections shows NPR and approximate USD; the rate updates daily and survives the source being down (keeps the last good rate and its date); checkout totals stay NPR.

### WP-08 Collections and material browsing
Collection pages for section 10.2 with cover, title, subtitle. "By material" pages or filters for wood, brass, shell, stone, bamboo (needs a material field or a tag convention; propose one in the WP plan).
**Done when:** all nine collections render with covers; material browsing returns sensible sets; elements work as a filter with a single explainer page (D-47).

### WP-09 Nepali parity
D-70. Use `list_missing_nepali` to measure coverage.
**Done when:** every new UI string has a Nepali twin; coverage report shows no missing Nepali for published products, categories, collections, pages, services; collection subtitles have Nepali (currently missing on the eight new collections).

### WP-10 Brand voice in the CMS and MCP
Section 9 and section 11.
**Done when:** the guide is stored and editable in admin; `get_brand_voice` returns it; the listing workflow text is replaced as in 11.3; a test listing written through the workflow passes the checklist in 9.12.

### WP-11 Catalogue clean-up and relisting
Rename products to "Object, Material" (D-74) and rewrite descriptions to the guide. Fix F-13 slips. Remove SKU codes and "Shaman Kathmandu" from tags. Reset `isNewRelease` (F-12).
**Done when:** changes are proposed per collection as a table (old name → new name, old → new description) and applied only after the owner approves each batch; slugs are kept, or a redirect is created for every changed slug; no banned word remains in any published listing.

### WP-12 Quality pass
Performance, accessibility, SEO, redirects.
**Done when:** Lighthouse mobile performance ≥ 85 and accessibility ≥ 95 on home, a listing and a product page; images are responsive with width/height set and lazy loading below the fold; structured data (Product, Organization, LocalBusiness for showrooms) is valid; no broken internal links; titles and descriptions follow 9.11.

---

## 6. Page inventory

| Route | Purpose | Notes |
| --- | --- | --- |
| `/` | Homepage | Section 3.5 |
| `/products` | All products | Section 3.6 |
| `/categories/[slug]` | Category | 21 categories, all have covers now |
| `/collections/[slug]` | Collection | 9, section 10.2 |
| `/products/[slug]` | Product | Section 3.7 |
| `/energy` and service pages | Sessions | Equal weight to shop (D-48). Dark band treatment |
| `/stories` and posts | Shaman Stories | Editorial layout |
| `/bundles` | Bundles | Empty today. Keep the route, hide links |
| `/pages/about`, `/pages/faq`, `/pages/exchange`, `/pages/privacy`, `/pages/terms` | Content pages | Receives the values text and FAQ removed from home |
| `/contact` | Showrooms and contact | Four showrooms, WhatsApp per showroom |
| `/search`, `/cart`, checkout, `/account/*` | Commerce | Restyle only. Do not change checkout logic |
| `/ne/*` | Nepali | Parity (D-70) |
| `/wholesale` | Trade | Restyle only. Never show wholesale prices publicly |

---

## 7. Components to build

Header · Shop panel · Footer · ProductCard (4:5) · ProductGrid · Rail (horizontal, native scroll-snap, arrow buttons, keyboard support) · ProductWall · MagazineBlock · DarkBand · CollectionCover · MaterialPanel · PriceDual (NPR + USD) · Gallery (tall, zoom on click) · DetailsBlock · ReserveButton · AddToCart · ShowroomCard · ServiceCard · LanguageSwitch · FilterBar · Breadcrumbs · EmptyState.

---

## 8. Photography rules

- House standard for new shoots: neutral studio, soft shadow, nothing else in frame (D-53).
- Existing photos stay (D-54). Uniform 4:5 crop and a shared grade only.
- Minimum for a signature piece going forward: four images (front, three-quarter, detail, scale).
- Never use AI-generated product images or alter a product's real colour or form.

---

## 9. Brand voice guide (v1)

This is the text `get_brand_voice` returns (WP-10). It governs product names, descriptions, collection text and, unless Q-06 says otherwise, all customer-facing copy.

### 9.1 Voice
- Plain, calm, sure of itself. Short sentences.
- Write as a showroom keeper speaking to one visitor. No selling, no urgency.
- Facts first, meaning second. Never hype.
- The page is the luxury. The words never say so.

### 9.2 Product name
- Format: Object, Material. Example: Ganesha Statue, Saur Wood.
- Title case. No "Handmade" or "Hand-carved" as the first word.
- No sizes, weights, codes, quotation marks or brackets in the name.
- Sizes go in dimensions. Colours and sizes that can be chosen go in variations.
- Two pieces that would share a name get one distinguishing word: Ganesha Statue, Saur Wood, Seated.
- A given name such as AnantaVriksha belongs in the first line of the description, not the title.

### 9.3 Description, in this order
1. Opening line, 20 words at most: what it is, what it is made of, how it is made.
2. What you see and feel, 40 to 70 words: grain, weight, finish, sound, colour.
3. Meaning, optional, one or two sentences, stated as tradition: "In Nepal, Ganesha is kept at the entrance."
4. Where it goes or how it is worn, and what it sits well with.
5. For handmade pieces, one line: grain, tone and finish vary from piece to piece.

### 9.4 Length by price
| Price | Length | Parts |
| --- | --- | --- |
| Under NPR 3,000 | 40 to 60 words | 1, 2, 4 |
| NPR 3,000 to 30,000 | 60 to 90 words | 1 to 5 |
| Above NPR 30,000 | 120 to 180 words | 1 to 5, plus one paragraph on form and material |

### 9.5 Details block
Every listing ends with these five lines, in this order. Leave a line out when the fact is not known. Never guess.
- Material: the real materials, most important first. Plating is called plating.
- Dimensions: height, width, depth or diameter in cm. Ring size where it applies.
- Element: one or two of the six site elements.
- Care: two or three practical sentences for that material.
- Finish: oiled, polished, brushed, painted, plated or natural.

### 9.6 Elements
- Only these six: Metal, Earth, Wood, Plant, Water, Air.
- Choose by the main material. Brass is Metal. Stone and clay are Earth. Shell and pearl are Water. Bamboo, rattan and rope are Plant. Feathers and chimes are Air.
- Never Fire or Ether. The site cannot save them.

### 9.7 Energy language
- At most one sentence per listing.
- Make it specific to the material: "Shells carry the calm of the sea."
- Never promise a result. Do not write heals, cures, protects you, brings wealth or guaranteed.
- Do not use "good energy" or "vibes".

### 9.8 Words
- Use: hand-carved, hand-hammered, solid, brass, saur wood, grain, weight, tone, kept, worn, placed.
- Banned: luxury, premium, exquisite, stunning, vibes, good energy.
- No exclamation marks. No emoji. No questions to the reader.

### 9.9 Names from Sanskrit and Nepali
- Common spelling in names and titles: Ganesha, Rudraksha, Buddha.
- The form with diacritics once, in brackets, at first mention in the description: Ganesha (Gaṇeśa).
- One spelling per name across the site. Ganesha, not Ganesh.

### 9.10 Makers and claims
- No personal names of makers.
- Never invent a maker, a family, a lineage, an age or a number of hours.
- "Carved in Kathmandu" only when that is known. Pieces sourced abroad say where they come from or say nothing.
- Do not write antique, pure silver, certified, sustainable or one of a kind unless it can be shown.
- Singing bowl notes are approximate. Say so.

### 9.11 Nepali, search and images
- Nepali is written fresh in natural Nepali: same facts, same order, not word for word. तपाईं form throughout. Each product name is transliterated the same way every time. Every filled English field has its Nepali twin filled.
- seoTitle: Name | Shaman Kathmandu, 60 characters at most.
- seoDescription: the opening line plus material and Kathmandu, 155 characters at most.
- Image alt: the name, then the view. Example: Ganesha Statue, Saur Wood, front view.
- Tags: material, object type, motif. No codes and no "Shaman Kathmandu" in tags.

### 9.12 Checklist for any listing
- [ ] Name is Object, Material, with nothing else in it
- [ ] Opening line is 20 words or fewer
- [ ] Length matches the price band
- [ ] At most one energy sentence, and it promises nothing
- [ ] No banned word, exclamation mark or emoji
- [ ] No maker name, no unproven claim
- [ ] Details block present, unknown lines left out
- [ ] Element is one of the six
- [ ] Nepali fields filled
- [ ] SEO title, SEO description and image alt follow 9.11

### 9.13 Worked examples (facts taken from the live listings only)

**Ganesha Statue, Saur Wood, Eternal Tree** (NPR 60,000)

AnantaVriksha Ganapati is a Ganesha (Gaṇeśa) hand-carved from solid saur wood.

The name means the eternal tree. Trunk and root lines overlap around the figure and run past the edge of the piece, as if the carving were still growing. Saur is a dense, warm-grained hardwood that holds fine detail. The amber-brown colour is the wood's own, brought forward with a light natural oil.

In Nepal, Ganesha is asked before any beginning. He is kept at the entrance, on a work desk, or wherever the next thing starts.

At 60 cm it holds an entrance table on its own. It sits well beside plain plaster, stone and brass.

Grain, tone and the root pattern vary from piece to piece.

- Material: Solid saur wood
- Dimensions: Height 60 cm
- Element: Wood
- Care: Dust with a soft, dry cloth. Keep out of direct sun and damp. If the wood looks dry, rub in a little teak or coconut oil and leave it overnight.
- Finish: Natural oil

**Shell Bracelet, Woven Cord** (NPR 550)

Three small natural shells threaded on a coloured woven cord. It is light on the wrist and easy to stack with other bracelets. Shells carry the calm of the sea. Choose the cord colour at checkout.

- Material: Natural shell, woven cord
- Element: Water
- Care: Keep away from water and perfume. Wipe with a soft, dry cloth.
- Finish: Natural

(Dimensions are left out because the listing does not record them.)

---

## 10. CMS state as of 4 Dec 2026

### 10.1 Changes already made today (through the MCP)
- Product `3-shell-rope-bracelet-test` set to draft.
- Eight collections created (10.2).
- `imageUrl` set on all 21 categories, using the highest-priced product photo in each. Not individually reviewed; the owner may swap some.
- Homepage `heroTiles` now point at four collections: `ganesha-wooden-statues`, `buddha-in-wood`, `the-furniture-room`, `walls-and-mirrors`.
- `isFeatured` flags were not changed.

### 10.2 Collections
| Slug | Title | Pieces | Position |
| --- | --- | --- | --- |
| `ganesha-wooden-statues` | Ganesha Wooden Statues | 9 | 0 |
| `buddha-in-wood` | Buddha in Wood | 21 | 1 |
| `the-furniture-room` | The Furniture Room | 7 | 2 |
| `gem-rings` | Gem Rings | 13 | 3 |
| `walls-and-mirrors` | Walls and Mirrors | 15 | 4 |
| `shell-and-light` | Shell and Light | 20 | 5 |
| `animals-in-wood` | Animals in Wood | 25 | 6 |
| `sound` | Sound | 10 | 7 |
| `gifts-under-npr-3000` | Gifts under NPR 3,000 | 24 | 8 |

Consider renaming the first to "Ganesha in Wood" to match the others (the homepage tile already uses that label).

### 10.3 Categories (slug · published products)
`boxes-and-storage` 3 · `coconut-items` 6 · `dreamcatchers` 34 · `furniture` 7 · `hanging-decoration` 1 · `mirrors` 1 · `necklace` 40 · `seashell-items` 1 · `seashell-lamp-covers` 9 · `singing-bowls` 2 · `table-decor` 9 · `wall-decor` 17 · `windchimes` 8 · `wooden-sculptors` 19 · `bracelets` 54 · `earrings` 19 · `rings` 63 · `lamp-covers` 6 · `statues` 38 · `wellness` 1 · `home-and-altar` 23

Several categories hold one to three products. Proposing merges is welcome in WP-08; do not merge without approval.

### 10.4 MCP protocol reminders
- No delete tools. Deletions happen in the admin UI only.
- Updates take the full object: call the matching `get_*` first and send everything back.
- Prices are whole NPR integers.
- Prefer drafts when creating. Every write is audit-logged.
- `wholesalePrice` is admin-only and never shown publicly.
- Nepali twins exist for every translatable field (`nameNe`, `descriptionNe`, ...). Use `list_missing_nepali` and `set_nepali_fields`.

---

## 11. MCP server changes (WP-10)

### 11.1 Storage
Add a `brandVoice` record to the CMS: `markdown` (string), `version` (integer), `updatedAt`, `updatedBy`. One text area in admin beside site settings. Saving raises `version` by one. Seed it with section 9.

### 11.2 Tools
| Tool | Input | Returns | Notes |
| --- | --- | --- | --- |
| `get_brand_voice` | none | `version`, `updatedAt`, `markdown` | Read-only. Description: "Call this before writing or editing any product, collection, page or blog text." |
| `update_brand_voice` | `markdown` | new `version` | Audit-logged. Optional if editing happens only in admin. |

Add to the server instructions: "Before writing any customer-facing text, call get_brand_voice and follow it."

### 11.3 Listing workflow rewrite
Replace Step 2 of `get_product_listing_workflow` with:

```markdown
## STEP 2 — WRITE THE LISTING

Call get_brand_voice first and follow it exactly. It sets the name format,
the description parts, length by price, the details block, the element rules,
the banned words and the Nepali rules.

For each product return, in this order:
Name
Description
Material / Dimensions / Element / Care / Finish (leave out any that is not known)
nameNe and descriptionNe

Show the user every listing before creating anything.
Wait for approval or revision.
```

Other lines to change:

| Current line | Change to |
| --- | --- |
| "Element: Earth / Water / Fire / Air / Ether" | Removed. Elements come from the guide. |
| "Focus on healing properties, crystal/material energy" | Removed. Covered by 9.7. |
| "Description tone: warm, grounded, simple English — not luxury copywriting" | "Tone, naming and wording: as returned by get_brand_voice. If that call fails, stop and tell the user." |
| "tags: include stone names, energy keywords, charm type, 'Shaman Kathmandu'" | "tags: material, object type, motif. No codes, no brand name." |
| "isNewRelease: true" on every new product | Keep the flag, but the storefront's New arrivals uses creation date in the last 30 days. |

### 11.4 Homepage config
Extend the schema for the product wall (up to 12 product ids), the signature list (8 product ids), three magazine blocks (image, heading, text, Nepali twins, collection slug or product ids) and four material panels. Keep old fields readable so nothing breaks before the new homepage ships.

---

## 12. Suggested repo layout for this work

```
docs/
  SHAMAN-LUXURY-REBUILD-SPEC.md     this file
  rebuild/
    00-discovery.md                 WP-00 output
    WP-01.md ... WP-12.md           plan and notes per package
    STATUS.md                       one row per WP: status, PR, left to do, questions
    DECISIONS-LOG.md                any new decision the owner makes, dated, with a D- id
    brand-voice.md                  section 9, the seed for get_brand_voice
```

---

## 13. Guardrails

- Work on branches. No production deploy without the owner's go-ahead.
- Do not change prices, stock, orders, customers, payments or checkout logic.
- Do not delete products, images, categories or pages. Unpublish to draft instead, and say so.
- Catalogue text changes (WP-11) go to the owner as a batch for approval before they are written.
- Keep every existing URL working. A changed slug gets a redirect.
- Never invent facts about products: makers, origin, materials, age, certification, sustainability.
- Never show SKU codes, internal tags, cost or wholesale prices to customers.
- Keep the Nepali site working at every step.
- If the spec and the codebase disagree, stop and ask.

---

## 14. Open questions for the owner

| ID | Question | Blocks |
| --- | --- | --- |
| Q-01 | Which 8 pieces are the signature pieces, and which 8 to 12 go on the homepage wall? | WP-04 content (build with placeholders from `isFeatured` and the top of each collection) |
| Q-02 | Review the 21 category covers and the 9 collection covers. Which should change? | WP-08 polish |
| Q-03 | Which source for the daily NPR→USD rate (for example Nepal Rastra Bank's published rate, or a paid FX API)? | WP-07 |
| Q-04 | Nav labels: is "Shop · Sessions · Stories · Showrooms" right? | WP-02 |
| Q-05 | Above what price is a piece always concierge even when stock exists? Or never? | WP-06 |
| Q-06 | Does the brand voice guide also govern blog posts, service pages and WhatsApp replies? | WP-10 |
| Q-07 | Should all 349 listings be rewritten to the guide, and in what order? | WP-11 |
| Q-08 | Which pieces are sourced outside Nepal? Needed for the origin rule in 9.10. | WP-11 |
| Q-09 | Can the claim "saur wood sourced from sustainable timber" on the Ganesha listings be backed? If not it is removed. | WP-11 |
| Q-10 | Will a domain email replace the Gmail address (F-16)? | WP-02 footer and contact |
| Q-11 | Are international card payments and fixed shipping rates planned? They were not selected, so the site keeps "international by WhatsApp quote". | WP-06 copy |
| Q-12 | Launch date or occasion? | Scheduling |
| Q-13 | Material stories need four short true texts (saur wood, brass, cowrie, bamboo). Who supplies the facts? | WP-04 content |
| Q-14 | Is there showroom or process footage or photography available for the magazine blocks? | WP-04 content |

---

## 15. Glossary

- **Signature pieces**: the owner's eight best pieces, shown on a dark band.
- **Product wall**: the homepage hero, a grid of 8 to 12 product photographs with no headline.
- **Magazine block**: one large photograph, a few sentences, then four products.
- **Dark band**: a full-width section on `--band` used for signature pieces and sessions.
- **Concierge**: buying by conversation. "Reserve this piece" opens WhatsApp with the product prefilled.
- **Details block**: Material, Dimensions, Element, Care, Finish.
- **Six elements**: Metal, Earth, Wood, Plant, Water, Air.
