Approved by the owner on 2026-12-05 (decision page C-7), English and Nepali. Later owner change: order pages say Payment pending, and Cash on delivery only for cash orders (R7-4, D-121).

# WP-14 interface text, drafted for approval (D-86, D-111)

Functional interface text only, in the brand voice (plain, no exclamation marks, no questions to the reader). Natural Nepali in the तपाईं form. Nothing here is marketing copy. A Nepali reader approves the Nepali before it is final. Two existing strings lost their exclamation marks.

| Key | English | Nepali |
|---|---|---|
| checkout.orderPlaced (changed) | Order placed | अर्डर राखियो |
| payment.paymentReceived (changed) | Payment received. Taking you to your order… | भुक्तानी प्राप्त भयो। तपाईंको अर्डरमा लैजाँदैछ… |
| forms.required | Fill in this field. | यो क्षेत्र भर्नुहोस्। |
| forms.emailInvalid | Enter an email address like name@example.com. | name@example.com जस्तै इमेल ठेगाना लेख्नुहोस्। |
| forms.phoneInvalid | Enter a phone number with at least 10 digits. | कम्तीमा १० अङ्कको फोन नम्बर लेख्नुहोस्। |
| forms.passwordShort | Use at least 8 characters. | कम्तीमा ८ वटा अक्षर वा अङ्क प्रयोग गर्नुहोस्। |
| forms.passwordMismatch | The two passwords do not match. | दुवै पासवर्ड मिलेनन्। |
| forms.tooShort | Add a little more detail (at least 5 characters). | थोरै थप विवरण लेख्नुहोस् (कम्तीमा ५ अक्षर)। |
| forms.fixErrors | Check the highlighted fields and try again. | चिह्नित क्षेत्रहरू जाँचेर फेरि प्रयास गर्नुहोस्। |
| forms.loadFailedTitle / Body | We could not load this / Check your connection and try again. | यो लोड गर्न सकिएन / इन्टरनेट जाँचेर फेरि प्रयास गर्नुहोस्। |
| common.retry | Try again | फेरि प्रयास गर्नुहोस् |
| common.decreaseLabel / increaseLabel | One fewer / One more | एउटा कम / एउटा थप |
| common.clearSearch | Clear search | खोजी हटाउनुहोस् |
| cart.removeItem | Remove {name} from cart | कार्टबाट {name} हटाउनुहोस् |
| cart.quantityFor | Quantity of {name} | {name} को परिमाण |
| cart.removed | {name} removed from cart | कार्टबाट {name} हटाइयो |
| cart.emptyHint | Pieces you add will wait here. | तपाईंले थपेका सामान यहाँ रहन्छन्। |
| cart.maxNote | Up to {n} of one piece per order. | एक अर्डरमा एउटै सामान {n} वटासम्म। |
| checkout.backToCart | Back to cart | कार्टमा फर्कनुहोस् |
| checkout.errorTitle | Your order was not placed | तपाईंको अर्डर राखिएन |
| checkout.errorHint | Your cart is unchanged. Check the details and try again. | तपाईंको कार्ट जस्ताको तस्तै छ। विवरण जाँचेर फेरि प्रयास गर्नुहोस्। |
| checkout.phoneHint | 10 digits, for example 98XXXXXXXX | १० अङ्क, जस्तै 98XXXXXXXX |
| checkout.addressHint | Area, street and a nearby landmark. | क्षेत्र, सडक र नजिकको चिनारी। |
| account.nav.* | Account sections / Orders / Wishlist / Password | खाताका खण्डहरू / अर्डरहरू / मनपर्ने सूची / पासवर्ड |
| account.password.title | Change password | पासवर्ड परिवर्तन |
| account.password.subtitle | Enter your current password, then choose a new one. | हालको पासवर्ड लेख्नुहोस्, त्यसपछि नयाँ पासवर्ड रोज्नुहोस्। |
| account.password.wrongCurrent | That is not your current password. | यो तपाईंको हालको पासवर्ड होइन। |
| account.password.success / successBody | Password updated / You stay signed in on this device. Other devices are signed out. | पासवर्ड परिवर्तन भयो / यो उपकरणमा तपाईं साइन इन नै रहनुहुन्छ। अरू उपकरणबाट साइन आउट हुन्छ। |
| account.password.failed / backToAccount | Could not change the password / Back to your account | पासवर्ड परिवर्तन गर्न सकिएन / आफ्नो खातामा फर्कनुहोस् |
| account.login.wrongCredentials | The email or password is not right. | इमेल वा पासवर्ड मिलेन। |
| account.login.tooMany | Too many attempts. Wait 15 minutes, then try again. | धेरै प्रयास भयो। १५ मिनेट पर्खिएर फेरि प्रयास गर्नुहोस्। |
| account.register.emailTaken | This email already has an account. | यो इमेलमा पहिले नै खाता छ। |
| account.reset.linkBroken / linkBrokenBody / askAgain | This reset link is not complete / Ask for a new link and open it from your email. / Ask for a new link | यो रिसेट लिङ्क पूरा छैन / नयाँ लिङ्क माग्नुहोस् र इमेलबाट खोल्नुहोस्। / नयाँ लिङ्क माग्नुहोस् |
| account.wishlist.* | Wishlist; Saved on this device. Message us on WhatsApp when you are ready to enquire.; Nothing saved yet; Tap the heart on any piece to keep it here.; Browse the shop; Remove {name} from wishlist | मनपर्ने सूची; यो उपकरणमा सुरक्षित छ। सोध्न तयार हुँदा हामीलाई ह्वाट्सएपमा लेख्नुहोस्।; अहिलेसम्म केही सुरक्षित गरिएको छैन; कुनै सामानको मुटु चिन्हमा थिच्नुहोस्, यहाँ रहन्छ।; पसल हेर्नुहोस्; मनपर्ने सूचीबाट {name} हटाउनुहोस् |
| account.orders.each / payNow | each / Complete payment | प्रति वटा / भुक्तानी पूरा गर्नुहोस् |
| account.orders.placedTitle / placedBody | Order placed / Order {number} is in. You can follow it on this page. | अर्डर राखियो / अर्डर {number} प्राप्त भयो। यही पृष्ठमा हेर्न सकिन्छ। |
| account.orders.paymentMethods.* | Cash on delivery, Bank transfer, eSewa, Khalti, Fonepay | डिलिभरी गरिदा भुक्तानी, बैंक ट्रान्सफर, eSewa, Khalti, Fonepay |
| contact.visitMessage | Hello, I would like to visit the {name} showroom. | नमस्ते, म {name} शोरूम भ्रमण गर्न चाहन्छु। |
| contact.mapTitle | Map of {name} | {name} को नक्सा |
| search.label | Search the shop and stories | पसल र कथाहरूमा खोज्नुहोस् |
| search.filterLabel / filterProducts / filterStories | Show results from / Shop / Stories | नतिजा कहाँबाट देखाउने / पसल / कथाहरू |
| search.noMatchesHint / browseShop / readStories | Try a shorter word, or look through the shop. / Browse the shop / Read the stories | छोटो शब्द प्रयास गर्नुहोस्, वा पसल हेर्नुहोस्। / पसल हेर्नुहोस् / कथाहरू पढ्नुहोस् |
| blog.moreStories / moreFrom | More stories / More from {name} | थप कथाहरू / {name} बाट थप |
| blog.filterLabel / loadFailed | Filter stories by topic / Could not load the stories for this topic. | विषय अनुसार कथा छान्नुहोस् / यो विषयका कथाहरू लोड गर्न सकिएन। |
| pages.bundleEnquiryMessage | Hello, I would like to ask about the {title} bundle. | नमस्ते, म {title} बन्डलको बारेमा सोध्न चाहन्छु। |
| errors.browseShop / searchSite | Browse the shop / Search the site | पसल हेर्नुहोस् / साइटमा खोज्नुहोस् |

Existing text that still carries a word or claim for the owner to look at: `account.orders.paymentPending` says "Payment pending — cash on delivery" for any pending order, including an unpaid Fonepay order (the Complete payment button sits under it); `payment.payLater` says unpaid orders "may be cancelled" (policy stated by the old text, not checked).

## Update 5 Dec 2026 (R7-4, D-121)

`account.orders.paymentPending` now reads "Payment pending" (Nepali "भुक्तानी बाँकी") for any unpaid order, so an unpaid Fonepay order no longer says cash on delivery. "Cash on delivery" shows only as the payment method of a cash-on-delivery order (`account.orders.paymentMethods.cod`); its Nepali label is now "डेलिभरीमा नगद", the same words checkout uses (it was "डेलिभरी गरिदा भुक्तानी"). Both Nepali strings are new wording for the Nepali reader to check.
