Approved by the owner on 2026-12-05 (decision page N-6), English and Nepali.

# WP-09 Nepali UI strings added or changed in the rebuild

For the Nepali reader. Source: `lib/i18n/messages/en.json` and `ne.json` on `rebuild/combined` compared with `main`: **172 keys added and 6 changed by the rebuild**, plus 33 older strings touched only by this commit's consistency fixes ("fixed here"). 211 rows below. The Nepali column is the text **after** this commit's consistency fixes; where a fix touched the row, "was" shows the earlier text. Rows with a flag are judgement calls and were **not** changed: please say yes or no to the suggestion.

Style rules used: तपाईं form, plain words, no hype. Prices print as `NPR 1,000` on cards (`lib/format.ts`), so price filters keep `NPR`; running text uses रु. and Devanagari numerals. Flags: **M** reads as machine-made, **S** mixes scripts, **W** different word for the same thing elsewhere, **C** code follow-up.

## Consistency fixes made in `ne.json` in this commit

| Change | Strings | Why |
| --- | --- | --- |
| शोरूम → शोरुम | 7 | Both spellings were in use (and the CMS Nepali uses शोरुम). One spelling now. |
| ह्वाट्सएप → WhatsApp | 11 | Brand name was Devanagari in older strings and Latin in newer ones, SEO and the CMS pages. Latin everywhere, written as "WhatsApp मा" with a space like the existing strings. |
| झमसिखेल, झम्सीखेल → झम्सिखेल; थमेल → ठमेल; गोङ्गबु → गोंगबु | 3 (checkout zone names) | Place names spelled one way, the way the SEO strings and the CMS write them. |
| सत्र → सेसन (breadcrumbs.energy, nav.sessions, services.perSession, services.enquiryFallback, seo.energy.description) | 5 | "Session" was both सत्र and सेसन. सेसन matches the service names in the CMS and the rest of the new strings. भुक्तानी सत्र (a payment session timing out) is a different meaning and stays. |
| गायन कचौरा, तिब्बती कचौरा → गायनकटोरा | 2 | The site word for singing bowl is गायनकटोरा (category, shop text, SEO). |
| सङ्कलनहरू, सङ्ग्रहहरू, सङ्ग्रह → संग्रह(हरू) | 3 | Collection was spelled three ways; the older strings already used संग्रह. |
| ड्रीमक्याचर → ड्रिमक्याचर | 1 | Matches the category and the older string. |
| ढुङ्गा र स्फटिक → ढुङ्गा र क्रिस्टल | 1 | The filter already said क्रिस्टल for the same material. |
| साट्ने नीति → साटफेर नीति (footer.exchange) | 1 | The FAQ, the SEO strings and the CMS all say साटफेर. The test `test/lib/footer-chrome.test.ts` is updated to match. |
| वर्गहरू → श्रेणीहरू (nav.categories) | 1 | Category was श्रेणी everywhere else. |
| बाहिर निस्कनुहोस् → लगआउट गर्नुहोस् (nav.signOut) | 1 | The account page already says लगआउट गर्नुहोस् for the same button. |
| फिनिस, फिनिश → फिनिसिङ | 2 | The FAQ writes फिनिसिङ. |
| निजी: व्यक्तिगत → निजी (seo.energy.description) | 1 (counted in the सेसन row) | The homepage line (homeSections.sessionsLine) and the viewing strings say निजी for private; the service name drafts use निजी too. |
| पर्खालका प्यानल → भित्ताका प्यानल; काठको रेसा → काठको धर्का (filters.materialLines.wood) | 1 | पर्खाल is an outside boundary wall; the site says भित्ता for an interior wall everywhere else. Grain is धर्का in the magazine strings. |
| गरिदा भुक्तानी → डेलिभरीमा नगद (checkout.cod) | 1 | गरिदा was a misspelling. The order page already says डेलिभरीमा नगद for the same payment. |
| डिलिभरी, डिलिभर → डेलिभरी, डेलिभर (checkout and order pages: labels only; account.orderStatuses.delivered went from डिलिभर गरिएको to डेलिभर भएको, a small wording change too) | 6 | The newer strings, the SEO strings and the FAQ write डेलिभरी. Only the label text changed; the data the forms send is the same. |
| रु {rate} → NPR {rate} (product.fxNote) | 1 | The rate is printed in Latin digits by the code, so NPR reads straight; "रु" had lost its dot. |
| हरु → हरू (plural) | 11 | Short ु was used in some older strings (वस्तुहरु, बन्डलहरु, श्रेणीहरु, फिल्टरहरु); the rest of the file has हरू. |

Full list of keys touched: 53 keys. Run `git diff main -- lib/i18n/messages/ne.json` for the exact lines.

## Flags, not changed (reader to decide)

- **M** `product.reserve` ("यो वस्तु आरक्षित गर्नुहोस्"): आरक्षित is a legal or booking word. Spoken: "यो वस्तु राखिदिनुहोस्". `product.msgReserve` follows it.
- **M** `product.viewingLink`, `product.msgViewing` ("निजी अवलोकन"): अवलोकन is formal. Suggest "निजी रूपमा हेर्न समय मिलाउनुहोस्" and, for the message, "म यो वस्तु निजी रूपमा हेर्न चाहन्छु".
- **M** `product.reserveShowroom`, `product.msgShowroom` ("रुचाएको शोरुम"): suggest "मन पर्ने शोरुम". The test `test/lib/concierge.test.ts` asserts the current text, so it changes with the string.
- **M** `product.finishBrushed`, `filters.materialLines.brassMetal` ("ब्रस गरिएको"): "brushed" has no everyday Nepali phrase and ब्रस is a mis-spelling of ब्रश. Suggest "ब्रशले घसिएको" or drop the finish from the Nepali line.
- **M** `filters.sortDefault` ("हाम्रो क्रम"): word for word. Suggest "हाम्रो छनोट" or "पहिलो क्रम".
- **M** `homeSections.newArrivals` ("नयाँ आगमन"): calque. Suggest "नयाँ आएका वस्तु".
- **M** `footer.explore` ("अन्वेषण"): stiff for a footer column. Suggest "हेर्नुहोस्" or "खोज्नुहोस्".
- **W** रतन and बेत: `filters.materialLines.bambooRope` lists both (the English lists rattan and cane), `homeSections.magazineB.text` and the Shell and Light subtitle use बेत for rattan. रतन can be read as a name or as रत्न (gem). Suggest बेत for rattan and keep the other word out unless the reader has one for cane.
- **W** वस्तु and सामान both mean a piece. Rule used in the drafts: वस्तु for one piece ("यो वस्तु"), सामान for goods in general (नरिवलका सामान). The older strings are mostly वस्तु; the filter text uses सामान. Not unified.
- **S/C** Digits: the code replaces `{n}` with Latin digits in `reviews.countMany`, `reviews.stars`, `product.viewerCount`, `product.viewLarger` and `product.optionN` (`String(n)`), but `reviews.countOne` is written "१ समीक्षा" and the homepage count uses `localizeDigits`. So Nepali readers see "१ समीक्षा" and "5 समीक्षाहरू". Fix is in code (`components/site/shared/reviews-section.tsx`, `review-form.tsx`, `product/image-viewer.tsx`, `product-gallery.tsx`, `product-info.tsx`: wrap the number in `localizeDigits(n, locale)`), not in this file. Left for a code package.
- **S** Prices: `filters.priceBands.*` keep `NPR 1,000` (the card price style) while `homeSections.gifts` and the CMS collection use "रु. ३,०००". Intended: a filter label should look like the price on the card. If the owner prefers रु. everywhere, change both together.
- **W** Elements: these strings write बिरुवा, पानी, हावा (the live element names); the legacy FAQ page writes वनस्पति, जल, वायु. See the batch doc.
- `product.approxUsd` and `product.msgSku`: USD and SKU stay in Latin on purpose (currency code, product code).
- **W** Private: निजी is the word used (homeSections.sessionsLine, viewing strings); व्यक्तिगत was left in seo.energy.description and is now निजी.
- **W** Wall and grain in `filters.materialLines.wood`: भित्ता (interior wall) and धर्का (grain) now, as in the other strings.

## Found, not changed (older strings, outside the rebuild)

- आपनो appears 9 times; it should be आफ्नो (account, password and cart strings).
- तपाई without the chandrabindu appears twice (`products.objectsYouMightLike`, `auth.reset.successMessage`); the form is तपाईं. `objectsYouMightLike` also reads word for word ("जस्लाई … सक्नु हुन्छ").
- `account.orderStatuses.pending` is "बाध्य", which means "compelled", not a status. Suggest "पर्खाइमा" (waiting).
- "अभी" is Hindi, not Nepali, in `products.noBundlesPublished` and `account.dashboard.noOrders`. Suggest "अहिले".
- "डैशबोर्ड" in `account.orders.backToDashboard` mixes Hindi spelling; suggest "ड्यासबोर्ड".
- The Nepali defaults in `lib/site-content.ts` (footer tagline, homepage and contact copy) still write शोरूम (about 11 lines), ह्वाट्सएप (6 lines) and ऊर्जा सत्रहरू, so `/ne` can show शोरूम next to शोरुम in the footer, depending on the homepage copy stored in the CMS. Same one-spelling pass needed there; it is code, so left for the next package.
- Several account strings use "संग" and "सक्नु हुन्छ" with a space, an older spelling.

## All strings

| Key | Status | English | Nepali | Flag / note |
| --- | --- | --- | --- | --- |
| `common.objects` | fixed here | objects | वस्तुहरू (was: वस्तुहरु) |  |
| `common.showroomOnly` | fixed here | Showroom-only | शोरुममा मात्र (was: शोरूममा मात्र) |  |
| `product.listen` | added | Hear its sound | यसको आवाज सुन्नुहोस् |  |
| `product.showroomOnlyNote` | fixed here | This piece is available at our showrooms. WhatsApp us to check stock and arrange a viewing. | यो वस्तु हाम्रा शोरुमहरूमा उपलब्ध छ। स्टक जाँच्न र हेर्ने प्रबन्ध मिलाउन हामीलाई WhatsApp गर्नुहोस्। (was: यो वस्तु हाम्रा शोरूमहरूमा उपलब्ध छ। स्टक जाँच्न र हेर्ने प्रबन्ध मिलाउन हामीलाई ह्वाट्सएप गर्नुहोस्।) |  |
| `product.detailsHeading` | added | Details | विवरण |  |
| `product.detailMaterial` | added | Material | सामग्री |  |
| `product.detailElement` | added | Element | तत्व |  |
| `product.detailCare` | added | Care | हेरचाह |  |
| `product.detailFinish` | added | Finish | फिनिसिङ (was: फिनिस) | Fixed: फिनिसिङ, as in the FAQ. |
| `product.finishOiled` | added | Oiled | तेल लगाइएको |  |
| `product.finishPolished` | added | Polished | पालिस गरिएको |  |
| `product.finishBrushed` | added | Brushed | ब्रस गरिएको | M. See flags. |
| `product.finishPainted` | added | Painted | रङ लगाइएको |  |
| `product.finishPlated` | added | Plated | प्लेटिङ गरिएको |  |
| `product.finishNatural` | added | Natural | प्राकृतिक |  |
| `product.photosLabel` | added | Photos of {name} | {name} का फोटोहरू |  |
| `product.viewLarger` | added | View photo {n} larger | फोटो {n} ठूलो गरी हेर्नुहोस् | S/C: digits are Latin at runtime. |
| `product.viewerClose` | added | Close | बन्द गर्नुहोस् |  |
| `product.viewerPrev` | added | Previous photo | अघिल्लो फोटो |  |
| `product.viewerNext` | added | Next photo | अर्को फोटो |  |
| `product.viewerCount` | added | Photo {n} of {total} | {total} मध्ये फोटो {n} | S/C: digits are Latin at runtime. |
| `product.optionN` | added | Option {n} | विकल्प {n} | S/C: digit is Latin at runtime. |
| `product.wishlistAdd` | added | Add to wishlist | इच्छा-सूचीमा थप्नुहोस् |  |
| `product.wishlistRemove` | added | Remove from wishlist | इच्छा-सूचीबाट हटाउनुहोस् |  |
| `product.approxUsd` | added | approx. USD {n} | लगभग USD {n} | USD kept Latin on purpose. |
| `product.fxNote` | added | Dollar figures are approximate, at the Nepal Rastra Bank rate of {date}: NPR {rate} per USD. You pay in NPR. | डलरको रकम अनुमानित हो, {date} को नेपाल राष्ट्र बैंकको दर प्रति USD NPR {rate} अनुसार। भुक्तानी नेपाली रुपैयाँमा हुन्छ। (was: डलरको रकम अनुमानित हो, {date} को नेपाल राष्ट्र बैंकको दर प्रति USD रु {rate} अनुसार। भुक्तानी नेपाली रुपैयाँमा हुन्छ।) | Fixed: रु {rate} became NPR {rate}. |
| `product.reserve` | added | Reserve this piece | यो वस्तु आरक्षित गर्नुहोस् | M. See flags. |
| `product.reserveShowroom` | added | Preferred showroom | रुचाएको शोरुम | M. See flags. Test asserts msgShowroom. |
| `product.reserveShowroomAny` | added | No preference | कुनै रोजाइ छैन |  |
| `product.reserveNotePriced` | added | We will confirm availability and arrange pickup or shipping. | हामी उपलब्धता पुष्टि गरेर पिकअप वा ढुवानीको व्यवस्था मिलाउँछौं। |  |
| `product.reserveNoteEnquiry` | added | Price on enquiry. We will reply with availability, price, and pickup or shipping details. | मूल्य सोधपुछमा। हामी उपलब्धता, मूल्य र पिकअप वा ढुवानीको विवरणसहित जवाफ दिन्छौं। |  |
| `product.viewingLink` | added | Book a private viewing | निजी अवलोकन बुक गर्नुहोस् | M. See flags. |
| `product.viewingBody` | added | See this piece in person. Send us a message with the showroom and a day that suits you, and we will confirm by reply whether it can be there. | यो वस्तु आफ्नै आँखाले हेर्नुहोस्। कुन शोरुम र कुन दिन सुहाउँछ भनेर हामीलाई सन्देश पठाउनुहोस्; वस्तु त्यहाँ ल्याउन मिल्छ कि मिल्दैन भनेर हामी जवाफमा जानकारी दिन्छौं। |  |
| `product.viewingCta` | added | Book on WhatsApp | WhatsApp मा बुक गर्नुहोस् |  |
| `product.deliveryLink` | added | Delivery and placement in the valley | उपत्यकाभित्र डेलिभरी र राखिदिने सेवा |  |
| `product.deliveryBody` | added | We deliver pieces inside the Kathmandu Valley and can place them where you want them. Send us the area and the piece, and we will reply with the details. | हामी काठमाडौं उपत्यकाभित्र वस्तु डेलिभरी गर्छौं र तपाईंले चाहेको ठाउँमा राखिदिन सक्छौं। क्षेत्र र वस्तु पठाउनुहोस्; हामी विवरणसहित जवाफ दिन्छौं। |  |
| `product.deliveryCta` | added | Ask on WhatsApp | WhatsApp मा सोध्नुहोस् |  |
| `product.msgReserve` | added | Hello, I would like to reserve this piece: {name} | नमस्ते, म यो वस्तु आरक्षित गर्न चाहन्छु: {name} | M, follows product.reserve. |
| `product.msgViewing` | added | Hello, I would like to book a private viewing of: {name} | नमस्ते, म यो वस्तुको निजी अवलोकन बुक गर्न चाहन्छु: {name} | M. See flags. |
| `product.msgDelivery` | added | Hello, I would like delivery and placement in the valley for: {name} | नमस्ते, मलाई उपत्यकाभित्र यो वस्तुको डेलिभरी र राखिदिने सेवा चाहिएको छ: {name} |  |
| `product.msgPrice` | added | Price: {price} | मूल्य: {price} |  |
| `product.msgPriceOnEnquiry` | added | on enquiry | सोधपुछमा |  |
| `product.msgSku` | added | SKU: {sku} | SKU: {sku} | SKU kept Latin on purpose. |
| `product.msgShowroom` | added | Preferred showroom: {name} | रुचाएको शोरुम: {name} | M. See flags. Test asserts this text. |
| `breadcrumbs.ourProducts` | changed | Shop | पसल [main: प्राकृतिक उत्पादनहरू] |  |
| `breadcrumbs.bundles` | fixed here | Bundles | बन्डलहरू (was: बन्डलहरु) |  |
| `breadcrumbs.energy` | changed | Sessions | सेसनहरू (was: सत्रहरू) [main: ऊर्जा सत्रहरू] |  |
| `emptyStates.noProductsMatchFilters` | fixed here | No products match those filters. | कुनै उत्पाद यी फिल्टरहरू संग मेल खाएन। (was: कुनै उत्पाद यी फिल्टरहरु संग मेल खाएन।) |  |
| `filters.allCategories` | fixed here | All categories | सबै श्रेणीहरू (was: सबै श्रेणीहरु) |  |
| `filters.filters` | added | Filters | फिल्टर |  |
| `filters.sortBy` | added | Sort | क्रम |  |
| `filters.sortDefault` | added | Our order | हाम्रो क्रम | M. See flags. |
| `filters.category` | added | Category | श्रेणी |  |
| `filters.element` | added | Element | तत्व |  |
| `filters.price` | added | Price | मूल्य |  |
| `filters.material` | added | Material | सामग्री |  |
| `filters.availability` | added | Availability | उपलब्धता |  |
| `filters.readyToShip` | added | Ready to ship | पठाउन तयार |  |
| `filters.clearAll` | added | Clear all | सबै हटाउनुहोस् |  |
| `filters.removeFilter` | added | Remove filter | फिल्टर हटाउनुहोस् |  |
| `filters.searchFor` | added | Search | खोज |  |
| `filters.priceBands.under1000` | added | Under NPR 1,000 | NPR 1,000 भन्दा कम | S: NPR kept, matches card prices. |
| `filters.priceBands.from1000` | added | NPR 1,000 to 3,000 | NPR 1,000 देखि 3,000 | S: NPR kept, matches card prices. |
| `filters.priceBands.from3000` | added | NPR 3,000 to 10,000 | NPR 3,000 देखि 10,000 | S: NPR kept, matches card prices. |
| `filters.priceBands.from10000` | added | NPR 10,000 to 30,000 | NPR 10,000 देखि 30,000 | S: NPR kept, matches card prices. |
| `filters.priceBands.from30000` | added | NPR 30,000 and above | NPR 30,000 र माथि | S: NPR kept, matches card prices. |
| `filters.priceBands.enquiry` | added | Price on enquiry | सोधपुछमा मूल्य |  |
| `filters.materials.wood` | added | Wood | काठ |  |
| `filters.materials.brassMetal` | added | Brass and metal | पित्तल र धातु |  |
| `filters.materials.shellPearl` | added | Shell and pearl | सिपी र मोती |  |
| `filters.materials.stoneCrystal` | added | Stone and crystal | ढुङ्गा र क्रिस्टल |  |
| `filters.materials.bambooRope` | added | Bamboo and rope | बाँस र डोरी |  |
| `filters.materials.textile` | added | Textile | कपडा |  |
| `filters.materials.clay` | added | Clay | माटो |  |
| `filters.materialLines.wood` | added | Statues, furniture, wall panels and small pieces in wood. Grain and tone vary from piece to piece. | काठका मूर्ति, फर्निचर, भित्ताका प्यानल र साना सामान। काठको धर्का र रङ हरेक सामानमा फरक हुन्छ। (was: काठका मूर्ति, फर्निचर, पर्खालका प्यानल र साना सामान। काठको रेसा र रङ हरेक सामानमा फरक हुन्छ।) |  |
| `filters.materialLines.brassMetal` | added | Rings, necklaces and home pieces in brass and other metal, polished or brushed. | पित्तल र अन्य धातुका औंठी, हार र घरका सामान, पालिस गरिएका वा ब्रस गरिएका। | M (ब्रस). See flags. |
| `filters.materialLines.shellPearl` | added | Cowrie and capiz shell, mother of pearl and pearls. Shell and pearl are natural, so each piece differs a little. | कौडी र क्यापिज सिपी, मदर अफ पर्ल र मोती। सिपी र मोती प्राकृतिक हुन्, त्यसैले हरेक सामान अलि फरक हुन्छ। |  |
| `filters.materialLines.stoneCrystal` | added | Gemstones and crystals, set in rings or strung as beads. | औंठीमा जडिएका वा मालामा उनिएका रत्न र क्रिस्टल। |  |
| `filters.materialLines.bambooRope` | added | Bamboo, rattan, cane and rope, woven or bent into lamps, chimes, baskets and chairs. | बाँस, रतन, बेत र डोरी, बुनेर वा बाङ्गो पारेर बनाइएका बत्ती, विन्डचाइम, टोकरी र कुर्सी। | W (रतन, बेत). See flags. |
| `filters.materialLines.textile` | added | Cotton and fabric pieces, crocheted, knotted or woven. | सुती र कपडाका सामान, क्रोसे गरिएका, गाँठो पारिएका वा बुनिएका। |  |
| `filters.materialLines.clay` | added | Pieces in clay and ceramic. | माटो र सिरेमिकका सामान। |  |
| `filters.aboutElements` | added | About the elements | तत्वबारे |  |
| `pagination.label` | added | Pages | पृष्ठहरू |  |
| `services.perSession` | fixed here | Per Session | प्रति सेसन (was: प्रति सत्र) |  |
| `services.bookOnWhatsapp` | fixed here | Book on WhatsApp | WhatsApp मा बुक गर्नुहोस् (was: ह्वाट्सएपमा बुक गर्नुहोस्) |  |
| `services.objectsYouMightLike` | fixed here | Objects you might like | वस्तुहरू जस्लाई तपाई मन पराउन सक्नु हुन्छ (was: वस्तुहरु जस्लाई तपाई मन पराउन सक्नु हुन्छ) |  |
| `services.enquiryFallback` | fixed here | We'll walk you through the session, timing, and price on WhatsApp. | सेसन, समय र मूल्यबारे हामी WhatsApp मा बताउनेछौं। (was: सत्र, समय, र मूल्यबारे हामी ह्वाट्सएपमा बताउनेछौं।) |  |
| `services.practitionerHeading` | added | Who leads this session | यो सेसन कसले सञ्चालन गर्छ |  |
| `services.practitionersHeading` | added | Who leads these sessions | यी सेसनहरू कसले सञ्चालन गर्छन् |  |
| `services.practitionerTraining` | added | Training and certifications | तालिम र प्रमाणपत्रहरू |  |
| `contact.showroomUpdating` | fixed here | Showroom directory is being updated. WhatsApp us in the meantime. | शोरुम निर्देशिका अद्यावधिक हुँदैछ। बीचमा हामीलाई WhatsApp गर्नुहोस्। (was: शोरूम निर्देशिका अद्यावधिक हुँदैछ। बीचमा हामीलाई ह्वाट्सएप गर्नुहोस्।) |  |
| `contact.whatsappShowroom` | fixed here | WhatsApp this showroom | यो शोरुमलाई WhatsApp गर्नुहोस् (was: यो शोरूमलाई ह्वाट्सएप गर्नुहोस्) |  |
| `account.dashboard.browseProducts` | fixed here | Browse products | उत्पादहरू हेर्नुहोस् (was: उत्पादहरु हेर्नुहोस्) |  |
| `account.dashboard.loadFailed` | fixed here | Failed to load orders | अर्डरहरू लोड गर्न असफल भयो (was: अर्डरहरु लोड गर्न असफल भयो) |  |
| `account.dashboard.orderItems` | fixed here | Items | वस्तुहरू (was: वस्तुहरु) |  |
| `account.dashboard.yourOrders` | fixed here | Your orders | आपनो अर्डरहरू (was: आपनो अर्डरहरु) |  |
| `account.orders.askAboutOrder` | fixed here | Ask about this order on WhatsApp | यो अर्डरको बारेमा WhatsApp मा सोध्नुहोस् (was: यो अर्डरको बारेमा ह्वाट्सएपमा सोध्नुहोस्) |  |
| `account.orders.deliveryDetails` | fixed here | Delivery | डेलिभरी (was: डिलिभरी) |  |
| `account.orders.items` | fixed here | Items | वस्तुहरू (was: वस्तुहरु) |  |
| `account.orderStatuses.delivered` | fixed here | Delivered | डेलिभर भएको (was: डिलिभर गरिएको) |  |
| `account.deliveryZones.thamel` | fixed here | Thamel | ठमेल (was: थमेल) |  |
| `account.deliveryZones.jhamsikhel` | fixed here | Jhamsikhel | झम्सिखेल (was: झमसिखेल) |  |
| `account.deliveryZones.gongabu` | fixed here | Gongabu | गोंगबु (was: गोङ्गबु) |  |
| `cart.items` | fixed here | Items | वस्तुहरू (was: वस्तुहरु) |  |
| `checkout.address` | fixed here | Delivery address | डेलिभरी ठेगाना (was: डिलिभरी ठेगाना) |  |
| `checkout.cod` | fixed here | Cash on delivery | डेलिभरीमा नगद (was: डिलिभरी गरिदा भुक्तानी) |  |
| `checkout.deliveryInfo` | fixed here | Delivery information | डेलिभरी जानकारी (was: डिलिभरी जानकारी) |  |
| `checkout.zone` | fixed here | Delivery zone | डेलिभरी क्षेत्र (was: डिलिभरी क्षेत्र) |  |
| `nav.shop` | added | Shop | पसल |  |
| `nav.sessions` | added | Sessions | सेसनहरू (was: सत्रहरू) |  |
| `nav.stories` | added | Stories | कथाहरू |  |
| `nav.showrooms` | added | Showrooms | शोरुमहरू (was: शोरूमहरू) |  |
| `nav.shopAll` | added | Shop everything | सबै सामान हेर्नुहोस् |  |
| `nav.collections` | added | Collections | संग्रहहरू (was: सङ्कलनहरू) |  |
| `nav.categories` | added | Categories | श्रेणीहरू (was: वर्गहरू) | Fixed: श्रेणीहरू, as everywhere else. |
| `nav.byMaterial` | added | By material | सामग्री अनुसार |  |
| `nav.materials.wood` | added | Wood | काठ |  |
| `nav.materials.brass-metal` | added | Brass and metal | पित्तल र धातु |  |
| `nav.materials.shell-pearl` | added | Shell and pearl | सिपी र मोती |  |
| `nav.materials.stone-crystal` | added | Stone and crystal | ढुङ्गा र क्रिस्टल (was: ढुङ्गा र स्फटिक) |  |
| `nav.materials.bamboo-rope` | added | Bamboo and rope | बाँस र डोरी |  |
| `nav.materials.textile` | added | Textile | कपडा |  |
| `nav.materials.clay` | added | Clay | माटो |  |
| `nav.primary` | added | Main | मुख्य |  |
| `nav.menu` | added | Menu | मेनु |  |
| `nav.home` | added | Shaman Kathmandu, home | शमन काठमाडौं, गृहपृष्ठ |  |
| `nav.myAccount` | added | My account | मेरो खाता |  |
| `nav.signOut` | added | Sign out | लगआउट गर्नुहोस् (was: बाहिर निस्कनुहोस्) | Fixed: now लगआउट गर्नुहोस्, as in the account page. |
| `nav.switchToEnglish` | added | Switch to English | अंग्रेजीमा बदल्नुहोस् |  |
| `nav.switchToNepali` | added | Switch to Nepali | नेपालीमा बदल्नुहोस् |  |
| `nav.language` | added | Language | भाषा |  |
| `wholesale.formDescription` | fixed here | We'll reply on WhatsApp with rates for the quantities you need. | तपाईंलाई चाहिने परिमाणको दर हामी WhatsApp मा पठाउँछौं। (was: तपाईंलाई चाहिने परिमाणको दर हामी ह्वाट्सएपमा पठाउँछौं।) |  |
| `wholesale.whatsappLabel` | fixed here | WhatsApp | WhatsApp (was: ह्वाट्सएप) |  |
| `wholesale.successMessage` | fixed here | We'll be in touch on WhatsApp with trade pricing. | थोक मूल्य लिएर हामी WhatsApp मा सम्पर्क गर्नेछौं। (was: थोक मूल्य लिएर हामी ह्वाट्सएपमा सम्पर्क गर्नेछौं।) |  |
| `footer.showrooms` | fixed here | Showrooms | शोरुमहरू (was: शोरूमहरू) |  |
| `footer.explore` | added | Explore | अन्वेषण | M. See flags. |
| `footer.support` | added | Help | सहयोग |  |
| `footer.about` | added | About | हाम्रोबारे |  |
| `footer.faq` | added | FAQ | प्रश्नोत्तर |  |
| `footer.contact` | added | Contact | सम्पर्क |  |
| `footer.exchange` | added | Exchange Policy | साटफेर नीति (was: साट्ने नीति) | Fixed: now साटफेर नीति (test updated). |
| `footer.privacy` | added | Privacy | गोपनीयता |  |
| `footer.terms` | added | Terms | सर्तहरू |  |
| `footer.bundles` | added | Bundles | बन्डलहरू |  |
| `footer.wholesale` | added | Wholesale | थोक बिक्री |  |
| `footer.whatsapp` | added | WhatsApp | WhatsApp (was: ह्वाट्सएप) |  |
| `footer.whatsappShowroom` | added | WhatsApp {name} | {name} मा WhatsApp गर्नुहोस् (was: {name} मा ह्वाट्सएप गर्नुहोस्) |  |
| `footer.social` | added | Social media | सामाजिक सञ्जाल |  |
| `footer.legal` | added | Legal | कानुनी |  |
| `homeSections.wallTitle` | added | Shaman Kathmandu | शमन काठमाडौं |  |
| `homeSections.wallLabel` | added | Pieces from the shop | पसलका वस्तुहरू |  |
| `homeSections.signature` | added | Signature pieces | हाम्रा विशेष वस्तुहरू |  |
| `homeSections.collections` | added | Collections | संग्रहहरू (was: सङ्ग्रहहरू) |  |
| `homeSections.collectionPieces` | added | {n} pieces | {n} वस्तु | Digits go through localizeDigits, so this one is Devanagari. |
| `homeSections.viewCollection` | added | View the collection | संग्रह हेर्नुहोस् (was: सङ्ग्रह हेर्नुहोस्) |  |
| `homeSections.viewAll` | added | View all | सबै हेर्नुहोस् |  |
| `homeSections.newArrivals` | added | New arrivals | नयाँ आगमन | M. See flags. |
| `homeSections.byMaterial` | added | By material | सामग्री अनुसार |  |
| `homeSections.materialLink` | added | See the pieces | वस्तुहरू हेर्नुहोस् |  |
| `homeSections.sessions` | added | Sound healing sessions | साउन्ड हिलिङ सेसनहरू |  |
| `homeSections.sessionsLine` | added | Sessions with Tibetan bowls and sound, in private or at the stupa. | तिब्बती गायनकटोरा र ध्वनिका सेसनहरू, निजी रूपमा वा स्तूपमा। (was: तिब्बती कचौरा र ध्वनिका सेसनहरू, निजी रूपमा वा स्तूपमा।) |  |
| `homeSections.sessionsLink` | added | All sessions | सबै सेसनहरू |  |
| `homeSections.gifts` | added | Gifts under NPR 3,000 | रु. ३,००० भन्दा कमका उपहार | Same wording now used for the CMS collection title (batch doc). |
| `homeSections.showrooms` | added | Showrooms | शोरुमहरू |  |
| `homeSections.stories` | added | Stories | कथाहरू |  |
| `homeSections.allStories` | added | All stories | सबै कथाहरू |  |
| `homeSections.readStory` | added | Read the story | कथा पढ्नुहोस् |  |
| `homeSections.railPrev` | added | Previous pieces | अघिल्ला वस्तुहरू |  |
| `homeSections.railNext` | added | Next pieces | अर्का वस्तुहरू |  |
| `homeSections.valuesHeading` | added | How we work | हामी कसरी काम गर्छौं |  |
| `homeSections.magazineA.heading` | added | Ganesha and Buddha, in wood | काठमा गणेश र बुद्ध |  |
| `homeSections.magazineA.text` | added | Hand-carved from solid saur wood, a dense, warm-grained hardwood that holds fine detail. Most of the Buddhas are saur and teak with a distressed finish. Grain and tone vary from piece to piece. | ठोस साउर काठबाट हातले कुँदिएका मूर्तिहरू। साउर बाक्लो, न्यानो धर्काको कडा काठ हो, जसले बारीक काम राम्ररी थाम्छ। बुद्ध मूर्तिहरूमध्ये अधिकांश साउर र सागौन काठका हुन्, हल्का घसेको फिनिसिङसहित। धर्का र रङ हरेक वस्तुमा फरक हुन्छ। (was: ठोस साउर काठबाट हातले कुँदिएका मूर्तिहरू। साउर बाक्लो, न्यानो धर्काको कडा काठ हो, जसले बारीक काम राम्ररी थाम्छ। बुद्ध मूर्तिहरूमध्ये अधिकांश साउर र सागौन काठका हुन्, हल्का घसेको फिनिशसहित। धर्का र रङ हरेक वस्तुमा फरक हुन्छ।) |  |
| `homeSections.magazineB.heading` | added | Furniture, walls and light | फर्निचर, भित्ता र उज्यालो |  |
| `homeSections.magazineB.text` | added | Macramé chairs in cotton cord, wall pieces of cowrie shell and seed beads, lamps of bamboo and hand-woven rattan. Natural materials for the corners, walls and ceilings of a room. | सुती डोरीले बुनेका म्याक्रामे कुर्सी, कौडी र साना मोतीले बनेका भित्ताका सजावट, बाँस र हातले बुनेको बेतका बत्ती। कोठाका कुना, भित्ता र छतका लागि प्राकृतिक सामग्रीका वस्तुहरू। | W: बेत for rattan. |
| `homeSections.magazineC.heading` | added | Gem rings | रत्नका औंठी |  |
| `homeSections.magazineC.text` | added | Rings set with ruby, spinel, garnet, topaz and fluorite. Several are in sterling silver, and most listings give the weight of the stone in carats. Keep them dry and away from perfume. | माणिक, स्पिनेल, गार्नेट, टोपाज र फ्लुराइट जडिएका औंठीहरू। केही स्टर्लिङ चाँदीका छन्, र धेरैजसो विवरणमा रत्नको तौल क्यारेटमा दिइएको छ। औंठीलाई सुख्खा राख्नुहोस् र अत्तरबाट टाढा। |  |
| `homeSections.materialWood.heading` | added | Saur wood | साउर काठ |  |
| `homeSections.materialWood.text` | added | A dense, warm-grained hardwood that holds fine detail and ages well. Keep it out of direct sun, because saur wood can dry or lighten. Every piece shows its own grain. | बाक्लो, न्यानो धर्काको कडा काठ, जसले बारीक काम राम्ररी थाम्छ र समयसँगै राम्रो देखिन्छ। घाममा नराख्नुहोस्, किनकि साउर काठ सुक्न वा फिक्का हुन सक्छ। हरेक वस्तुको आफ्नै धर्का हुन्छ। |  |
| `homeSections.materialBrassMetal.heading` | added | Brass and hand-hammered metal | पित्तल र हातले ठोकेको धातु |  |
| `homeSections.materialBrassMetal.text` | added | Singing bowls are hand-hammered from a seven-metal alloy. Pendants are hand-cast and rings are handmade in brass. Brass darkens with wear, and a soft dry cloth is all it needs. | गायनकटोराहरू सात धातुको मिश्रणबाट हातले ठोकेर बनाइन्छन्। पेन्डेन्टहरू हातले ढालिएका हुन् र औंठीहरू पित्तलका हस्तनिर्मित हुन्। पित्तल लगाउँदै जाँदा गाढा हुन्छ; नरम सुख्खा कपडाले पुछे पुग्छ। (was: गायन कचौराहरू सात धातुको मिश्रणबाट हातले ठोकेर बनाइन्छन्। पेन्डेन्टहरू हातले ढालिएका हुन् र औंठीहरू पित्तलका हस्तनिर्मित हुन्। पित्तल लगाउँदै जाँदा गाढा हुन्छ; नरम सुख्खा कपडाले पुछे पुग्छ।) |  |
| `homeSections.materialShellPearl.heading` | added | Cowrie | कौडी |  |
| `homeSections.materialShellPearl.text` | added | Cowrie shells are strung on cords, set into rings, and packed with seed beads into wall medallions and mirrors. Along trade routes and coastlines they have long been carried or hung near a doorway. Keep shell pieces away from moisture. | कौडी डोरीमा उनिन्छन्, औंठीमा राखिन्छन्, र साना मोतीसँगै भित्ताका गोला सजावट र ऐनामा बाक्लो गरी बसालिन्छन्। व्यापारिक बाटो र समुद्री किनारमा कौडी लामो समयदेखि साथमा बोकिँदै वा ढोकानजिक झुन्ड्याइँदै आएको छ। कौडीका वस्तु चिस्यानबाट टाढा राख्नुहोस्। |  |
| `homeSections.materialBambooRope.heading` | added | Bamboo and rope | बाँस र डोरी |  |
| `homeSections.materialBambooRope.text` | added | Bamboo makes lamp shades, wind chime tubes and dreamcatcher frames, alongside cotton cord, jute and raffia. Keep bamboo away from damp, because it warps in humidity. | बाँसबाट बत्तीका छाया, विन्डचाइमका नली र ड्रिमक्याचरका घेरा बन्छन्; साथमा सुती डोरी, जुट र राफिया हुन्छन्। बाँस चिस्यानमा बाङ्गिन्छ, त्यसैले चिसो ठाउँबाट टाढा राख्नुहोस्। (was: बाँसबाट बत्तीका छाया, विन्डचाइमका नली र ड्रीमक्याचरका घेरा बन्छन्; साथमा सुती डोरी, जुट र राफिया हुन्छन्। बाँस चिस्यानमा बाङ्गिन्छ, त्यसैले चिसो ठाउँबाट टाढा राख्नुहोस्।) |  |
| `seo.home.description` | changed | Handmade Nepali handicrafts, Tibetan singing bowls, crystal jewellery and wood carvings. Visit our stores in Thamel, Gongabu and Bhaktapur, or book sound healing. | हातले बनाइएका नेपाली हस्तकला, तिब्बती गायनकटोरा, क्रिस्टल गहना र काठका मूर्ति। ठमेल, गोंगबु र भक्तपुरका हाम्रा पसलमा आउनुहोस् वा साउन्ड हिलिङ बुक गर्नुहोस्। [main: हातले बनाइएका नेपाली हस्तकला, तिब्बती गायनकटोरा, क्रिस्टल गहना र काठका मूर्ति। ठमेल, झम्सीखेल, गोंगबु र भक्तपुरका हाम्रा पसलमा आउनुहोस् वा साउन्ड हिलिङ बुक गर्नुहोस्।] |  |
| `seo.category.description` | changed | Shop handcrafted {name} at Shaman Kathmandu — curated in Kathmandu, delivered across Nepal. See them in person at our showrooms in Thamel, Gongabu and Bhaktapur. | शमन काठमाडौंमा हस्तनिर्मित {name} किन्नुहोस् — काठमाडौंमा छानिएका, नेपालभर डेलिभरी। ठमेल, गोंगबु र भक्तपुरका हाम्रा शोरुममा आफैं हेर्नुहोस्। [main: शमन काठमाडौंमा हस्तनिर्मित {name} किन्नुहोस् — काठमाडौंमा छानिएका, नेपालभर डेलिभरी। ठमेल, झम्सिखेल, गोंगबु र भक्तपुरका हाम्रा शोरुममा आफैं हेर्नुहोस्।] |  |
| `seo.energy.description` | fixed here | Private sound healing, Tibetan singing bowl therapy and stupa sound baths in Kathmandu. A calm wellness session in the heart of the city, booked over WhatsApp. | काठमाडौंमा निजी साउन्ड हिलिङ, तिब्बती गायनकटोरा थेरापी र स्तूपमा साउन्ड बाथ। सहरको बीचमा शान्त वेलनेस सेसन, WhatsApp मार्फत बुक गर्नुहोस्। (was: काठमाडौंमा व्यक्तिगत साउन्ड हिलिङ, तिब्बती गायनकटोरा थेरापी र स्तूपमा साउन्ड बाथ। सहरको बीचमा शान्त वेलनेस सत्र, WhatsApp मार्फत बुक गर्नुहोस्।) |  |
| `seo.contact.description` | changed | Visit Shaman Kathmandu in Thamel, Gongabu and Bhaktapur for handicrafts, singing bowls and jewellery, or message us on WhatsApp. | हस्तकला, गायनकटोरा र गहनाका लागि ठमेल, गोंगबु र भक्तपुरमा शमन काठमाडौं आउनुहोस्, वा WhatsApp मा सन्देश पठाउनुहोस्। [main: हस्तकला, गायनकटोरा र गहनाका लागि ठमेल, गोंगबु, झम्सीखेल (ललितपुर) र भक्तपुरमा शमन काठमाडौं आउनुहोस्, वा WhatsApp मा सन्देश पठाउनुहोस्।] |  |
| `seo.faq.description` | changed | Answers on ordering online, cash on delivery, delivery in Kathmandu and across Nepal, international shipping, exchanges, our three showrooms, singing bowls and sound healing. | अनलाइन अर्डर, क्यास अन डेलिभरी, काठमाडौं र नेपालभर डेलिभरी, विदेश ढुवानी, साटफेर, हाम्रा तीन शोरुम, गायनकटोरा र साउन्ड हिलिङबारे जवाफहरू। [main: अनलाइन अर्डर, क्यास अन डेलिभरी, काठमाडौं र नेपालभर डेलिभरी, विदेश ढुवानी, साटफेर, हाम्रा चार शोरुम, गायनकटोरा र साउन्ड हिलिङबारे जवाफहरू।] |  |
| `reviews.countOne` | added | 1 review | १ समीक्षा | S/C: Devanagari literal, the plural form gets Latin digits from the code. |
| `reviews.countMany` | added | {n} reviews | {n} समीक्षाहरू | S/C: digits are Latin at runtime. |
| `reviews.productHeading` | added | From the showroom floor | शोरुमबाट (was: शोरूमबाट) |  |
| `reviews.serviceHeading` | added | From our sessions | हाम्रा सेसनहरूबाट |  |
| `reviews.stars` | added | {n} out of 5 stars | ५ मध्ये {n} तारा | S/C: digits are Latin at runtime. |
| `reviews.formHeading` | added | Write a review | समीक्षा लेख्नुहोस् |  |
| `reviews.formIntro` | added | Tell others what you thought. We read every review before it appears. | तपाईंको अनुभव अरूलाई बताउनुहोस्। प्रकाशित गर्नुअघि हामी हरेक समीक्षा पढ्छौं। |  |
| `reviews.rating` | added | Your rating | तपाईंको मूल्याङ्कन |  |
| `reviews.title` | added | Title | शीर्षक |  |
| `reviews.body` | added | Your review | तपाईंको समीक्षा |  |
| `reviews.name` | added | Your name | तपाईंको नाम |  |
| `reviews.email` | added | Email (optional, never shown) | इमेल (ऐच्छिक, देखाइँदैन) |  |
| `reviews.submit` | added | Send review | समीक्षा पठाउनुहोस् |  |
| `reviews.sending` | added | Sending… | पठाउँदै… |  |
| `reviews.thanksHeading` | added | Thank you | धन्यवाद |  |
| `reviews.thanks` | added | Your review will appear here once we have read it. | हामीले पढेपछि तपाईंको समीक्षा यहाँ देखिनेछ। |  |
| `reviews.pickRating` | added | Please choose a rating. | कृपया मूल्याङ्कन छान्नुहोस्। |  |
| `reviews.error` | added | Something went wrong. Please try again, or message us on WhatsApp. | केही गडबड भयो। फेरि प्रयास गर्नुहोस्, वा WhatsApp मा सम्पर्क गर्नुहोस्। |  |
| `nature.eyebrow` | added | Elements | तत्व |  |
| `nature.title` | added | The six elements | छ वटा तत्व |  |
| `nature.intro` | added | Pieces are grouped under six elements: metal, earth, wood, plant, water and air. Open an element to see its pieces. | सामानहरू छ वटा तत्व, धातु, पृथ्वी, काठ, बिरुवा, पानी र हावामा समूहबद्ध छन्। कुनै तत्व खोल्नुहोस् र त्यसका सामान हेर्नुहोस्। |  |
| `nature.seoDescription` | added | The six elements, metal, earth, wood, plant, water and air, and how the pieces are grouped under them. | धातु, पृथ्वी, काठ, बिरुवा, पानी र हावा, यी छ तत्व र सामानहरू तिनमा कसरी बाँडिएका छन् भन्ने। |  |
