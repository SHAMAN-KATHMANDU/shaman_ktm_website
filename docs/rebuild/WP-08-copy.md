# WP-08 copy (drafts for the owner)

New customer-facing text on the material pages and the /nature page. Every line rests on facts already on the listings or on the brand voice guide (section 6, elements); none names a maker, an origin, an age or an hour. The code uses the English and Nepali below as defaults (`lib/i18n/messages`, keys `filters.materialLines.*`, `filters.aboutElements`, `nature.*`). The owner approves before merge; the Nepali goes to the D-111 reader batch.

| Where it shows | English | Nepali | Rests on |
|---|---|---|---|
| Material page, Wood | Statues, furniture, wall panels and small pieces in solid wood. Grain and tone vary from piece to piece. | ठोस काठका मूर्ति, फर्निचर, पर्खालका प्यानल र साना सामान। काठको रेसा र रङ हरेक सामानमा फरक हुन्छ। | 121 wood pieces: statues, chairs, panels, earrings; brand voice 3.5 ("grain, tone and finish vary") |
| Material page, Brass and metal | Rings, necklaces and home pieces in brass and other metal, polished or brushed. | पित्तल र अन्य धातुका औंठी, हार र घरका सामान, पालिस गरिएका वा ब्रस गरिएका। | 60 brass rings and necklaces with "polished" or "brushed" finish lines; metal-sheet candle holders |
| Material page, Shell and pearl | Cowrie and capiz shell, mother of pearl and pearls. Shell and pearl are natural, so each piece differs a little. | कौडी र क्यापिज सिपी, मदर अफ पर्ल र मोती। सिपी र मोती प्राकृतिक हुन्, त्यसैले हरेक सामान अलि फरक हुन्छ। | cowrie wall art, capiz chandeliers, freshwater pearl bracelets |
| Material page, Stone and crystal | Gemstones and crystals, set in rings or strung as beads. | औंठीमा जडिएका वा मालामा उनिएका रत्न र क्रिस्टल। | gem rings in sterling silver; stone and crystal bead bracelets |
| Material page, Bamboo and rope | Bamboo, rattan, cane and rope, woven or bent into lamps, chimes, baskets and chairs. | बाँस, रतन, बेत र डोरी, बुनेर वा बाङ्गो पारेर बनाइएका बत्ती, विन्डचाइम, टोकरी र कुर्सी। | rattan pendant lights, bamboo wind chimes, water-hyacinth baskets, rope lounge chair |
| Material page, Textile | Cotton and fabric pieces, crocheted, knotted or woven. | सुती र कपडाका सामान, क्रोसे गरिएका, गाँठो पारिएका वा बुनिएका। | cotton crochet and macramé dreamcatchers, macramé chair, printed fabric chandelier |
| Material page, Clay | Pieces in clay and ceramic. | माटो र सिरेमिकका सामान। | one glazed ceramic skull today; rewrite when there are more |
| Element filter, link under the six elements | About the elements | तत्वबारे | /nature |
| /nature eyebrow | Elements | तत्व | existing filter label |
| /nature heading | The six elements | छ वटा तत्व | D-47 |
| /nature intro | Every piece sits under one or two of six elements: metal, earth, wood, plant, water and air. We choose by what the piece is mainly made of. Open an element to see its pieces. | हरेक सामान छ वटा तत्व, धातु, पृथ्वी, काठ, बिरुवा, पानी र हावामध्ये एक वा दुईमा पर्छ। सामान मुख्यतः केबाट बनेको छ, त्यही हेरेर हामी तत्व छान्छौँ। कुनै तत्व खोल्नुहोस् र त्यसका सामान हेर्नुहोस्। | brand voice 6 ("Choose by the main material") |
| /nature, one line per element | Metal: Usually brass and other metal. Earth: Usually stone, crystal and clay. Wood: Usually wood. Plant: Usually bamboo, rattan and rope. Water: Usually shell and pearl. Air: Usually feathers and chimes. | धातु: प्रायः पित्तल र अन्य धातु। पृथ्वी: प्रायः ढुङ्गा, क्रिस्टल र माटो। काठ: प्रायः काठ। बिरुवा: प्रायः बाँस, रतन र डोरी। पानी: प्रायः सिपी र मोती। हावा: प्रायः प्वाँख र विन्डचाइम। | brand voice 6, word for word |
| /nature page description (search result) | The six elements, metal, earth, wood, plant, water and air, and how the pieces are grouped under them. | धातु, पृथ्वी, काठ, बिरुवा, पानी र हावा, यी छ तत्व र सामानहरू तिनमा कसरी बाँडिएका छन् भन्ने। | the page |

The name and the two lines under each element on /nature ("Formed through fire and time", "Clarity and precision. ...") are the existing Element rows of the CMS, edited in the admin; they are not new text.

Not new text, but for the Nepali reader: the material values in `WP-08-materials.json` (`materialNe`) are built from one word list, so the same material is spelled the same way every time (for example साउर काठ, ताजा पानीको मोती, कौडी). Gem names are transliterated (एमेथिस्ट, सिट्रिन, फिरोजा); a reader may prefer other spellings.
