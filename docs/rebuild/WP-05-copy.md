Approved by the owner on 2026-12-05 (decision page C-4), English and Nepali.

# WP-05 copy (drafts for the owner)

New customer-facing strings on the product page. All are labels, not marketing text, and rest on facts the page already shows. The code uses the English and Nepali below as defaults (`lib/i18n/messages`). The owner approves before merge.

| Where it shows | English | Nepali | Rests on |
|---|---|---|---|
| Details list heading | Details | विवरण | the D-75 list |
| Row labels | Material, Dimensions, Element, Care, Finish | सामग्री, आयाम, तत्व, हेरचाह, फिनिस | D-75 (Dimensions reuses the existing आयाम) |
| Finish values | Oiled, Polished, Brushed, Painted, Plated, Natural | तेल लगाइएको, पालिस गरिएको, ब्रस गरिएको, रङ लगाइएको, प्लेटिङ गरिएको, प्राकृतिक | D-105 |
| Photo viewer | Close, Previous photo, Next photo, Photo {n} of {total}, View photo {n} larger | बन्द गर्नुहोस्, अघिल्लो फोटो, अर्को फोटो, {total} मध्ये फोटो {n}, फोटो {n} ठूलो गरी हेर्नुहोस् | the gallery |
| Gallery region name (screen readers) | Photos of {name} | {name} का फोटोहरू | the gallery |
| Variant photo without a text label | Option {n} | विकल्प {n} | replaces the SKU that showed here |
| Wishlist button (screen readers) | Add to wishlist / Remove from wishlist | इच्छा-सूचीमा थप्नुहोस् / इच्छा-सूचीबाट हटाउनुहोस् | existing button, now on the product page |
| Quiet review link | Write a review (existing string) | समीक्षा लेख्नुहोस् (existing) | `reviews.formHeading` |

Nepali note: "फिनिस" is the common spoken word for finish; "सतह" is the alternative if the owner prefers a Nepali word.
