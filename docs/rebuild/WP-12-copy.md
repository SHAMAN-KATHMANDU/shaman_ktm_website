Approved by the owner on 2026-12-05 (decision page C-8), English and Nepali. Later owner change: product search descriptions no longer end with the city (R7-2, D-120).

# WP-12 copy drafts for the owner

Applied in code as defaults (the pages read them from `lib/i18n/messages/en.json` and `ne.json`), so they can be reverted in one commit. **Draft: the owner approves the English, and a Nepali reader approves the Nepali (D-111).** Rule: brand voice 9.11, title 60 characters at most, description 155 at most; no showroom name and no showroom count in any of them (D-103), because the showrooms come from the CMS.

Product, story and CMS-page titles and descriptions are not in this list: they are built from the listing itself (`Name | Shaman Kathmandu`, and the opening line plus the material, no city: D-120) and use the Nepali fields when they exist.

## English

| Page | Field | Before | After | Length |
|---|---|---|---|---|
| home | title | Shaman Kathmandu \| Handicraft & Wellness Store in Kathmandu, Nepal (66) | Shaman Kathmandu \| Handicrafts and Sound Healing | 48 |
| home | description | Handmade Nepali handicrafts, Tibetan singing bowls, crystal jewellery and wood carvings. Visit our stores in Thamel, Gongabu and Bhaktapur, or book sound healing. (162) | Nepali handicrafts, Tibetan singing bowls, crystal jewellery and wood carvings from Kathmandu. Visit a showroom or book sound healing. | 134 |
| products | title | Shop Nepali Handicrafts, Singing Bowls & Jewellery \| Shaman Kathmandu (69) | Nepali Handicrafts and Singing Bowls \| Shaman Kathmandu | 55 |
| products | description | Browse handicrafts from Kathmandu: Tibetan singing bowls, crystal bracelets, rings, statues, dreamcatchers, wood carvings and home décor. Shop online or in our stores. (167) | Tibetan singing bowls, crystal jewellery, statues, dreamcatchers, wood carvings and home décor from Kathmandu. Shop online or visit a showroom. | 143 |
| category | description | Shop handcrafted {name} at Shaman Kathmandu — curated in Kathmandu, delivered across Nepal. See them in person at our showrooms in Thamel, Gongabu and Bhaktapur. (161) | Shop {name} curated in Kathmandu and delivered across Nepal. See them in person at a showroom. | 94 |
| energy | title | Sound Healing & Singing Bowl Therapy in Kathmandu \| Shaman Kathmandu (68) | Sound Healing in Kathmandu \| Shaman Kathmandu | 45 |
| energy | description | Private sound healing, Tibetan singing bowl therapy and stupa sound baths in Kathmandu. A calm wellness session in the heart of the city, booked over WhatsApp. (159) | Private sound healing, Tibetan singing bowl therapy and stupa sound baths in Kathmandu. A calm session, booked over WhatsApp. | 125 |
| stories | title | Stories on Nepali Craft, Crystals & Wellness \| Shaman Kathmandu (63) | Stories on Nepali Craft and Wellness \| Shaman Kathmandu | 55 |
| bundles | title | Gift Sets & Curated Bundles from Kathmandu \| Shaman Kathmandu (61) | Gift Sets from Kathmandu \| Shaman Kathmandu | 43 |
| wholesale | title | Wholesale Nepali Handicrafts & Singing Bowls \| Shaman Kathmandu (63) | Wholesale Nepali Handicrafts \| Shaman Kathmandu | 47 |
| contact | title | Our Stores in Kathmandu & Bhaktapur \| Shaman Kathmandu (54) | Showrooms and Contact \| Shaman Kathmandu | 40 |
| contact | description | Visit Shaman Kathmandu in Thamel, Gongabu and Bhaktapur for handicrafts, singing bowls and jewellery, or message us on WhatsApp. (128) | Visit a Shaman Kathmandu showroom for handicrafts, singing bowls and jewellery, or message us on WhatsApp. | 106 |
| faq | title | FAQ — Ordering, Delivery, Showrooms & Singing Bowls \| Shaman Kathmandu (70) | FAQ: Ordering, Delivery, Showrooms \| Shaman Kathmandu | 53 |
| faq | description | Answers on ordering online, cash on delivery, delivery in Kathmandu and across Nepal, international shipping, exchanges, our three showrooms, singing bowls and sound healing. (174) | Answers on ordering online, cash on delivery, delivery across Nepal, international shipping, exchanges, our showrooms, singing bowls and sound healing. | 151 |

## Nepali

| Page | Field | Before | After | Length |
|---|---|---|---|---|
| home | description | हातले बनाइएका नेपाली हस्तकला, तिब्बती गायनकटोरा, क्रिस्टल गहना र काठका मूर्ति। ठमेल, गोंगबु र भक्तपुरका हाम्रा पसलमा आउनुहोस् वा साउन्ड हिलिङ बुक गर्नुहोस्। (156) | नेपाली हस्तकला, तिब्बती गायनकटोरा, क्रिस्टल गहना र काठका मूर्ति, काठमाडौंबाट। शोरुममा आउनुहोस् वा साउन्ड हिलिङ बुक गर्नुहोस्। | 125 |
| category | description | शमन काठमाडौंमा हस्तनिर्मित {name} किन्नुहोस् — काठमाडौंमा छानिएका, नेपालभर डेलिभरी। ठमेल, गोंगबु र भक्तपुरका हाम्रा शोरुममा आफैं हेर्नुहोस्। (140) | काठमाडौंमा छानिएका {name} किन्नुहोस्, नेपालभर डेलिभरी। शोरुममा आफैं हेर्नुहोस्। | 79 |
| home | title | शमन काठमाडौं \| काठमाडौंको हस्तकला र वेलनेस पसल (46) | शमन काठमाडौं \| हस्तकला र साउन्ड हिलिङ | 37 |
| products | title | नेपाली हस्तकला, गायनकटोरा र गहना किन्नुहोस् \| शमन काठमाडौं (58) | नेपाली हस्तकला र गायनकटोरा \| शमन काठमाडौं | 41 |
| energy | title | काठमाडौंमा साउन्ड हिलिङ र गायनकटोरा थेरापी \| शमन काठमाडौं (57) | काठमाडौंमा साउन्ड हिलिङ \| शमन काठमाडौं | 38 |
| stories | title | नेपाली हस्तकला, क्रिस्टल र वेलनेसका कथाहरू \| शमन काठमाडौं (57) | नेपाली हस्तकला र वेलनेसका कथाहरू \| शमन काठमाडौं | 47 |
| bundles | title | काठमाडौंबाट उपहार सेट र बन्डलहरू \| शमन काठमाडौं (47) | काठमाडौंबाट उपहार सेट \| शमन काठमाडौं | 36 |
| wholesale | title | नेपाली हस्तकला र गायनकटोराको होलसेल \| शमन काठमाडौं (50) | नेपाली हस्तकलाको होलसेल \| शमन काठमाडौं | 38 |
| products | description | काठमाडौंबाट हस्तकला: तिब्बती गायनकटोरा, क्रिस्टल ब्रेसलेट, औंठी, मूर्ति, ड्रिमक्याचर, काठका कलाकृति र घर सजावट। अनलाइन वा हाम्रा पसलमा किन्नुहोस्। | तिब्बती गायनकटोरा, क्रिस्टल गहना, मूर्ति, ड्रिमक्याचर, काठका कलाकृति र घर सजावट, काठमाडौंबाट। अनलाइन किन्नुहोस् वा शोरुममा आउनुहोस्। | 132 |
| energy | description | काठमाडौंमा व्यक्तिगत साउन्ड हिलिङ, तिब्बती गायनकटोरा थेरापी र स्तूपमा साउन्ड बाथ। सहरको बीचमा शान्त वेलनेस सत्र, WhatsApp मार्फत बुक गर्नुहोस्। | काठमाडौंमा व्यक्तिगत साउन्ड हिलिङ, तिब्बती गायनकटोरा थेरापी र स्तूपमा साउन्ड बाथ। शान्त सत्र, WhatsApp मार्फत बुक गर्नुहोस्। | 124 |
| contact | title | काठमाडौं र भक्तपुरमा हाम्रा पसलहरू \| शमन काठमाडौं (49) | शोरुम र सम्पर्क \| शमन काठमाडौं | 30 |
| contact | description | हस्तकला, गायनकटोरा र गहनाका लागि ठमेल, गोंगबु र भक्तपुरमा शमन काठमाडौं आउनुहोस्, वा WhatsApp मा सन्देश पठाउनुहोस्। (114) | हस्तकला, गायनकटोरा र गहनाका लागि शमन काठमाडौंको शोरुममा आउनुहोस्, वा WhatsApp मा सन्देश पठाउनुहोस्। | 99 |
| faq | title | प्रश्नोत्तर — अर्डर, डेलिभरी, शोरुम र गायनकटोरा \| शमन काठमाडौं (62) | प्रश्नोत्तर: अर्डर, डेलिभरी, शोरुम \| शमन काठमाडौं | 49 |
| faq | description | अनलाइन अर्डर, क्यास अन डेलिभरी, काठमाडौं र नेपालभर डेलिभरी, विदेश ढुवानी, साटफेर, हाम्रा तीन शोरुम, गायनकटोरा र साउन्ड हिलिङबारे जवाफहरू। (137) | अनलाइन अर्डर, क्यास अन डेलिभरी, नेपालभर डेलिभरी, विदेश ढुवानी, साटफेर, हाम्रा शोरुम, गायनकटोरा र साउन्ड हिलिङबारे जवाफहरू। | 122 |

## Not changed, for the owner to decide

- English `seo.service.title` and `seo.search.title` already fit.
- The CMS holds its own SEO fields for pages and a few posts (for example the live About page says "Four showrooms across the valley", and the FAQ description says "our four showrooms"). Those are CMS text, part of the D-103 text batch.
