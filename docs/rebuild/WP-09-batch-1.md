Approved by the owner on 2026-12-05 (decision page N-1 to N-5), English and Nepali. One later owner correction: the Thamel address reads Sherbhawan, not Mandala Street (D-123, same day).

# WP-09 Nepali parity, batch 1 (draft for the Nepali reader)

Drafted 2026-12-05 for owner decisions D-70 (full parity) and D-111 (a draft is written to the live site only after the owner or a Nepali reader approves it). **Nothing here has been written live.** Machine-readable twin: `WP-09-batch-1.json` (one object per field: entityType, slug, field, english, nepaliCurrent, nepaliProposed, action, note).

How to read it: **fill** = Nepali is empty today, a draft is proposed. **change** = Nepali exists, a different wording is proposed (reason in the note). **keep** = Nepali exists and is fine; listed so the set is complete. When you approve, mark each row yes or no; only approved rows are written, with `set_nepali_fields` (the *Ne columns only).

Style used: natural spoken Nepali, तपाईं form, the brand voice in Nepali too (plain, no exaggeration, no facts that are not in the English), Devanagari numerals in running text, `NPR` kept in price filters because the site prints prices as "NPR 1,000" (see the ui-strings doc), place and product names spelled as in `ne.json`: ठमेल, झम्सिखेल, गोंगबु, गठ्ठाघर, शोरुम, गायनकटोरा, विन्डचाइम, ड्रिमक्याचर, संग्रह, सेसन, WhatsApp.

## Coverage before this batch (live, read with `list_missing_nepali`, 2026-12-05)

Counts are rows with at least one empty Nepali field.

| Entity | Rows missing something | Of | In this batch |
| --- | --- | --- | --- |
| Category | 10 | 21 | all 10 (nameNe) |
| Collection | 9 | 9 | all 9: 1 title and 9 subtitles. The 18 SEO fields are empty in English too, so there is nothing to translate |
| Page | 4 | 5 | all 4: 1 title, 4 bodies, 7 SEO fields. The fifth page (`faq-legacy`) is complete |
| Service | 3 | 3 | all 3: names for D-109, summaries. Durations were already there. SEO fields empty in English |
| Showroom | 5 | 5 | 4 of 5 (extra, not in the brief; the "Online" showroom is not returned by `list_showrooms`, so I had no English to work from) |
| Product | 194 | 349 | no, waits for the English rewrite (D-87) |
| BlogPost | 10 | | no, later batch |
| BlogCategory | 1 | | no |
| Announcement | 1 | | no |
| Element, Bundle, Faq, Practitioner | 0 | | nothing missing |

The FAQ intro is covered already: the FAQ rows have no gaps, `faq.intro` exists in `ne.json`, and the `faq-legacy` page body has its Nepali (see "Found outside this batch").

## Decisions the reader needs to make

1. **Tibetan Bowl Therapy**: keep तिब्बती बाउल थेरापी (live) or move to तिब्बती गायनकटोरा थेरापी. The site's own /energy meta description already says the second.
2. **Earrings**: कानका गहना (proposed) or इयररिङ.
3. **Chandelier**: झुम्बर (proposed) or च्यान्डेलियर, in the Shell and Light subtitle.
4. **Wooden Sculptors** (category): the English looks like a slip for Sculptures (spec F-13). The Nepali is drafted for the objects. Say if the English is renamed first.
5. **Gifts under NPR 3,000**: title changes from मुनिका to भन्दा कमका so it matches the homepage heading. **Gem Rings**: रत्न औंठी to रत्नका औंठी, same reason.
6. **About page and its SEO line say four locations / four showrooms, and "Kathmandu and Lalitpur".** D-103 says Jhamsikhel is closed (three showrooms: Thamel and Gongabu in Kathmandu, Gatthaghar in Bhaktapur). The Nepali proposed here is drafted for the corrected English ("in Kathmandu and Bhaktapur", "Three locations: Thamel, Gongabu and Gatthaghar (Bhaktapur)", SEO "Three showrooms across the valley"), given in the row note. Decide and change the English first; the Nepali is not written before that. No Nepali for today's four-location English is offered, on purpose.
7. **Terms page** contradicts the rest of the site in two places (payment before processing vs cash on delivery; "Return Policy" vs the Exchange Policy). Drafted faithfully; the owner should fix the English first.
8. **Exchange SEO description** in English is the generic shop line, not about the policy. Better rewritten in English first.
9. **Service summaries** for the two sound-healing services are in the old long voice in English. The Nepali is drafted from the plain facts only. They follow the English if it is rewritten.
10. **Legal text** (Privacy, Terms): a reader with legal sense should check wording such as बौद्धिक सम्पत्ति, दायित्वको सीमा, लागू हुने कानुन.
11. **Exchange page contradicts the FAQ**: the English says orders cannot be cancelled once placed; the FAQ and the order flow allow cancelling until the order ships. Fix the English first.

## Categories (21 rows (fill 10, change 0, keep 11))

| Slug | English | Nepali now | Nepali proposed | Action | Note |
| --- | --- | --- | --- | --- | --- |
| boxes-and-storage | Boxes & Storage | बाकस र भण्डारण | बाकस र भण्डारण | keep |  |
| coconut-items | Coconut Items | नरिवलका सामान | नरिवलका सामान | keep |  |
| dreamcatchers | Dreamcatchers | ड्रिमक्याचर | ड्रिमक्याचर | keep |  |
| furniture | Furniture | फर्निचर | फर्निचर | keep |  |
| hanging-decoration | Hanging Decoration | – | झुन्ड्याउने सजावट | fill | Describes a thing that hangs. One product today. |
| mirrors | Mirrors | ऐना | ऐना | keep |  |
| necklace | Necklace | – | हार | fill | Native word, like औंठी for Rings. The English label is singular; Nepali reads the same either way. |
| seashell-items | Seashell Items | – | सिपीका सामान | fill | Same pattern as the existing नरिवलका सामान (Coconut Items). |
| seashell-lamp-covers | Seashell Lamp Covers | – | सिपीका ल्याम्प कभरहरू | fill | Follows the existing ल्याम्प कभरहरू (Lamp Covers). |
| singing-bowls | Singing Bowls | गायनकटोरा | गायनकटोरा | keep |  |
| table-decor | Table Decor | – | टेबल सजावट | fill |  |
| wall-decor | Wall Decor | – | भित्ता सजावट | fill |  |
| windchimes | Windchimes | – | विन्डचाइम | fill | One word, as already written in ne.json. The legacy FAQ page writes it as two words (विन्ड चाइम). |
| wooden-sculptors | Wooden Sculptors | – | काठका कलाकृति | fill | The English label looks like a slip for Sculptures (spec F-13). The Nepali is drafted for the objects (carved wooden pieces), not for people who sculpt, and reuses the wording already in the site's shop description (काठका कलाकृति). Avoids मूर्ति, which is the Statues category. |
| bracelets | Bracelets | ब्रेसलेट | ब्रेसलेट | keep |  |
| earrings | Earrings | – | कानका गहना | fill | Native phrase. Alternative: इयररिङ (transliterated, like ब्रेसलेट). Reader to choose. |
| rings | Rings | – | औंठी | fill | Already used in ne.json (रत्नका औंठी). |
| lamp-covers | Lamp Covers | ल्याम्प कभरहरू | ल्याम्प कभरहरू | keep |  |
| statues | Statues | मूर्तिहरू | मूर्तिहरू | keep |  |
| wellness | Wellness | सुस्वास्थ्य | सुस्वास्थ्य | keep |  |
| home-and-altar | Home & altar | घर र पूजाकोठा | घर र पूजाकोठा | keep |  |

## Collections (18 rows (fill 10, change 2, keep 6))

SEO titles and descriptions are empty in English for all nine, so there is no Nepali to draft; the storefront builds them.

| Slug | Field | English | Nepali now | Nepali proposed | Action | Note |
| --- | --- | --- | --- | --- | --- | --- |
| ganesha-wooden-statues | titleNe | Ganesha Wooden Statues | – | काठका गणेश | fill | Mirrors the existing काठका बुद्ध (Buddha in Wood). Fits the English too if it is later renamed Ganesha in Wood. |
| ganesha-wooden-statues | subtitleNe | Curated by Shaman Kathmandu | – | शमन काठमाडौंले छानेको | fill | The English subtitle looks like a placeholder; the other eight describe what is inside. If the English changes, redo this one. |
| buddha-in-wood | titleNe | Buddha in Wood | काठका बुद्ध | काठका बुद्ध | keep |  |
| buddha-in-wood | subtitleNe | Carved Buddha figures and heads, from palm-sized to statement pieces. | – | कुँदिएका बुद्ध मूर्ति र शिर, हत्केलामा अट्ने साना वस्तुदेखि ठूला वस्तुसम्म। | fill | "Statement pieces" is written as plain size (ठूला वस्तु). |
| the-furniture-room | titleNe | The Furniture Room | फर्निचर कक्ष | फर्निचर कक्ष | keep |  |
| the-furniture-room | subtitleNe | Chairs, ladders and storage in teak, rope, leather and bamboo. | – | सागौन, डोरी, छाला र बाँसका कुर्सी, भर्याङ र भण्डारणका सामान। | fill |  |
| gem-rings | titleNe | Gem Rings | रत्न औंठी | रत्नका औंठी | change | Changed to match the homepage block heading रत्नका औंठी (ne.json homeSections.magazineC.heading) and the other titles (काठका बुद्ध, काठका जनावर). |
| gem-rings | subtitleNe | Handmade rings set with ruby, spinel, garnet, topaz and fluorite. | – | माणिक, स्पिनेल, गार्नेट, टोपाज र फ्लुराइट जडिएका हातले बनाइएका औंठी। | fill | Stone names as in ne.json homeSections.magazineC.text. |
| walls-and-mirrors | titleNe | Walls and Mirrors | भित्ता र ऐना | भित्ता र ऐना | keep |  |
| walls-and-mirrors | subtitleNe | Folding panels, carved wall art, cowrie medallions and a shell mirror. | – | पट्याउन मिल्ने प्यानल, कुँदिएका भित्ताका कलाकृति, कौडीका गोला सजावट र सिपीको ऐना। | fill | Reader: कौडीका गोला सजावट for cowrie medallions is a plain description; if there is a better shop word, use it. |
| shell-and-light | titleNe | Shell and Light | सिपी र उज्यालो | सिपी र उज्यालो | keep |  |
| shell-and-light | subtitleNe | Capiz and seashell chandeliers, bamboo and rattan lamps, coconut candle holders. | – | क्यापिज र सिपीका झुम्बर, बाँस र बेतका बत्ती, नरिवलका मैनबत्ती स्ट्यान्ड। | fill | झुम्बर for chandelier; alternative च्यान्डेलियर. मैनबत्ती स्ट्यान्ड for candle holder (the everyday word). बेत for rattan, as in ne.json homeSections.magazineB.text. |
| animals-in-wood | titleNe | Animals in Wood | काठका जनावर | काठका जनावर | keep |  |
| animals-in-wood | subtitleNe | Carved rhinos, elephants, cats, owls and other small figures. | – | कुँदिएका गैंडा, हात्ती, बिरालो, लाटोकोसेरो र अन्य साना आकृति। | fill | लाटोकोसेरो for owl (उल्लू also means fool). |
| sound | titleNe | Sound | ध्वनि | ध्वनि | keep |  |
| sound | subtitleNe | Hand-tuned singing bowls and bamboo and shell wind chimes. | – | हातले ट्युन गरिएका गायनकटोरा, र बाँस तथा सिपीका विन्डचाइम। | fill |  |
| gifts-under-npr-3000 | titleNe | Gifts under NPR 3,000 | रु. ३,००० मुनिका उपहार | रु. ३,००० भन्दा कमका उपहार | change | Same wording as the homepage heading (ne.json homeSections.gifts). मुनिका is literary and reads oddly next to a price. |
| gifts-under-npr-3000 | subtitleNe | Small pieces that are easy to give: jewellery, figures, chimes and table objects. | – | उपहार दिन सजिला साना वस्तु: गहना, आकृति, विन्डचाइम र टेबलका सामान। | fill |  |

## Services (9 rows (fill 0, change 6, keep 3))

Names are drafted for what the services will be called after D-109 (Tibetan Bowl Therapy, Private Sound Healing, Stupa Sound Healing). **D-109 is not applied yet**: today the live names are "Sound Healing Session (Private)" and "Sound Healing (Stupa)", and their current Nepali names stay correct until the rename is made. SEO titles and descriptions are empty in English, so nothing to translate. The "What to expect" text (`whatToExpectNe`) was not reviewed.

| Slug | Field | English | Nepali now | Nepali proposed | Action | Note |
| --- | --- | --- | --- | --- | --- | --- |
| tibetan-bowl-therapy | nameNe | Tibetan Bowl Therapy | तिब्बती बाउल थेरापी | तिब्बती गायनकटोरा थेरापी | change | Name is unchanged by D-109. The Nepali moves from बाउल to गायनकटोरा, the word the whole site uses for singing bowl (category, shop text, and the /energy meta description already says तिब्बती गायनकटोरा थेरापी). Reader to confirm. |
| tibetan-bowl-therapy | durationNe | 60 min | ६० मिनेट | ६० मिनेट | keep |  |
| tibetan-bowl-therapy | summaryNe | A one-hour sound bath layered with hand-hammered Tibetan bowls, tingsha, and a long, slow drone. | हातले घनाइएका तिब्बती बाउल, टिङ्सा, र लामो-बिस्तारो ध्वनिको तहसहितको एक घण्टाको साउन्ड बाथ। | हातले ठोकेर बनाइएका तिब्बती गायनकटोरा, टिङ्सा र लामो, बिस्तारो गुञ्जनसहितको एक घण्टाको साउन्ड बाथ। | change | Current reads as word for word (तहसहितको, hyphenated लामो-बिस्तारो). घनाइएका is not a word people use for hammering. |
| sound-healing-session-private | nameNe | Private Sound Healing | साउन्ड हिलिङ सेसन (व्यक्तिगत) | निजी साउन्ड हिलिङ | change | Drafted for the D-109 name; the live English name today is "Sound Healing Session (Private)". निजी (not व्यक्तिगत) because the homepage line already says निजी रूपमा. The current English name's Nepali stays valid until the rename is applied. |
| sound-healing-session-private | durationNe | 45 mins | ४५ मिनेट | ४५ मिनेट | keep |  |
| sound-healing-session-private | summaryNe | Experience a deeply personal and restorative journey with the Private Sound Healing Session at Shaman Kathmandu. This one-on-one session is fully tailored to your energy, intention, and emotional needs — guiding you into a state of deep relaxation through the healing vibrations of Himalayan singing bowls and therapeutic sound frequencies. ⏎ Unlike group sessions, this private experience allows complete focus on your inner world. The sound therapy works gently to release stress, calm the nervous system, and restore emotional and energetic balance. Whether you seek clarity, grounding, emotional release, better sleep, or simply quiet stillness, the session is designed intuitively around you. ⏎ Held in a peaceful, distraction-free setting in Kathmandu, this is a safe space to slow down, breathe, and reconnect with yourself on a deeper level. ⏎ Session Timings (Daily Availability): ⏎ • Morning Private Session: 10:15 AM – 11:00 AM ⏎ • Evening Private Session: 5:15 PM – 6:00 PM | व्यक्तिगत साउन्ड हिलिङ सेसनमार्फत गहिरो, आत्मीय र पुनर्स्थापनात्मक अनुभव लिनुहोस्। | तपाईंका लागि मात्र हुने निजी साउन्ड हिलिङ सेसन। हिमाली गायनकटोरा र ध्वनिको प्रयोग हुन्छ, र सेसन तपाईंको उद्देश्य र आवश्यकता अनुसार चल्छ। काठमाडौंको शान्त ठाउँमा हुन्छ। ⏎ समय (हरेक दिन): बिहान १०:१५ देखि ११:०० बजेसम्म, साँझ ५:१५ देखि ६:०० बजेसम्म। | change | Written from the facts in the long English summary (one-to-one, tailored to your intention, Himalayan bowls, quiet place in Kathmandu, the two daily times). It leaves out the claims (restorative, deeper level, safe space), as the brand voice asks. The English summary is long and in the old voice; if it is rewritten, this follows it. The full English is in the English column. Current Nepali is one sentence and keeps आत्मीय/पुनर्स्थापनात्मक, which promise more than the page can. |
| sound-healing-stupa | nameNe | Stupa Sound Healing | साउन्ड हिलिङ (स्तूप) | स्तूप साउन्ड हिलिङ | change | Drafted for the D-109 name; the live English name today is "Sound Healing (Stupa)". The current Nepali name stays valid until the rename is applied. |
| sound-healing-stupa | durationNe | 60 min | ६० मिनेट | ६० मिनेट | keep |  |
| sound-healing-stupa | summaryNe | Experience a deeply grounding and spiritual Private Sound Healing Session at the Stupa with Shaman Kathmandu. Set against the sacred energy of a stupa, this one-on-one sound journey blends Himalayan singing bowls, healing frequencies, and mindful silence to create a powerful space for inner stillness and transformation. ⏎ Held in a naturally charged spiritual environment, this session goes beyond relaxation — it becomes a meditative ritual. The vibration of the bowls combined with the presence of the stupa helps calm the nervous system, release emotional tension, and bring the mind into deep awareness and clarity. ⏎ Each session is intuitively guided based on your energy and intention. Whether you are seeking emotional release, grounding, spiritual connection, or mental clarity, the experience is designed to support your inner alignment in a sacred outdoor setting. | स्तूपमा गहिरो आध्यात्मिक र स्थिर अनुभव दिने व्यक्तिगत साउन्ड हिलिङ सेसन। | स्तूपको खुला ठाउँमा हुने एक-एकको साउन्ड हिलिङ सेसन। हिमाली गायनकटोरा, ध्वनि र मौनता प्रयोग हुन्छ, र सेसन तपाईंको ऊर्जा र उद्देश्य हेरेर चल्छ। | change | Same approach as the private session: facts only. Current Nepali promises an experience (गहिरो आध्यात्मिक र स्थिर). The English also says the stupa calms the nervous system and releases tension; not carried over. The outdoor setting is carried over (खुला ठाउँमा). |

## Pages (12 rows (fill 12, change 0, keep 0))

Short fields first, then each body with the English and the proposed Nepali one under the other. Body markup is the same as the English.

| Page | Field | English | Nepali now | Nepali proposed | Note |
| --- | --- | --- | --- | --- | --- |
| about | seoTitleNe | About — Shaman Kathmandu | – | हाम्रोबारे — शमन काठमाडौं |  |
| about | seoDescriptionNe | Curated in Kathmandu. From the world. For the world. Four showrooms across the valley. | – | काठमाडौंमा छानिएको। संसारभरबाट। संसारका लागि। उपत्यकाभरि तीन शोरुम। | DRAFTED FOR THE D-103 ENGLISH: the live English says "Four showrooms across the valley"; the Nepali says तीन शोरुम, for "Three showrooms across the valley". Write it only when the English is changed to three. |
| exchange | titleNe | Exchange Policy | – | साटफेर नीति | Same wording as the FAQ category (फिर्ता र साटफेर) and the footer link (changed from साट्ने नीति in this commit). |
| exchange | seoDescriptionNe | Shaman Kathmandu offers handcrafted lifestyle and wellness products inspired by nature, culture, and conscious living in Nepal. | – | शमन काठमाडौंले नेपालको प्रकृति, संस्कृति र सचेत जीवनबाट प्रेरित हस्तनिर्मित जीवनशैली तथा वेलनेस सामान प्रस्तुत गर्छ। | The English description is the generic shop line, not about the exchange policy, and uses wording the brand voice avoids. Better to rewrite the English (what the page says, in one sentence) and translate that. The Nepali here is only a faithful draft of what is live. |
| privacy | seoTitleNe | Privacy Policy — Shaman Kathmandu | – | गोपनीयता नीति — शमन काठमाडौं |  |
| privacy | seoDescriptionNe | How Shaman Kathmandu collects, uses, and protects your personal information. | – | शमन काठमाडौंले तपाईंको व्यक्तिगत जानकारी कसरी संकलन, प्रयोग र सुरक्षित गर्छ। |  |
| terms | seoTitleNe | Terms and Conditions — Shaman Kathmandu | – | सर्त तथा नियमहरू — शमन काठमाडौं |  |
| terms | seoDescriptionNe | Terms governing the use of the Shaman Kathmandu website, products, and services. | – | शमन काठमाडौंको वेबसाइट, उत्पादन र सेवाको प्रयोगमा लागू हुने सर्त तथा नियम। |  |

### Page `about`: body

Note: DRAFTED FOR THE D-103 ENGLISH, not for the live English. D-103 says Jhamsikhel is closed (three showrooms: Thamel and Gongabu in Kathmandu, Gatthaghar in Bhaktapur). The live English still says Kathmandu and Lalitpur and four locations. The Nepali is drafted for this corrected English: 'Shaman Kathmandu is a small showroom group in Kathmandu and Bhaktapur. [...] Three locations: Thamel, Gongabu and Gatthaghar (Bhaktapur). WhatsApp the showroom that's closest — most enquiries are answered the same day.' Do not write this Nepali until the English says the same (owner text batch, D-103); a Nepali that follows today's English would repeat the wrong place and the closed showroom, so none is offered. If the owner wants no fixed count in the body, use 'स्थान:' instead of 'तीन स्थान:'. Element names are the live ones (बिरुवा, पानी, हावा).

English (live):

```markdown
Shaman Kathmandu is a small showroom group in Kathmandu and Lalitpur. We curate objects and services around six elements — Metal, Earth, Wood, Plant, Water, Air.

We source where we can; we make where we can't. We try to keep the chain short and the prices honest.

Four locations: Thamel, Jhamsikhel, Gongabu, and Gatthaghar (Bhaktapur). WhatsApp the showroom that's closest — most enquiries are answered the same day.
```

Nepali (proposed):

```markdown
शमन काठमाडौं काठमाडौं र भक्तपुरमा रहेको शोरुमहरूको एउटा सानो समूह हो। हामी धातु, पृथ्वी, काठ, बिरुवा, पानी र हावा — यी छ तत्वका वरिपरि सामान र सेवा छानेर राख्छौं।

जहाँ सकिन्छ त्यहाँबाट ल्याउँछौं, जहाँ सकिँदैन आफैं बनाउँछौं। सामान तपाईंसम्म पुग्ने बाटो छोटो र मूल्य इमानदार राख्ने प्रयास गर्छौं।

तीन स्थान: ठमेल, गोंगबु र गठ्ठाघर (भक्तपुर)। सबैभन्दा नजिकको शोरुमलाई WhatsApp गर्नुहोस् — धेरैजसो सोधपुछको जवाफ सोही दिन दिन्छौं।
```

### Page `exchange`: body

Note: Same structure and markup as the English. In the English the section titles are plain lines, not ## headings, so they render as ordinary paragraphs; the Nepali copies that. Recommend ## headings in both. The English has double spaces and a stray hidden character after the brand name ("Shaman Kathmandu￼"); the Nepali does not carry them. The English mixes "customers" and "we"; the Nepali speaks to तपाईं where the English addresses the customer. Policy wording (3 days, 72 hours, store credit) is unchanged. CONFLICT FOR THE OWNER: the first line says orders cannot be cancelled once placed (translated faithfully: अर्डर रद्द गर्दैनौं), but the live FAQ (page faq-legacy) says an order can be cancelled until it has shipped, and the order flow allows that. Decide which is true and fix the English first; then this line follows.

English (live):

```markdown
At  Shaman Kathmandu, all purchases are final. We do not offer returns, refunds, or cancellations once an order is placed.

Damaged Product Exchange

An exchange will only be provided if:

* The product received is physically damaged during delivery.
* The damage is reported within 3 days (72 hours) of delivery.
* The damage is verified by our team through clear photo/video evidence.

Required for Verification

Customers must provide:

* Order number
* Clear photos/videos of:
    * Damaged product
    * Original packaging
    * Shipping label/invoice

Failure to provide sufficient proof may result in rejection of the exchange request.

Non-Eligible Cases

Exchanges are generally not accepted for:

* Change of mind
* Incorrect size selection by customer
* Minor color or texture variations
* Normal wear and tear
* Damage caused after delivery
* Requests made after 3 days of delivery

In rare exceptional cases, exchanges may be considered solely at the discretion of the  Shaman Kathmandu￼ team.

Exchange Approval

* Exchanges are processed only after verification and approval by our team.
* Approved exchanges are subject to product availability.
* If the same item is unavailable, an alternative product or store credit may be offered at our discretion.

By purchasing from  Shaman Kathmandu, customers agree to this policy.
```

Nepali (proposed):

```markdown
शमन काठमाडौंबाट गरिएका सबै खरिद अन्तिम हुन्। अर्डर गरिसकेपछि हामी सामान फिर्ता, रकम फिर्ता वा अर्डर रद्द गर्दैनौं।

क्षति भएको सामानको साटफेर

साटफेर यी सबै अवस्था मिलेमा मात्र गरिन्छ:

* डेलिभरीको क्रममा सामान भौतिक रूपमा क्षतिग्रस्त भएको छ।
* डेलिभरी भएको ३ दिन (७२ घण्टा) भित्र क्षतिबारे जानकारी दिइएको छ।
* स्पष्ट फोटो वा भिडियो प्रमाणबाट हाम्रो टोलीले क्षति पुष्टि गरेको छ।

पुष्टिका लागि चाहिने कुरा

तपाईंले यी दिनुपर्छ:

* अर्डर नम्बर
* यी कुराको स्पष्ट फोटो वा भिडियो:
    * क्षति भएको सामान
    * मूल प्याकेजिङ
    * ढुवानी लेबल वा इन्भ्वाइस

पर्याप्त प्रमाण नदिएमा साटफेरको अनुरोध अस्वीकार हुन सक्छ।

साटफेर नहुने अवस्था

सामान्यतया यी अवस्थामा साटफेर स्वीकार गरिँदैन:

* मन परिवर्तन भएमा
* साइज गलत छानेमा
* रङ वा बनावटमा सानो फरक भएमा
* सामान्य प्रयोगले हुने घिसाइ
* डेलिभरीपछि भएको क्षति
* डेलिभरी भएको ३ दिनपछि गरिएको अनुरोध

कहिलेकाहीँ विशेष अवस्थामा मात्र, शमन काठमाडौं टोलीको विवेकमा साटफेरबारे विचार गरिन सक्छ।

साटफेरको स्वीकृति

* साटफेर हाम्रो टोलीले पुष्टि र स्वीकृत गरेपछि मात्र प्रक्रिया गरिन्छ।
* स्वीकृत साटफेर सामानको उपलब्धतामा भर पर्छ।
* उही सामान उपलब्ध नभए हाम्रो विवेकअनुसार अर्को सामान वा स्टोर क्रेडिट प्रस्ताव गरिन सक्छ।

शमन काठमाडौंबाट खरिद गरेर तपाईं यो नीतिमा सहमत हुनुहुन्छ।
```

### Page `privacy`: body

Note: Same headings and bullets as the English, in the same order. Legal wording: the owner or a Nepali reader with legal sense should read it before it is written.

English (live):

```markdown
At Shaman Kathmandu, we respect your privacy and are committed to protecting your personal information.

## Information We Collect

When you use our website, we may collect:

- Name
- Email address
- Phone number
- Billing and shipping address
- Payment information (processed securely by payment providers)
- Website usage data such as IP address, browser type, and pages visited

## How We Use Your Information

We use your information to:

- Process orders and payments
- Deliver products
- Provide customer support
- Improve our website and services
- Send updates or promotions (if you choose to receive them)
- Prevent fraud and comply with legal requirements

## Sharing Your Information

We do not sell your personal information.

We may share information only with trusted third parties such as:

- Payment providers
- Delivery companies
- Website service providers
- Authorities when required by law

## Cookies

We may use cookies to improve your browsing experience and understand website traffic. You can disable cookies in your browser settings.

## Data Security

We take reasonable steps to protect your information, but no online system is completely secure.

## Your Rights

You may request to access, update, or delete your personal information by contacting us.

## Changes to This Policy

We may update this Privacy Policy from time to time. Changes will be posted on this page.

## Contact Us

Shaman Kathmandu
Email: shamankathmandu@gmail.com
Kathmandu, Nepal
```

Nepali (proposed):

```markdown
शमन काठमाडौंमा हामी तपाईंको गोपनीयताको सम्मान गर्छौं र तपाईंको व्यक्तिगत जानकारी जोगाउन प्रतिबद्ध छौं।

## हामीले संकलन गर्ने जानकारी

हाम्रो वेबसाइट प्रयोग गर्दा हामीले यी जानकारी संकलन गर्न सक्छौं:

- नाम
- इमेल ठेगाना
- फोन नम्बर
- बिलिङ र ढुवानी ठेगाना
- भुक्तानी जानकारी (भुक्तानी प्रदायकहरूले सुरक्षित रूपमा प्रशोधन गर्छन्)
- वेबसाइट प्रयोगको तथ्याङ्क, जस्तै IP ठेगाना, ब्राउजरको प्रकार र हेरिएका पृष्ठ

## हामी तपाईंको जानकारी कसरी प्रयोग गर्छौं

हामी तपाईंको जानकारी यी काममा प्रयोग गर्छौं:

- अर्डर र भुक्तानी प्रशोधन गर्न
- सामान डेलिभरी गर्न
- ग्राहक सहयोग दिन
- हाम्रो वेबसाइट र सेवा सुधार गर्न
- अपडेट वा प्रस्ताव पठाउन (तपाईंले पाउन रोजेको खण्डमा)
- ठगी रोक्न र कानुनी आवश्यकता पूरा गर्न

## तपाईंको जानकारी साझा गर्ने तरिका

हामी तपाईंको व्यक्तिगत जानकारी बेच्दैनौं।

हामी जानकारी विश्वासिला तेस्रो पक्षसँग मात्र साझा गर्न सक्छौं, जस्तै:

- भुक्तानी प्रदायकहरू
- डेलिभरी कम्पनीहरू
- वेबसाइट सेवा प्रदायकहरू
- कानुनले माग गरेको अवस्थामा सरकारी निकाय

## कुकीज

ब्राउजिङ अनुभव सुधार्न र वेबसाइटमा कति मानिस आउँछन् बुझ्न हामी कुकीज प्रयोग गर्न सक्छौं। तपाईं आफ्नो ब्राउजरको सेटिङमा कुकीज बन्द गर्न सक्नुहुन्छ।

## डेटा सुरक्षा

तपाईंको जानकारी जोगाउन हामी उचित कदम चाल्छौं, तर कुनै पनि अनलाइन प्रणाली पूर्ण रूपमा सुरक्षित हुँदैन।

## तपाईंका अधिकार

हामीलाई सम्पर्क गरेर तपाईं आफ्नो व्यक्तिगत जानकारी हेर्न, अद्यावधिक गर्न वा हटाउन अनुरोध गर्न सक्नुहुन्छ।

## यो नीतिमा परिवर्तन

हामी समय-समयमा यो गोपनीयता नीति अद्यावधिक गर्न सक्छौं। परिवर्तन यही पृष्ठमा राखिनेछ।

## सम्पर्क

शमन काठमाडौं
इमेल: shamankathmandu@gmail.com
काठमाडौं, नेपाल
```

### Page `terms`: body

Note: Follows the English faithfully, including two points that conflict with the rest of the site and are for the owner, not the translator: (1) "All payments must be completed before orders are processed" while cash on delivery is offered at checkout (FAQ and ne.json say so); (2) "subject to our Return Policy" while the site's policy is the Exchange Policy (all sales final). Fix the English first and the Nepali follows. Legal wording: a Nepali reader with legal sense should read it.

English (live):

```markdown
Welcome to Shaman Kathmandu. By using our website, you agree to these Terms and Conditions.

## Use of Website

You agree to use this website only for lawful purposes and in a way that does not harm the website, business, or other users.

## Products and Orders

- All products are subject to availability.
- We reserve the right to refuse or cancel any order.
- Prices may change at any time without notice.
- We try to ensure product descriptions and images are accurate, but slight differences may occur.

## Payments

All payments must be completed before orders are processed. Payments are handled securely through trusted payment providers.

## Shipping

Delivery times may vary depending on location and courier services. We are not responsible for delays caused by third-party shipping providers.

## Returns and Refunds

Returns and refunds are subject to our Return Policy. Please contact us if there is any issue with your order.

## Intellectual Property

All content on this website, including logos, images, text, and designs, belongs to Shaman Kathmandu unless stated otherwise. You may not copy, use, or reproduce it without permission.

## User Conduct

You agree not to:

- Use the website for illegal activity
- Attempt to damage or hack the website
- Submit false information
- Misuse our content or services

## Limitation of Liability

We are not liable for any indirect, accidental, or consequential damages arising from the use of this website or our products, to the extent allowed by law.

## Changes to Terms

We may update these Terms and Conditions at any time. Changes will be posted on this page.

## Governing Law

These Terms are governed by the laws of Nepal.

## Contact Us

Shaman Kathmandu
Email: shamankathmandu@gmail.com
Kathmandu, Nepal
```

Nepali (proposed):

```markdown
शमन काठमाडौंमा स्वागत छ। हाम्रो वेबसाइट प्रयोग गरेर तपाईं यी सर्त तथा नियममा सहमत हुनुहुन्छ।

## वेबसाइटको प्रयोग

तपाईं यो वेबसाइट कानुनसम्मत उद्देश्यका लागि मात्र, र वेबसाइट, व्यवसाय वा अन्य प्रयोगकर्तालाई हानि नपुग्ने गरी प्रयोग गर्न सहमत हुनुहुन्छ।

## उत्पादन र अर्डर

- सबै उत्पादन उपलब्धतामा भर पर्छन्।
- कुनै पनि अर्डर अस्वीकार वा रद्द गर्ने अधिकार हामीसँग सुरक्षित छ।
- मूल्य पूर्वसूचना बिना जुनसुकै बेला परिवर्तन हुन सक्छ।
- उत्पादनको विवरण र तस्बिर सही राख्ने प्रयास हामी गर्छौं, तर सानो फरक हुन सक्छ।

## भुक्तानी

अर्डर प्रशोधन हुनुअघि सबै भुक्तानी पूरा हुनुपर्छ। भुक्तानी विश्वासिला भुक्तानी प्रदायकहरूमार्फत सुरक्षित रूपमा गरिन्छ।

## ढुवानी

डेलिभरीको समय स्थान र कुरियर सेवाअनुसार फरक पर्न सक्छ। तेस्रो पक्षका ढुवानी सेवा प्रदायकका कारण हुने ढिलाइको जिम्मा हामी लिँदैनौं।

## फिर्ता र रकम फिर्ता

फिर्ता र रकम फिर्ता हाम्रो फिर्ता नीतिअनुसार हुन्छ। अर्डरमा कुनै समस्या भए हामीलाई सम्पर्क गर्नुहोस्।

## बौद्धिक सम्पत्ति

यो वेबसाइटका लोगो, तस्बिर, पाठ र डिजाइनसहितका सबै सामग्री अन्यथा उल्लेख नगरिएसम्म शमन काठमाडौंकै हुन्। अनुमतिबिना तपाईंले यिनको प्रतिलिपि, प्रयोग वा पुनःप्रकाशन गर्न पाउनुहुन्न।

## प्रयोगकर्ताको आचरण

तपाईं यी काम नगर्न सहमत हुनुहुन्छ:

- वेबसाइटलाई गैरकानुनी काममा प्रयोग गर्ने
- वेबसाइट बिगार्न वा ह्याक गर्न खोज्ने
- झुटा जानकारी बुझाउने
- हाम्रो सामग्री वा सेवाको दुरुपयोग गर्ने

## दायित्वको सीमा

कानुनले अनुमति दिएको हदसम्म, यो वेबसाइट वा हाम्रा उत्पादनको प्रयोगबाट हुने कुनै अप्रत्यक्ष, आकस्मिक वा परिणामस्वरूप हुने क्षतिको जिम्मा हामी लिँदैनौं।

## सर्तमा परिवर्तन

हामी यी सर्त तथा नियम जुनसुकै बेला अद्यावधिक गर्न सक्छौं। परिवर्तन यही पृष्ठमा राखिनेछ।

## लागू हुने कानुन

यी सर्त नेपालको कानुनअनुसार चल्छन्।

## सम्पर्क

शमन काठमाडौं
इमेल: shamankathmandu@gmail.com
काठमाडौं, नेपाल
```

## Showrooms, extra (8 rows (fill 8, change 0, keep 0))

Not in the brief, but empty today. D-103 says showrooms come from the CMS, so these are the names the Nepali page will show.

| Key | Field | English | Nepali proposed | Note |
| --- | --- | --- | --- | --- |
| thamel | nameNe | Thamel | ठमेल |  |
| thamel | addressNe | Sherbhawan, Thamel, Kathmandu 44600 | शेरभवन, ठमेल, काठमाडौं ४४६०० | The owner moved the English address from Mandala Street to Sherbhawan (D-123, 5 Dec 2026). The Nepali spelling शेरभवन is a transliteration: the reader should check it. |
| gongabu | nameNe | Gongabu | गोंगबु |  |
| gongabu | addressNe | Ghalepul, Gongabu, Kathmandu 44600 | घलेपुल, गोंगबु, काठमाडौं ४४६०० |  |
| jhamsikhel | nameNe | Jhamsikhel | झम्सिखेल | Closed per D-103 and to be unpublished; drafted so the row is not left empty. |
| jhamsikhel | addressNe | Ruby's Collection, Jhamsikhel, Lalitpur 44700 | रुबीज कलेक्सन, झम्सिखेल, ललितपुर ४४७०० | Same note as the name. |
| gatthaghar | nameNe | Gatthaghar, Bhaktapur | गठ्ठाघर, भक्तपुर |  |
| gatthaghar | addressNe | Bling Bling Homes, Gatthaghar, Bhaktapur 44800 | ब्लिङ ब्लिङ होम्स, गठ्ठाघर, भक्तपुर ४४८०० |  |

## Found outside this batch (live Nepali that already exists, not changed)

- **Page `faq-legacy` (complete, not touched).** Its Nepali uses different words from the rest of the site: तिब्बती बाउल थेरापी (site: गायनकटोरा), विन्ड चाइम (ne.json: विन्डचाइम), तत्त्व (ne.json and the element names: तत्व), and the element list वनस्पति, जल र वायु while the live element names are बिरुवा, पानी and हावा. It also says चार शोरुम (D-103). Worth one small edit when the FAQ is next opened.
- **Not covered by this batch:** 194 products (wait for D-87), 10 blog posts, 1 blog category, 1 announcement, service "What to expect" text, product image alt text.
