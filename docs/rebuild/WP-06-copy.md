Approved by the owner on 2026-12-05 (decision page C-5), English and Nepali.

# WP-06 copy (drafts for the owner)

New customer-facing strings of the concierge. The code uses the English and Nepali below as defaults (`lib/i18n/messages`). The owner approves before merge. Panel text promises no day, hour, price or timing, names no person, and counts no showrooms (the choice lists the active ones from the CMS).

| Where it shows | English | Nepali | Rests on |
|---|---|---|---|
| Reserve button (every product) | Reserve this piece | यो वस्तु आरक्षित गर्नुहोस् | the product page; opens WhatsApp (D-63) |
| Preferred showroom label and empty option | Preferred showroom / No preference | रुचाएको शोरुम / कुनै रोजाइ छैन | active showrooms from the CMS (D-108) |
| Note under the buttons, priced piece | We will confirm availability and arrange pickup or shipping. | हामी उपलब्धता पुष्टि गरेर पिकअप वा ढुवानीको व्यवस्था मिलाउँछौं। | the old hard-coded English note, translated |
| Note under the buttons, price on enquiry | Price on enquiry. We will reply with availability, price, and pickup or shipping details. | मूल्य सोधपुछमा। हामी उपलब्धता, मूल्य र पिकअप वा ढुवानीको विवरणसहित जवाफ दिन्छौं। | the old hard-coded English note, translated |
| Secondary link and panel title: private viewing | Book a private viewing | निजी अवलोकन बुक गर्नुहोस् | D-65 (private showroom appointments) |
| Panel text: private viewing | See this piece in person. Send us a message with the showroom and a day that suits you, and we will confirm by reply whether it can be there. | यो वस्तु आफ्नै आँखाले हेर्नुहोस्। कुन शोरुम र कुन दिन सुहाउँछ भनेर हामीलाई सन्देश पठाउनुहोस्; वस्तु त्यहाँ ल्याउन मिल्छ कि मिल्दैन भनेर हामी जवाफमा जानकारी दिन्छौं। | D-65; says nothing about days, hours or which showroom has the piece |
| Panel button: private viewing | Book on WhatsApp | WhatsApp मा बुक गर्नुहोस् | wa.me link with its own message |
| Secondary link and panel title: delivery | Delivery and placement in the valley | उपत्यकाभित्र डेलिभरी र राखिदिने सेवा | D-65 (delivery and placement inside the valley) |
| Panel text: delivery | We deliver pieces inside the Kathmandu Valley and can place them where you want them. Send us the area and the piece, and we will reply with the details. | हामी काठमाडौं उपत्यकाभित्र वस्तु डेलिभरी गर्छौं र तपाईंले चाहेको ठाउँमा राखिदिन सक्छौं। क्षेत्र र वस्तु पठाउनुहोस्; हामी विवरणसहित जवाफ दिन्छौं। | D-65; no price, no timing, no promise |
| Panel button: delivery | Ask on WhatsApp | WhatsApp मा सोध्नुहोस् | wa.me link with its own message |
| WhatsApp message, Reserve (first line) | Hello, I would like to reserve this piece: {name} | नमस्ते, म यो वस्तु आरक्षित गर्न चाहन्छु: {name} | D-107 |
| WhatsApp message, viewing (first line) | Hello, I would like to book a private viewing of: {name} | नमस्ते, म यो वस्तुको निजी अवलोकन बुक गर्न चाहन्छु: {name} | D-65 |
| WhatsApp message, delivery (first line) | Hello, I would like delivery and placement in the valley for: {name} | नमस्ते, मलाई उपत्यकाभित्र यो वस्तुको डेलिभरी र राखिदिने सेवा चाहिएको छ: {name} | D-65 |
| WhatsApp message lines | Price: {price} / Price: on enquiry / SKU: {sku} / Preferred showroom: {name} | मूल्य: {price} / मूल्य: सोधपुछमा / SKU: {sku} / रुचाएको शोरुम: {name} | D-107, D-108 |

The message lines appear in the language of the page the visitor is on. `{name}`, `{price}`, `{sku}` are filled in by the code; the price is written as NPR with thousands separators.

Open for the owner: the message is in Nepali on the Nepali pages. If the showroom staff would rather always receive English, say so and the message becomes English-only.
