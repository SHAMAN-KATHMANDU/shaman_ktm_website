Approved by the owner on 2026-12-05 (decision page C-1, C-2, C-3), English and Nepali.

# WP-04 copy drafts (for the owner's approval, D-93, D-94, D-111)

Every text below is new customer-facing copy written for the homepage. It is **a draft**: it is the code default (dictionary keys `homeSections.*` in `lib/i18n/messages/en.json` and `ne.json`), shown only where the CMS leaves the field empty. Each one can be replaced from the admin (Homepage blocks) or through `update_homepage_config`. The owner (and a Nepali reader, D-111) approves before merge.

Rules followed: `docs/rebuild/brand-voice.md` (plain, no banned word, no exclamation mark, energy language kept out), D-78 and D-88 (no maker, origin, age or hours). Every claim below rests on listing text in the catalogue mirror of 4 Dec 2026; the "Facts" column names it. Where the spec's wording and the listings differ the listings win and the difference is stated.

## Magazine blocks

| Where it shows | English | Nepali | Facts it rests on |
|---|---|---|---|
| Block A heading (default collection `ganesha-wooden-statues`) | Ganesha and Buddha, in wood | काठमा गणेश र बुद्ध | Collections "Ganesha Wooden Statues" and "Buddha in Wood" |
| Block A text | Hand-carved from solid saur wood, a dense, warm-grained hardwood that holds fine detail. Most of the Buddhas are saur and teak with a distressed finish. Grain and tone vary from piece to piece. | ठोस साउर काठबाट हातले कुँदिएका मूर्तिहरू। साउर बाक्लो, न्यानो धर्काको कडा काठ हो, जसले बारीक काम राम्ररी थाम्छ। बुद्ध मूर्तिहरूमध्ये अधिकांश साउर र सागौन काठका हुन्, हल्का घसेको फिनिशसहित। धर्का र रङ हरेक वस्तुमा फरक हुन्छ। | `hand-carved-wooden-ganesh-statue`: "Hand-carved from solid saur wood — a dense, warm-grained hardwood that holds fine detail well"; `relaxed-buddha`, `praying-buddha`: "Hand-carved ... Saur and Teak wood, distressed finish"; `ganesh-statue`: "natural tonal variation that makes each piece different from the last" |
| Block B heading (default collection `the-furniture-room`) | Furniture, walls and light | फर्निचर, भित्ता र उज्यालो | Collections "The Furniture Room", "Walls and Mirrors", "Shell and Light" |
| Block B text | Macramé chairs in cotton cord, wall pieces of cowrie shell and seed beads, lamps of bamboo and hand-woven rattan. Natural materials for the corners, walls and ceilings of a room. | सुती डोरीले बुनेका म्याक्रामे कुर्सी, कौडी र साना मोतीले बनेका भित्ताका सजावट, बाँस र हातले बुनेको बेतका बत्ती। कोठाका कुना, भित्ता र छतका लागि प्राकृतिक सामग्रीका वस्तुहरू। | `macrame-lounge-chair` ("Cotton cord ..."); `cowrie-shell-wall-medallion`, `cowrie-shell-wall-mirror` (cowrie shells, seed beads); `natural-bamboo-pendant-lamp-35cm` (bamboo veneer shade); `rattan-globe-pendant-light-60-cm` ("hand-woven diamond lattice") |
| Block C heading (default collection `gem-rings`) | Gem rings | रत्नका औंठी | Collection "Gem Rings" |
| Block C text | Rings set with ruby, spinel, garnet, topaz and fluorite. Several are in sterling silver, and most listings give the weight of the stone in carats. Keep them dry and away from perfume. | माणिक, स्पिनेल, गार्नेट, टोपाज र फ्लुराइट जडिएका औंठीहरू। केही स्टर्लिङ चाँदीका छन्, र धेरैजसो विवरणमा रत्नको तौल क्यारेटमा दिइएको छ। औंठीलाई सुख्खा राख्नुहोस् र अत्तरबाट टाढा। | Collection subtitle "Handmade rings set with ruby, spinel, garnet, topaz and fluorite"; `handmade-greenland-ruby-ring`, `handmade-grey-spinel-ring`: "sterling silver", carat weights; care line "keep dry, avoid contact with perfume or lotion" |

## Material stories (D-46, D-106)

Each panel links to `/products?material=<family>`. Until the Material field ships (WP-05) that page returns no products: see WP-04.md, open questions.

| Family | English heading | English text | Nepali heading | Nepali text | Facts it rests on |
|---|---|---|---|---|---|
| `wood` | Saur wood | A dense, warm-grained hardwood that holds fine detail and ages well. Keep it out of direct sun, because saur wood can dry or lighten. Every piece shows its own grain. | साउर काठ | बाक्लो, न्यानो धर्काको कडा काठ, जसले बारीक काम राम्ररी थाम्छ र समयसँगै राम्रो देखिन्छ। घाममा नराख्नुहोस्, किनकि साउर काठ सुक्न वा फिक्का हुन सक्छ। हरेक वस्तुको आफ्नै धर्का हुन्छ। | `ganesh-statue`, `hand-carved-wooden-ganesh-statue`: "holds fine detail well and ages beautifully"; "Avoid prolonged direct sunlight — saur wood may dry or lighten over time". The "sustainable timber" line (D-89) is deliberately not used here: it is approved for the Ganesha listings only |
| `brass-metal` | Brass and hand-hammered metal | Singing bowls are hand-hammered from a seven-metal alloy. Pendants are hand-cast and rings are handmade in brass. Brass darkens with wear, and a soft dry cloth is all it needs. | पित्तल र हातले ठोकेको धातु | गायन कचौराहरू सात धातुको मिश्रणबाट हातले ठोकेर बनाइन्छन्। पेन्डेन्टहरू हातले ढालिएका हुन् र औंठीहरू पित्तलका हस्तनिर्मित हुन्। पित्तल लगाउँदै जाँदा गाढा हुन्छ; नरम सुख्खा कपडाले पुछे पुग्छ। | `singing-bowl-350-grams`, `singing-bowl-650g`: "Hand-hammered from a seven-metal alloy" (the same line adds a workshop name, left out under D-88); `handmade-brass-necklace-*`: "hand-cast brass pendant"; `coiled-snake-ring` and the other rings: "handmade brass", "brass darkens naturally with wear ... soft dry cloth". **Difference from the spec:** the brief says "hand-hammered brass"; the only hand-hammering in the listings is the bowls' seven-metal alloy, not brass, so the heading says "brass and hand-hammered metal" |
| `shell-pearl` | Cowrie | Cowrie shells are strung on cords, set into rings, and packed with seed beads into wall medallions and mirrors. Along trade routes and coastlines they have long been carried or hung near a doorway. Keep shell pieces away from moisture. | कौडी | कौडी डोरीमा उनिन्छन्, औंठीमा राखिन्छन्, र साना मोतीसँगै भित्ताका गोला सजावट र ऐनामा बाक्लो गरी बसालिन्छन्। व्यापारिक बाटो र समुद्री किनारमा कौडी लामो समयदेखि साथमा बोकिँदै वा ढोकानजिक झुन्ड्याइँदै आएको छ। कौडीका वस्तु चिस्यानबाट टाढा राख्नुहोस्। | `cowrie-shell-cord-bracelet`, `cowrie-shell-ring-polished-brass`, `cowrie-shell-wall-medallion`, `cowrie-shell-wall-mirror`; `amber-cowrie-shell-dreamcatcher`: "symbols ... along trade routes and coastlines, often carried or hung near a doorway"; "Keep away from moisture" on most cowrie listings |
| `bamboo-rope` | Bamboo and rope | Bamboo makes lamp shades, wind chime tubes and dreamcatcher frames, alongside cotton cord, jute and raffia. Keep bamboo away from damp, because it warps in humidity. | बाँस र डोरी | बाँसबाट बत्तीका छाया, विन्डचाइमका नली र ड्रीमक्याचरका घेरा बन्छन्; साथमा सुती डोरी, जुट र राफिया हुन्छन्। बाँस चिस्यानमा बाङ्गिन्छ, त्यसैले चिसो ठाउँबाट टाढा राख्नुहोस्। | `natural-bamboo-pendant-lamp-35cm`; `cat-bamboo-wind-chime`, `tiered-bamboo-wind-chime`; `geometric-bamboo-dream-catcher-...`: "Keep away from moisture — bamboo warps in humidity"; jute and raffia in `cowrie-owl-wall-art`, `raffia-hat-bamboo-wind-chime` |

## Interface labels (new, both languages in the dictionary)

| Where it shows | English | Nepali |
|---|---|---|
| Wall, visually hidden h1 | Shaman Kathmandu | शमन काठमाडौं |
| Signature band heading | Signature pieces | हाम्रा विशेष वस्तुहरू |
| Collections strip heading; count under each cover | Collections; {n} pieces | सङ्ग्रहहरू; {n} वस्तु |
| Material section heading; panel link | By material; See the pieces | सामग्री अनुसार; वस्तुहरू हेर्नुहोस् |
| New arrivals heading | New arrivals | नयाँ आगमन |
| Sessions band heading and one line | Sound healing sessions. Sessions with Tibetan bowls and sound, in private or at the stupa. | साउन्ड हिलिङ सेसनहरू। तिब्बती कचौरा र ध्वनिका सेसनहरू, निजी रूपमा वा स्तूपमा। |
| Sessions link | All sessions | सबै सेसनहरू |
| Gifts rail heading (used only if the collection has no title) | Gifts under NPR 3,000 | रु. ३,००० भन्दा कमका उपहार |
| Showrooms heading | Showrooms (no count, D-103) | शोरुमहरू |
| Stories heading and link; read link | Stories; All stories; Read the story | कथाहरू; सबै कथाहरू; कथा पढ्नुहोस् |
| Rail arrows | Previous pieces; Next pieces | अघिल्ला वस्तुहरू; अर्का वस्तुहरू |
| About page, above the three values (moved from the homepage) | How we work | हामी कसरी काम गर्छौं |

The sessions line rests on the three service names in the CMS (Tibetan Bowl Therapy, Private Sound Healing, Stupa Sound Healing, D-109). If the stupa session is renamed or ends, change the line.
