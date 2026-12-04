# Every interactive control, before the restructure

Generated from the audit of `main` at `6611e25` (2026-12-04): 707 controls on 54 screens and shared editors, grouped by screen, most-used screens first. Columns: what the person chooses or enters, how many options, whether they are static, loaded or free text, how often the field is touched, and whether the control fits the rules (`component-fit.md` has the reasons and the replacements).

## (shell) (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/ui/command-palette.tsx:110` | text input (palette search, autofocus) | Filter palette commands | free text over ~40 commands | static | occasional | ok |
| `components/ui/command-palette.tsx:136` | palette result buttons (arrow keys + Enter) | Run a navigation or quick action | ~40 (nav + 5 quick actions) | static | occasional | ok |
| `components/sysuser/admin-shell.tsx:286` | icon-only button (mobile, aria-label 'Open menu') | Open the mobile nav drawer | 1 action | static | every visit | ok |
| `components/sysuser/admin-shell.tsx:294` | icon-only toggle (chevron, desktop; saved in localStorage) | Collapse or expand the sidebar | 2 | static | occasional | ok |
| `components/sysuser/admin-shell.tsx:310` | button 'Search Cmd+K' (desktop only) | Open the command palette | 1 action | static | occasional | ok |
| `components/sysuser/admin-shell.tsx:327` | header action cluster (View site link, avatar + email (not a link), Sign out) | Open the public site or sign out | 2 actions | static | occasional | ok |
| `components/sysuser/admin-shell.tsx:381` | icon-only close button + backdrop click (mobile drawer) | Close the mobile nav | 1 action | static | every visit | ok |
| `components/sysuser/admin-shell.tsx:443` | sidebar nav links (role-filtered, 6 groups, up to 34 items) | Which admin page to open | loaded by role (34 for owner, ~12 for staff) | static | every visit | ok |

## /sysuser (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `page.tsx:88` | link tiles (8 Link cards) | which content section to open | 8 | static | occasional | ok |
| `page.tsx:133` | link list (3 Links: Open Modules, Curate homepage, Tick featured products) | which quick-start task to open | 3 | static | rare | ok |

## /sysuser/crm (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `crm/page.tsx:180` | row link (lead name); the status column (line 193) is a read-only Badge | which lead to open or move on | per row | loaded | every visit | **wrong fit** |
| `crm/page.tsx:244` | header button: New lead (ui/Button) | open the new-lead form | 1 | static | every visit | ok |
| `crm/page.tsx:250` | ui/Tabs (7 Tab, with counts) | which lead status to list | 7 (All + 6 statuses) | static | every visit | ok |
| `crm/page.tsx:272` | ui/TextInput + Find button (Enter or click to search) | lead name or phone to find | free text | free | every visit | **wrong fit** |
| `crm/page.tsx:298` | ui/Select | interest filter | 4 (Any + retail, wholesale/B2B, custom order) | static | occasional | **wrong fit** |
| `crm/page.tsx:310` | ui/Select | lead source filter | 9 (Any + seeded 8 sources) | loaded | occasional | ok |
| `crm/page.tsx:336` | ui/Pagination (page-size ui/Select + prev/next buttons) | page and rows per page | 4 page sizes (10/25/50/100) | static | occasional | ok |
| `crm/page.tsx:357` | dialog footer: Cancel / Save lead (ui/Button) | save or discard the new lead | 2 | static | per record | ok |
| `crm/page.tsx:368` | ui/TextInput | lead name | free text | free | per record | ok |
| `crm/page.tsx:375` | ui/TextInput x2 (Phone line 375, Alt phone line 382; no type/inputMode) | lead phone numbers | free text | free | per record | **wrong fit** |
| `crm/page.tsx:389` | ui/TextInput (no type=email) | lead email | free text | free | occasional | **wrong fit** |
| `crm/page.tsx:396` | ui/Select searchable | how the lead reached us (source, required) | seeded 8 | loaded | per record | ok |
| `crm/page.tsx:405` | ui/Select | what the lead wants to buy (interest) | 3 (retail, wholesale/B2B, custom order) | static | per record | **wrong fit** |
| `crm/page.tsx:414` | ui/Select | starting status | 6 (new, hot, warm, cold, purchased, do not contact) | static | per record | ok |
| `crm/page.tsx:424` | ui/Select | showroom the lead belongs to | 4 (None + seeded 3 showrooms) | loaded | per record | **wrong fit** |
| `crm/page.tsx:435` | ui/Select | staff member to assign | Unassigned + active staff (loaded, count unknown) | loaded | per record | **wrong fit** |
| `crm/page.tsx:445` | ui/Switch size=sm (inside a submitted dialog) | lead asked for the shop location (yes/no) | 2 | static | per record | **wrong fit** |
| `crm/page.tsx:451` | ui/Switch size=sm (inside a submitted dialog) | lead says they will visit (yes/no) | 2 | static | per record | **wrong fit** |
| `crm/page.tsx:459` | ui/Textarea | lead notes | free text | free | per record | ok |

## /sysuser/crm/[id] (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `crm/[id]/page.tsx:215` | header button row: Log follow-up / Change status (or Reopen lead) | which action to start | 2 | static | per record | ok |
| `crm/[id]/page.tsx:380` | dialog footers: Cancel / Save (status, line 380) and Cancel / Log it (follow-up, line 419) | save or discard | 2 | static | per record | ok |
| `crm/[id]/page.tsx:391` | ui/Select inside ui/Dialog | new lead status | 5 (the 6 statuses minus current; 4 when reopening from purchased or do not contact) | static | per record (daily) | **wrong fit** |
| `crm/[id]/page.tsx:401` | ui/Textarea | reason for the status change | free text | free | occasional | ok |
| `crm/[id]/page.tsx:430` | ui/Select | follow-up channel | 6 (WhatsApp, call, SMS, Messenger, Instagram DM, in person) | static | per record (daily) | ok |
| `crm/[id]/page.tsx:438` | ui/Switch (inside a submitted dialog) | whether the lead replied (yes/no) | 2 | static | per record (daily) | **wrong fit** |
| `crm/[id]/page.tsx:446` | ui/Textarea | follow-up notes | free text | free | per record | ok |

## /sysuser/delivery (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `delivery/page.tsx:173` | ui/Select | Delivery event type (filter) | 8 (All + 7 events) | static | every visit | **wrong fit** |
| `delivery/page.tsx:189` | ui/Select | Courier (filter) | loaded (~6: All + 5 seeded couriers) | loaded | every visit | **wrong fit** |
| `delivery/page.tsx:202` | ui/TextInput type=date (native date picker) | Period start | date | free | every visit | **wrong fit** |
| `delivery/page.tsx:212` | ui/TextInput type=date (native date picker) | Period end | date | free | occasional | ok |
| `delivery/page.tsx:235` | ui/Pagination (prev/next only) | Page | pages of 50 | static | occasional | ok |

## /sysuser/footfall (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `footfall/page.tsx:272` | ui/Button (header) | Open the Record footfall dialog | 1 action | static | per record | ok |
| `footfall/page.tsx:302` | ui/Select | Showroom (filter) | loaded (~4: All + 3 showrooms) | loaded | every visit | **wrong fit** |
| `footfall/page.tsx:317` | ui/Select | Visit source (filter) | 6 (Any + 5 sources) | static | occasional | ok |
| `footfall/page.tsx:340` | ui/Pagination (prev/next + per-page ui/Select) | Page and page size | 4 page sizes | static | occasional | ok |
| `footfall/page.tsx:362` | dialog footer button row (Cancel, Save entry) | Submit or cancel the entry | 2 actions | static | per record | ok |
| `footfall/page.tsx:374` | ui/Select | Showroom the visit happened in | loaded (~4: '- My default -' + 3 showrooms) | loaded | per record | **wrong fit** |
| `footfall/page.tsx:384` | ui/Select | How the visitor found the shop | 5 | static | per record | **wrong fit** |
| `footfall/page.tsx:393` | ui/TextInput (text, no inputMode) | Number of visitors | number (small range) | free | per record | **wrong fit** |
| `footfall/page.tsx:399` | ui/TextInput (text, no inputMode) | Number of individuals (optional) | number (small range) | free | occasional | **wrong fit** |
| `footfall/page.tsx:405` | ui/TextInput (text, no inputMode) | Number of groups (optional) | number (small range) | free | occasional | **wrong fit** |
| `footfall/page.tsx:438` | ui/Select searchable | Catalogue product the visitor asked about | loaded (all products) | loaded | per record | ok |
| `footfall/page.tsx:449` | ui/Select | Variation of the chosen product | loaded (variations of one product, often 1-5) | loaded | per record | **wrong fit** |
| `footfall/page.tsx:464` | ui/TextInput | Free-text item not in the catalogue | free text | free | occasional | **wrong fit** |
| `footfall/page.tsx:471` | ui/Select | Inquiry outcome | 2 (Inquired, Sold) | static | per record | **wrong fit** |
| `footfall/page.tsx:481` | button row (Add inquiry + icon-only remove per inquiry at 424) | Add the drafted inquiry or remove one | 2 actions | static | per record | ok |
| `footfall/page.tsx:493` | ui/Textarea | Notes | free text | free | occasional | ok |

## /sysuser/member-leads (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `member-leads/page.tsx:117` | header button: Export CSV (ui/Button) | download the current tab as CSV | 1 | static | rare | ok |
| `member-leads/page.tsx:128` | ui/Tabs (5 Tab) | which lead status to list | 5 (new, contacted, activated, rejected, all) | static | every visit | ok |
| `member-leads/page.tsx:178` | ui/Textarea (saves on blur) | admin note on the lead | free text | free | per record | ok |
| `member-leads/page.tsx:196` | button stack: 'Mark <status>' x3 (ui/Button) | lead status | 3 (the 4 statuses minus the current one) | static | per record (daily) | ok |
| `member-leads/page.tsx:205` | ui/Button ghost: Promote to CRM | copy this lead into the CRM pipeline | 1 | static | occasional | **wrong fit** |

## /sysuser/orders (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `orders/page.tsx:93` | row link (order number); the status column (line 116) is a read-only Badge | which order to open or move on | per row | loaded | every visit | **wrong fit** |
| `orders/page.tsx:184` | native <input> search (debounced 200ms, not ui/TextInput) | order number, customer name or email to find | free text | free | every visit | ok |
| `orders/page.tsx:191` | ui/RadioGroup segmented | which order status to list | 6 (All + 5 statuses) | static | every visit | **wrong fit** |
| `orders/page.tsx:217` | ui/Pagination (page-size ui/Select + prev/next buttons) | page and rows per page | 4 page sizes (10/25/50/100) | static | occasional | ok |

## /sysuser/orders/[id] (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `orders/[id]/page.tsx:213` | header button row: Back (ui/Button in a Link) | return to the order list | 1 | static | per record | ok |
| `components/sysuser/orders/delivery-log-panel.tsx:215` | native <select> | what happened to the parcel (delivery event) | 2-7 (allowed events out of 7; usually 2-5) | static | per record (daily) | **wrong fit** |
| `components/sysuser/orders/delivery-log-panel.tsx:234` | native <select> | courier | 6 ('—' + 5 seeded couriers) | loaded | per record | **wrong fit** |
| `components/sysuser/orders/delivery-log-panel.tsx:251` | native <input> (text) | courier tracking reference | free text | free | per record | ok |
| `components/sysuser/orders/delivery-log-panel.tsx:262` | native <input type=number min=0> | cash collected on delivery (NPR) | number | free | per record (COD only) | **wrong fit** |
| `components/sysuser/orders/delivery-log-panel.tsx:275` | native <input> (text) | landmark | free text | free | occasional | ok |
| `components/sysuser/orders/delivery-log-panel.tsx:286` | native <input> (text, no type/inputMode) | recipient phone | free text | free | occasional | **wrong fit** |
| `components/sysuser/orders/delivery-log-panel.tsx:296` | native <textarea> | delivery note | free text | free | occasional | ok |
| `components/sysuser/orders/delivery-log-panel.tsx:307` | ui/Button: Record event | save the delivery event | 1 | static | per record | ok |
| `orders/[id]/page.tsx:402` | custom button group (hand-rolled toggles, no aria-pressed) | the next order status | 1-2 (allowed transitions: pending→confirmed/cancelled, confirmed→shipped/cancelled, shipped→delivered) | static | per record (daily) | **wrong fit** |
| `orders/[id]/page.tsx:421` | native <textarea> (not ui/Textarea) | internal note for the status change | free text | free | occasional | ok |
| `orders/[id]/page.tsx:439` | button row: Update Status / Cancel | submit or clear the status choice | 2 | static | per record (daily) | **wrong fit** |

## /sysuser/sales (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `sales/page.tsx:261` | row link (sale number or '(draft)') | which sale to open | per row | loaded | every visit | ok |
| `sales/page.tsx:334` | header button: New sale (ui/Button) | open the new-sale form | 1 | static | every visit | ok |
| `sales/page.tsx:356` | ui/Tabs (4 Tab) | which sale status to list | 4 (All, Drafts, Confirmed, Void) | static | every visit | ok |
| `sales/page.tsx:375` | ui/Select | channel filter | 5 (All + showroom, online, wholesale/B2B, event) | static | occasional | **wrong fit** |
| `sales/page.tsx:387` | ui/Select | showroom filter | 4 (All + seeded 3 showrooms) | loaded | occasional | **wrong fit** |
| `sales/page.tsx:413` | ui/Pagination (page-size ui/Select + prev/next buttons) | page and rows per page | 4 page sizes (10/25/50/100) | static | occasional | ok |
| `sales/page.tsx:435` | dialog footer: Cancel / Save draft (ui/Button) | save the sale (always as a draft) | 2 | static | per record (daily) | **wrong fit** |
| `sales/page.tsx:447` | ui/Select | sale channel | 4 (showroom, online, wholesale/B2B, event) | static | per record | **wrong fit** |
| `sales/page.tsx:457` | ui/Select | stock pool (showroom) the sale draws from | 4 (My default + seeded 3 showrooms) | loaded | per record | **wrong fit** |
| `sales/page.tsx:486` | icon button (Trash2, aria-label 'Remove item') per draft line | remove a line from the draft | 1 | static | occasional | ok |
| `sales/page.tsx:500` | ui/Select searchable | product for the sale line | loaded (every non-archived product) | loaded | per record | ok |
| `sales/page.tsx:513` | ui/Select | product variation (size/colour SKU) | loaded (active variations of the picked product, usually 1-5) | loaded | per record | **wrong fit** |
| `sales/page.tsx:533` | ui/TextInput (string, no inputMode) | quantity | number (small, usually 1-5) | free | per record | **wrong fit** |
| `sales/page.tsx:539` | ui/TextInput (string, no inputMode) | negotiated unit price (blank = catalog price) | number (NPR) | free | occasional | **wrong fit** |
| `sales/page.tsx:556` | ui/Button secondary: Add item | add the picked product to the draft | 1 | static | per record | ok |
| `sales/page.tsx:569` | ui/TextInput x2 (Sale discount line 569, Delivery fee line 578; strings, no inputMode) | sale-level discount and delivery fee (NPR) | number (NPR) | free | occasional | **wrong fit** |
| `sales/page.tsx:593` | ui/Select | payment method | 10 (Not recorded yet + seeded 9 methods) | loaded | per record | ok |
| `sales/page.tsx:603` | ui/TextInput | payment reference (receipt / transaction no.) | free text | free | occasional | ok |
| `sales/page.tsx:612` | ui/Select | who sold it | Just me + active staff (loaded, count unknown) | loaded | per record | **wrong fit** |
| `sales/page.tsx:623` | ui/Textarea | sale notes | free text | free | occasional | ok |

## /sysuser/sales/[id] (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `sales/[id]/page.tsx:264` | ui/Button secondary: Discard (drafts only) | delete the draft sale | 1 | static | occasional | **wrong fit** |
| `sales/[id]/page.tsx:272` | header buttons: Confirm sale (draft, line 272) / Void sale (confirmed, line 289) | open the confirm or void dialog | 1 per state | static | per record (daily) | ok |
| `sales/[id]/page.tsx:430` | dialog footers: Cancel / Confirm (line 430) and Cancel / Void sale (line 511) | commit or abandon confirm or void | 2 | static | per record | ok |
| `sales/[id]/page.tsx:466` | ui/Select (no blank option) | showroom stock pool for confirmation | seeded 3 showrooms | loaded | occasional (only when the draft has no showroom) | **wrong fit** |
| `sales/[id]/page.tsx:474` | ui/Select | payment method at confirmation | 10 ('— Unchanged —' + seeded 9 methods) | loaded | per record | ok |
| `sales/[id]/page.tsx:486` | ui/TextInput | payment reference at confirmation | free text | free | occasional | ok |
| `sales/[id]/page.tsx:494` | ui/Switch (inside a submitted dialog) | also mark the linked CRM lead as purchased (yes/no) | 2 | static | occasional (only when the sale has a CRM lead) | **wrong fit** |
| `sales/[id]/page.tsx:521` | ui/Textarea (required) inside ui/Dialog | reason for voiding | free text | free | rare | ok |

## /sysuser/stock (daily)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `stock/page.tsx:290` | button row (ui/Button x2) | Start a transfer from Online or a count correction | 2 actions | static | per record | ok |
| `stock/page.tsx:300` | ui/Tabs | Movements history or current levels | 2 | static | every visit | ok |
| `stock/page.tsx:317` | ui/Select | Which pool to show (filter) | loaded (~5: All + Online + 3 showrooms, from seed) | loaded | every visit | **wrong fit** |
| `stock/page.tsx:333` | ui/Select | Movement reason (filter, Movements tab only) | 8 (All + 7 reasons) | static | occasional | ok |
| `stock/page.tsx:365` | ui/Pagination (prev/next + per-page ui/Select 10/25/50/100) | Page and page size of movements | 4 page sizes | static | occasional | ok |
| `stock/page.tsx:385` | ui/Pagination (prev/next + per-page ui/Select 10/25/50/100) | Page and page size of levels | 4 page sizes | static | occasional | ok |
| `stock/page.tsx:405` | dialog footer button row (Cancel, Record / Cancel, Move stock) | Submit or cancel the adjustment or transfer | 2 actions | static | per record | ok |
| `stock/page.tsx:417` | ui/Select searchable | Product variation to count | loaded (every variation of every product) | loaded | per record | ok |
| `stock/page.tsx:426` | ui/Select | Pool the count was taken in | loaded (~4: Online + 3 showrooms) | loaded | per record | **wrong fit** |
| `stock/page.tsx:434` | ui/TextInput (text, no inputMode) | Counted quantity (absolute) | number | free | per record | **wrong fit** |
| `stock/page.tsx:441` | ui/Textarea | Note for the count correction | free text | free | per record | ok |
| `stock/page.tsx:463` | ui/Select searchable | Product variation to move from Online | loaded (every variation of every product) | loaded | per record | ok |
| `stock/page.tsx:466` | ui/Select | Destination showroom | loaded (~3 physical showrooms, from seed) | loaded | per record | **wrong fit** |
| `stock/page.tsx:474` | ui/TextInput (text, no inputMode) | Quantity to move | number | free | per record | **wrong fit** |
| `stock/page.tsx:477` | ui/Textarea | Note for the transfer | free text | free | per record | ok |

## (shared) ImageUploader: used by products/[id], bundles/[id], collections/[id], media, SeoPanel, homepage, blog, site, practitioners (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/image-uploader.tsx:233` | drag-and-drop zone | files to upload by dropping | files | free | per record | ok |
| `components/sysuser/image-uploader.tsx:277` | button opening a hidden <input type=file> (:264) | files to upload | files (accept filter) | free | per record | ok |
| `components/sysuser/image-uploader.tsx:285` | button opening ui/Drawer | open the library picker | 1 action | static | per record | ok |
| `components/sysuser/image-uploader.tsx:318` | raw <input> search (not debounced) | search library by filename, URL or alt | free text | free | occasional | ok |
| `components/sysuser/image-uploader.tsx:333` | tile buttons in ui/Drawer (single pick, closes drawer at :226-229) | existing file(s) from the media library | loaded (newest 100 only, no paging) | loaded | per record | **wrong fit** |

## /sysuser/b2b (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `b2b/page.tsx:167` | row link (company name) | which account to open | per row | loaded | every visit | ok |
| `b2b/page.tsx:256` | header button: New account (ui/Button) | open the new-account form | 1 | static | occasional | ok |
| `b2b/page.tsx:278` | ui/Tabs (2 Tab elements: All + mapped 4 statuses) | which account status to list | 5 (All, prospect, active, dormant, lost) | static | every visit | ok |
| `b2b/page.tsx:300` | ui/TextInput + Find button (Enter or click to search) | company, contact or phone to find | free text | free | every visit | **wrong fit** |
| `b2b/page.tsx:326` | ui/Select | account type filter | 7 (Any + 6 types) | static | occasional | ok |
| `b2b/page.tsx:338` | ui/Select | trade tier filter | 4 (Any + seeded 3 tiers) | loaded | occasional | **wrong fit** |
| `b2b/page.tsx:367` | ui/Pagination (page-size ui/Select + prev/next buttons) | page and rows per page | 4 page sizes (10/25/50/100) | static | rare | ok |
| `b2b/page.tsx:388` | dialog footer: Cancel / Save account (ui/Button) | save or discard the new account | 2 | static | per record | ok |
| `b2b/page.tsx:399` | ui/TextInput | company name | free text | free | per record | ok |
| `b2b/page.tsx:406` | ui/TextInput | contact person | free text | free | per record | ok |
| `b2b/page.tsx:414` | ui/TextInput (no type/inputMode) | account phone | free text | free | per record | **wrong fit** |
| `b2b/page.tsx:422` | ui/TextInput (no type=email) | account email | free text | free | per record | **wrong fit** |
| `b2b/page.tsx:428` | ui/TextInput (no inputMode) | PAN number (9 digits, for invoicing) | free text (digits) | free | per record | **wrong fit** |
| `b2b/page.tsx:435` | ui/TextInput | address | free text | free | per record | ok |
| `b2b/page.tsx:442` | ui/Select | account type | 6 (hotel, spa, interior, retailer, exporter, other) | static | per record | ok |
| `b2b/page.tsx:449` | ui/Select | trade tier | 4 (Unset + seeded 3 tiers) | loaded | per record | **wrong fit** |
| `b2b/page.tsx:462` | ui/Select | account status | 4 (prospect, active, dormant, lost) | static | per record | **wrong fit** |
| `b2b/page.tsx:470` | ui/Select | account owner (staff) | Unassigned + active staff (loaded, count unknown) | loaded | per record | **wrong fit** |
| `b2b/page.tsx:480` | ui/Textarea | account notes | free text | free | per record | ok |

## /sysuser/b2b/[id] (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `b2b/[id]/page.tsx:308` | header button row: Record payment / New deal (ui/Button) | which action to start | 2 | static | per record | ok |
| `b2b/[id]/page.tsx:447` | per-deal ui/Button: Move stage (or Reopen) | open the stage dialog for a deal | 1 | static | per record | ok |
| `b2b/[id]/page.tsx:619` | dialog footers (ui/Button): Cancel / Open deal (619-622), Cancel / Save (659-662), Cancel / Record (717-720) | save or discard a new deal, a stage move or a payment | 2 | static | per record | ok |
| `b2b/[id]/page.tsx:630` | ui/TextInput | deal name | free text | free | occasional | ok |
| `b2b/[id]/page.tsx:637` | ui/Textarea | deal notes | free text | free | occasional | ok |
| `b2b/[id]/page.tsx:670` | ui/Select inside ui/Dialog | new deal stage | 7 (8 stages minus current; 6 open stages when reopening) | static | per record | **wrong fit** |
| `b2b/[id]/page.tsx:685` | ui/Select (only when the target stage is won) | the sale that closed the deal | loaded (Not invoiced yet + this account's non-draft sales) | loaded | rare | ok |
| `b2b/[id]/page.tsx:701` | ui/Textarea | reason for the stage move | free text | free | occasional | ok |
| `b2b/[id]/page.tsx:728` | ui/TextInput (string, no inputMode; a negative value means refund) | amount received or refunded (NPR) | number (NPR, signed) | free | per record | **wrong fit** |
| `b2b/[id]/page.tsx:734` | ui/Switch (inside a submitted dialog) | payment is an advance (yes/no) | 2 | static | occasional | **wrong fit** |
| `b2b/[id]/page.tsx:745` | ui/Select | payment method | 10 (Not recorded + seeded 9 methods) | loaded | per record | ok |
| `b2b/[id]/page.tsx:755` | ui/TextInput | payment reference (cheque / transfer no.) | free text | free | occasional | ok |
| `b2b/[id]/page.tsx:762` | ui/Textarea | payment note | free text | free | occasional | ok |

## /sysuser/blog (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `blog/page.tsx:68` | ui/prompt (askPrompt) with validate | title of the new post (slug is made from it) | free text | free | occasional | ok |
| `blog/page.tsx:108` | ui/confirm (danger) | confirm deleting a post | 2 | static | rare | ok |
| `blog/page.tsx:185` | row actions: title link + ui/Button danger (Delete) | open or delete a post | 2 actions | static | occasional | ok |
| `blog/page.tsx:206` | button row (ui/Button): Categories, Tags, New post | go to categories / tags, or start a new post | 3 actions | static | occasional | ok |
| `blog/page.tsx:225` | native <input> search box | search posts by title or slug | free text | free | every visit | ok |
| `blog/page.tsx:256` | ui/Pagination (prev/next + page-size ui/Select) | page, and rows per page | 4 page sizes (10/25/50/100) | static | occasional | ok |

## /sysuser/blog/[id] (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/bilingual-field.tsx:62` | BilingualField internals: EN <input>/<textarea> + NE <input>/<textarea>, no accessible labels | EN and Nepali text of one field | free text | free | per record | ok |
| `components/sysuser/seo-panel.tsx:69` | ui/TextInput with length counter | SEO title | free text | free | occasional | ok |
| `components/sysuser/seo-panel.tsx:83` | ui/Textarea with length counter | SEO description | free text | free | occasional | ok |
| `components/sysuser/markdown-editor.tsx:92` | ui/Textarea (monospace, 18 rows) | Markdown text | free text | free | per record | ok |
| `components/sysuser/seo-panel.tsx:99` | ui/TextInput | social / OG image URL | free text | free | rare | ok |
| `components/sysuser/seo-panel.tsx:104` | sysuser/ImageUploader | social / OG image file | loaded (media library) | loaded | rare | ok |
| `components/sysuser/markdown-editor.tsx:114` | toolbar buttons: B, I, H1, H2, H3, List, Quote | insert formatting around the selection | 7 actions | static | occasional | ok |
| `components/sysuser/seo-panel.tsx:115` | ui/RadioGroup segmented (2) | Twitter card layout | 2 | static | rare | ok |
| `components/sysuser/seo-panel.tsx:130` | ui/TextInput | canonical URL | free text | free | rare | ok |
| `components/sysuser/seo-panel.tsx:138` | ui/Switch (saved with the form) | hide from search engines | 2 | static | rare | ok |
| `components/sysuser/markdown-editor.tsx:151` | toolbar button Link (inserts [text](https://)) | link target inside the text | free text (path or URL) | free | occasional | **wrong fit** |
| `components/sysuser/markdown-editor.tsx:158` | toolbar button Image -> 2 chained ui/prompt (URL, then alt) | image to insert | free text URL | free | occasional | **wrong fit** |
| `components/sysuser/markdown-editor.tsx:159` | toolbar button Video -> ui/prompt | YouTube / Vimeo URL to embed | free text | free | occasional | ok |
| `components/sysuser/markdown-editor.tsx:161` | 3 toolbar buttons acting as a segmented control (Edit / Split / Preview) | editor view | 3 | static | occasional | ok |
| `blog/[id]/page.tsx:213` | ui/confirm (danger) | confirm deleting the post | 2 | static | rare | ok |
| `blog/[id]/page.tsx:246` | ui/Button in header: Publish / Unpublish (saves instantly) | publish or unpublish the post | 2 | static | per record | ok |
| `blog/[id]/page.tsx:263` | button row: Open on site, Delete | open the live story or delete the post | 2 actions | static | occasional | ok |
| `blog/[id]/page.tsx:289` | ui/Tabs (5: Story, Hero & Video, Meta, Visibility, SEO) | which group of fields to see | 5 | static | every visit | ok |
| `blog/[id]/page.tsx:302` | sysuser/BilingualField | post title (EN + Nepali) | free text | free | per record | ok |
| `blog/[id]/page.tsx:312` | ui/SlugInput | URL slug | free text | free | rare | **wrong fit** |
| `blog/[id]/page.tsx:319` | sysuser/BilingualField multiline | excerpt (EN + Nepali) | free text | free | per record | ok |
| `blog/[id]/page.tsx:336` | sysuser/MarkdownEditor (inner controls D-post-22..27) | story body in English | free text | free | per record | ok |
| `blog/[id]/page.tsx:342` | ui/Textarea (plain, 8 rows) | story body in Nepali | free text | free | per record | **wrong fit** |
| `blog/[id]/page.tsx:364` | ui/TextInput | hero image URL | free text | free | per record | ok |
| `blog/[id]/page.tsx:371` | sysuser/ImageUploader (upload or pick from library) | hero image file | loaded (media library) | loaded | per record | ok |
| `blog/[id]/page.tsx:396` | ui/TextInput | featured video URL (YouTube/Vimeo) | free text | free | occasional | ok |
| `blog/[id]/page.tsx:427` | ui/TextInput | author name | free text | free | rare | ok |
| `blog/[id]/page.tsx:435` | ui/Select searchable | blog category | loaded (blog categories, few) | loaded | per record | ok |
| `blog/[id]/page.tsx:451` | ui/NumberInput (stepper, min 1) | reading time in minutes | number | free | occasional | ok |
| `blog/[id]/page.tsx:462` | ui/TagInput (no suggestions passed) | tags | free text (existing tags are loaded data on /sysuser/blog/tags) | free | per record | **wrong fit** |
| `blog/[id]/page.tsx:474` | ui/RadioGroup card (2 options) | publish state (draft / published) | 2 | static | per record | **wrong fit** |
| `blog/[id]/page.tsx:495` | ui/DateTimeInput (datetime-local + Now/Clear) | published date and time | date-time | free | rare | ok |
| `blog/[id]/page.tsx:506` | ui/Switch (saved with the form) | featured on homepage | 2 | static | occasional | **wrong fit** |
| `blog/[id]/page.tsx:517` | sysuser/SeoPanel (inner controls D-post-28..34) | search and social settings | group | free | occasional | ok |
| `blog/[id]/page.tsx:573` | ui/StickySaveBar (Save / Discard) + Cmd/Ctrl+S | save or discard edits | 2 actions | static | every visit | ok |

## /sysuser/customers (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `customers/page.tsx:113` | native <input> search (debounced 200ms, not ui/TextInput) | customer name or email to find | free text | free | every visit | ok |
| `customers/page.tsx:139` | ui/Pagination (page-size ui/Select + prev/next buttons) | page and rows per page | 4 page sizes (10/25/50/100) | static | occasional | ok |

## /sysuser/homepage (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `homepage/page.tsx:323` | sysuser/form Button (Save, top of page only) | save all homepage curation | 1 action | static | every visit | **wrong fit** |
| `homepage/page.tsx:337` | sysuser/form TextInput | hero image URL | free text | free | occasional | **wrong fit** |
| `homepage/page.tsx:343` | sysuser/ImageUploader | hero image file | loaded (media library) | loaded | occasional | ok |
| `homepage/page.tsx:349` | sysuser/form TextInput | hero video URL (YouTube/Vimeo) | free text | free | rare | ok |
| `homepage/page.tsx:387` | button row per tile (sysuser/form Button): up, down, Clear (x4 tiles) | move or empty an art-wall tile | 3 actions | static | occasional | ok |
| `homepage/page.tsx:417` | sysuser/ProductPicker max=1 (drawer: search, element chips, tag chips, tick list) | product a tile links to | loaded (all products) | loaded | occasional | ok |
| `homepage/page.tsx:426` | ui/Select searchable | collection for a tile (picture / fallback link) | loaded (collections) + none | loaded | occasional | ok |
| `homepage/page.tsx:437` | sysuser/form TextInput | tile picture URL | free text | free | occasional | ok |
| `homepage/page.tsx:441` | sysuser/ImageUploader | tile picture file | loaded (media library) | loaded | occasional | ok |
| `homepage/page.tsx:447` | text button (Use collection picture) | copy the collection's picture into the tile | 1 action | static | rare | ok |
| `homepage/page.tsx:471` | sysuser/form TextInput (max 80) | tile caption in English | free text | free | occasional | ok |
| `homepage/page.tsx:479` | sysuser/form TextInput (max 80) | tile caption in Nepali | free text | free | occasional | ok |
| `homepage/page.tsx:511` | button row per offer card (sysuser/form Button): up (no down), Remove | move a card up or remove it | 2 actions | static | occasional | ok |
| `homepage/page.tsx:538` | ui/Select (2 options) | offer card type (collection / text only) | 2 | static | occasional | **wrong fit** |
| `homepage/page.tsx:555` | ui/Select searchable | collection for an offer card | loaded (collections) | loaded | occasional | ok |
| `homepage/page.tsx:572` | sysuser/form TextInput | offer chip label (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:585` | sysuser/form TextInput | offer heading (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:598` | sysuser/form TextInput | offer blurb (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:611` | sysuser/form TextInput | offer button label (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:624` | sysuser/form TextInput | offer button link (path or #anchor) | free text (site path) | free | occasional | **wrong fit** |
| `homepage/page.tsx:638` | sysuser/form TextInput | offer image override URL | free text | free | rare | **wrong fit** |
| `homepage/page.tsx:649` | sysuser/ImageUploader | offer image file | loaded (media library) | loaded | rare | ok |
| `homepage/page.tsx:664` | sysuser/form Button (+ Add offer card) | add an offer card | 1 action | static | occasional | ok |
| `homepage/page.tsx:686` | native <input type=checkbox> | turn the campaign rail on (configure) | 2 | static | occasional | ok |
| `homepage/page.tsx:698` | ui/Select searchable | campaign collection | loaded (collections) | loaded | occasional | ok |
| `homepage/page.tsx:715` | sysuser/form TextInput | campaign badge label (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:732` | sysuser/form TextInput type=number (0-90) | member discount percent | number 0-90 | free | occasional | ok |
| `homepage/page.tsx:762` | native <input type=checkbox> | turn the clearance section on (configure) | 2 | static | occasional | ok |
| `homepage/page.tsx:774` | ui/Select searchable | clearance collection | loaded (collections) | loaded | occasional | ok |
| `homepage/page.tsx:791` | sysuser/form TextInput | clearance percent label (e.g. 40%) | free text | free | occasional | ok |
| `homepage/page.tsx:805` | sysuser/form TextInput | clearance badge label (English only) | free text | free | occasional | ok |
| `homepage/page.tsx:832` | ui/Select with swatch icons (x6 sections) | accent colour per homepage section | 5 (gold, green, clay, cream, ink) | static | occasional | **wrong fit** |
| `homepage/page.tsx:860` | sysuser/ProductPicker (drawer: search, element chips, tag chips, tick list; selected list with up/down/remove) | products for New releases | loaded (all products) | loaded | occasional | ok |
| `homepage/page.tsx:885` | sysuser/CurationPicker (search, ui/Checkbox list, up/down, pagination) | blog posts for Featured stories | loaded (all posts) | loaded | occasional | ok |
| `homepage/page.tsx:903` | ui/Accordion x6 elements, each with sysuser/ProductPicker (911) | products per element spotlight | loaded (all products) | loaded | rare | **wrong fit** |
| `homepage/page.tsx:943` | sysuser/CurationPicker | services for Services preview | loaded (services) | loaded | occasional | ok |

## /sysuser/login (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `app/sysuser/login/page.tsx:47` | native <input type=email> (raw, not ui/Field) | Email | free text | free | every visit | ok |
| `app/sysuser/login/page.tsx:58` | native <input type=password> (raw) | Password | free text | free | every visit | ok |
| `app/sysuser/login/page.tsx:71` | native submit button + 'Forgot your password?' link (82) | Sign in or go to reset | 2 actions | static | every visit | ok |

## /sysuser/marketing (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `marketing/page.tsx:319` | button row (Import CSV; Record spend only on the Ad spend tab) | Open import or the spend form | 2 actions | static | per record | ok |
| `marketing/page.tsx:339` | ui/Tabs | Ad spend, Social metrics or Content log | 3 | static | every visit | ok |
| `marketing/page.tsx:440` | dialog footer button rows (Cancel/Save; Close/Import at 540) | Submit or close | 2 actions | static | per record | ok |
| `marketing/page.tsx:453` | ui/TextInput type=date (native date picker) | Spend date | date | free | per record | ok |
| `marketing/page.tsx:460` | ui/Select | Ad platform | 5 | static | per record | **wrong fit** |
| `marketing/page.tsx:468` | ui/TextInput | Campaign name | free text | free | per record | ok |
| `marketing/page.tsx:478` | ui/TextInput (text, no inputMode) | Amount spent (foreign currency, decimals) | number | free | per record | **wrong fit** |
| `marketing/page.tsx:487` | ui/TextInput | Currency code | free text (in practice AUD, USD, NPR) | free | per record | **wrong fit** |
| `marketing/page.tsx:496` | ui/TextInput (text, no inputMode) | FX rate (1 unit = ? NPR) | number | free | per record | **wrong fit** |
| `marketing/page.tsx:516` | ui/TextInput (text, no inputMode) | Impressions | number | free | per record | **wrong fit** |
| `marketing/page.tsx:524` | ui/TextInput (text, no inputMode) | Results | number | free | per record | **wrong fit** |
| `marketing/page.tsx:552` | ui/Select | What kind of CSV is being imported | 2 (Ad spend, Monthly social metrics) | static | per record | **wrong fit** |
| `marketing/page.tsx:570` | ui/Textarea (paste CSV) | The CSV content | free text | free | per record | **wrong fit** |

## /sysuser/media (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `media/page.tsx:87` | ui/confirm (danger) | confirm orphan cleanup | 2 | static | rare | ok |
| `media/page.tsx:115` | ui/confirm (danger) | confirm file delete | 2 | static | occasional | ok |
| `media/page.tsx:152` | hand-rolled button (Clean up orphans) | run orphan cleanup | 1 action | static | rare | ok |
| `media/page.tsx:162` | sysuser/ImageUploader (header: Upload, Pick from library, drop zone) | upload new files | files | free | every visit | **wrong fit** |
| `media/page.tsx:178` | raw <input> search + clear X (:185) | search by filename, URL or alt | free text | free | every visit | ok |
| `media/page.tsx:196` | hand-rolled button group (no aria-pressed or role) | type filter: All, Images, Videos | 3 | static | occasional | **wrong fit** |
| `media/page.tsx:231` | sysuser/ImageUploader (empty state) | first upload | files | free | rare | ok |
| `media/page.tsx:251` | tile button | open a file's detail drawer | loaded (60 per page) | loaded | every visit | ok |
| `media/page.tsx:290` | text button (Copy URL, per tile) | copy file URL | 1 action | static | every visit | ok |
| `media/page.tsx:298` | icon button (trash, aria-label Delete, per tile) | delete a file | 1 action | static | occasional | ok |
| `media/page.tsx:314` | hand-rolled Prev / Next pagination | page (60 per page) | pages | loaded | occasional | ok |
| `media/page.tsx:409` | drawer footer buttons (Delete, Save) | delete file or save alt text | 2 actions | static | occasional | ok |
| `media/page.tsx:467` | read-only <input> URL + Copy button (:473) | copy file URL from the drawer | 1 action | loaded | occasional | ok |
| `media/page.tsx:496` | raw <textarea> (in ui/Drawer) | alt text of the file | free text | free | occasional | ok |

## /sysuser/products (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `products/page.tsx:102` | ui/prompt (imported as askPrompt) | name of the new product (slug derived from it, saved as draft, then opens the editor) | free text | free | occasional | ok |
| `components/sysuser/product-export-menu.tsx:128` | ui/Button opening a hand-rolled popover panel | open the Export panel (label shows active filter count) | 1 action | static | occasional | ok |
| `products/page.tsx:135` | ui/confirm (danger) | confirm product delete | 2 (Delete / Cancel) | static | rare | ok |
| `components/sysuser/product-export-menu.tsx:146` | ui/Select | export status: All statuses, Published, Draft, Archived | 4 | static | occasional | **wrong fit** |
| `components/sysuser/product-export-menu.tsx:155` | ui/Select searchable | export category | loaded (all categories + All) | loaded | occasional | ok |
| `components/sysuser/product-export-menu.tsx:166` | ui/Select | export element | loaded (6 elements + All) | loaded | rare | ok |
| `components/sysuser/product-export-menu.tsx:175` | ui/Checkbox | export featured only | 2 | static | rare | ok |
| `components/sysuser/product-export-menu.tsx:180` | ui/Checkbox | export new releases only | 2 | static | rare | ok |
| `components/sysuser/product-export-menu.tsx:188` | ui/Checkbox | embed product photos in the workbook | 2 | static | occasional | ok |
| `components/sysuser/product-export-menu.tsx:208` | button row (Reset, Download Excel) | reset export filters or download | 2 actions | static | occasional | ok |
| `products/page.tsx:222` | ui/Button danger (per row) | row action: Delete | 1 action | static | rare | ok |
| `products/page.tsx:241` | button row (ProductExportMenu + ui/Button) | header actions: Export, New product | 2 actions | static | every visit | ok |
| `products/page.tsx:254` | raw <input> search box | search text (name or slug) | free text | free | every visit | ok |
| `products/page.tsx:261` | ui/RadioGroup segmented | status filter: All, Published, Draft, Archived | 4 | static | every visit | ok |
| `products/page.tsx:278` | button row (bulk bar: Set featured, Unfeature, Mark new, Clear new, Cancel) | bulk action on ticked products | 5 actions | static | occasional | **wrong fit** |
| `products/page.tsx:319` | ui/DataTable selectable (native <input type=checkbox> at data-table.tsx:59 and :94) | which rows to bulk-edit (header box = select all on this page) | loaded rows (25 per page) | loaded | occasional | **wrong fit** |
| `products/page.tsx:340` | ui/Pagination (prev/next + page-size ui/Select 10/25/50/100) | page and page size | 4 sizes | static | occasional | ok |

## /sysuser/products/[id] (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/seo-panel.tsx:69` | ui/field TextInput + length counter | SEO title (EN only; seoTitleNe has no input) | free text | free | occasional | ok |
| `components/sysuser/seo-panel.tsx:83` | ui/field Textarea + length counter | SEO description (EN only) | free text | free | occasional | ok |
| `components/sysuser/seo-panel.tsx:99` | ui/field TextInput URL + sysuser/ImageUploader (:104), preview in side card | social / OG image | URL / file / library | loaded | rare | ok |
| `components/sysuser/markdown-editor.tsx:114` | toolbar button row (B, I, H1, H2, H3, List, Quote, Link) | Markdown formatting to wrap around the selection | 8 actions | static | occasional | ok |
| `components/sysuser/seo-panel.tsx:115` | ui/RadioGroup segmented | Twitter card: Summary or Large image | 2 | static | rare | ok |
| `components/sysuser/seo-panel.tsx:130` | ui/field TextInput | canonical URL | free text | free | rare | ok |
| `components/sysuser/seo-panel.tsx:138` | ui/Switch | hide from search engines (noindex) | 2 | static | rare | **wrong fit** |
| `components/sysuser/markdown-editor.tsx:158` | toolbar button -> ui/prompt x2 (image URL, then alt) at :74-88 | image to insert into the description | free text URL | free | occasional | **wrong fit** |
| `components/sysuser/markdown-editor.tsx:159` | toolbar button -> ui/prompt (YouTube/Vimeo URL) at :65-72 | video to embed in the description | free text URL | free | rare | ok |
| `components/sysuser/markdown-editor.tsx:161` | hand-rolled segmented buttons (no aria-pressed) | editor view: Edit, Split, Preview | 3 | static | occasional | ok |
| `products/[id]/page.tsx:491` | ui/confirm (danger) | confirm product delete | 2 | static | rare | ok |
| `products/[id]/page.tsx:598` | button row (ui/Button: Open on site, Delete) | header actions | 2 actions | static | occasional | ok |
| `products/[id]/page.tsx:623` | ui/Tabs (6 tabs) | which part of the product form to show: Overview, Media, Description, Pricing & Variants, Visibility, SEO | 6 | static | per record | ok |
| `products/[id]/page.tsx:636` | sysuser/BilingualField | product name EN + Nepali | free text | free | per record | ok |
| `products/[id]/page.tsx:645` | ui/SlugInput (icon link toggle + input) | URL slug, linked to the name or manual | free text + 2-state link toggle | free | rare | **wrong fit** |
| `products/[id]/page.tsx:655` | ui/field TextInput | product-level SKU | free text | free | rare | ok |
| `products/[id]/page.tsx:672` | custom toggle buttons (aria-pressed), hard-coded list | elements the product belongs to (multi-select) | 6 (hard-coded at :219-226) | static | per record | ok |
| `products/[id]/page.tsx:708` | ui/Select searchable | category | loaded (all categories + None) | loaded | per record | ok |
| `products/[id]/page.tsx:726` | ui/TagInput (no suggestions passed) | search/filter tags | free text (existing tags across the catalog not offered) | free | per record | **wrong fit** |
| `products/[id]/page.tsx:737` | ui/field TextInput | vendor / supplier reference | free text | free | rare | ok |
| `products/[id]/page.tsx:771` | raw <input> (placeholder only, no label) | alt text per gallery photo (EN only; altNe has no input) | free text | free | per record | ok |
| `products/[id]/page.tsx:785` | icon button (star, title only) | which photo is the thumbnail | 1 of N photos | loaded | per record | **wrong fit** |
| `products/[id]/page.tsx:804` | icon buttons up/down (no aria-label) | photo order | move up / move down | static | per record | ok |
| `products/[id]/page.tsx:818` | icon button trash (no aria-label) | remove a photo from the gallery | 1 action | static | occasional | ok |
| `products/[id]/page.tsx:829` | sysuser/ImageUploader multiple (see C-upl-*) | add gallery photos (upload, drop, or pick from library) | files / library (loaded) | loaded | per record | ok |
| `products/[id]/page.tsx:858` | sysuser/ImageUploader accept=audio + remove icon (:848) | sound sample MP3/M4A | file / library | loaded | rare | ok |
| `products/[id]/page.tsx:873` | sysuser/MarkdownEditor | English description (Markdown) | free text | free | per record | ok |
| `products/[id]/page.tsx:878` | raw <textarea> | Nepali description (Markdown) | free text | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:895` | ui/Switch (inverted: on = priceOnEnquiry false) | show the price publicly or 'Price on enquiry' | 2 | static | rare | **wrong fit** |
| `products/[id]/page.tsx:906` | ui/MoneyInput | retail price | number | free | per record | ok |
| `products/[id]/page.tsx:918` | ui/MoneyInput | compare-at (struck-through) price | number | free | occasional | ok |
| `products/[id]/page.tsx:927` | ui/Select | currency: NPR, USD, EUR | 3 | static | rare | **wrong fit** |
| `products/[id]/page.tsx:945` | ui/Switch | list in the wholesale catalogue | 2 | static | rare | **wrong fit** |
| `products/[id]/page.tsx:959` | ui/MoneyInput | base wholesale price | number | free | rare | ok |
| `products/[id]/page.tsx:969` | ui/NumberInput (stepper, min 1) | minimum order quantity | number (small) | free | rare | ok |
| `products/[id]/page.tsx:985` | ui/NumberInput (stepper, min 0) | product-level stock (blank = untracked) | number | free | occasional | ok |
| `products/[id]/page.tsx:1001` | ui/NumberInput (stepper, step 0.1, inputMode numeric) | length | number (decimal) | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:1009` | ui/NumberInput (stepper, step 0.1, inputMode numeric) | width | number (decimal) | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:1017` | ui/NumberInput (stepper, step 0.1, inputMode numeric) | height | number (decimal) | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:1025` | ui/NumberInput (stepper, step 0.1, inputMode numeric) | diameter | number (decimal) | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:1033` | ui/Select | length unit: cm or in | 2 | static | rare | **wrong fit** |
| `products/[id]/page.tsx:1044` | ui/NumberInput (stepper, step 0.1, inputMode numeric) | weight | number (decimal) | free | occasional | **wrong fit** |
| `products/[id]/page.tsx:1052` | ui/Select | weight unit: g or kg | 2 | static | rare | **wrong fit** |
| `products/[id]/page.tsx:1067` | ui/field TextInput | free-form dimension note | free text | free | occasional | ok |
| `products/[id]/page.tsx:1079` | ui/Button | add a variant | 1 action | static | occasional | ok |
| `products/[id]/page.tsx:1097` | ui/field TextInput | variant SKU | free text | free | occasional | ok |
| `products/[id]/page.tsx:1105` | ui/MoneyInput | variant price | number | free | occasional | ok |
| `products/[id]/page.tsx:1122` | ui/NumberInput (stepper, min 0); read-only box for saved variants (:1114) | online opening stock of a new variant | number | free | occasional | ok |
| `products/[id]/page.tsx:1132` | ui/Button danger | remove a variant (applied on save) | 1 action | static | rare | ok |
| `products/[id]/page.tsx:1151` | ui/field TextInput x3 (Label :1151, Color :1160, Size :1168) | variant label, colour and size | free text | free | occasional | ok |
| `products/[id]/page.tsx:1176` | ui/Checkbox | variant active | 2 | static | rare | ok |
| `products/[id]/page.tsx:1191` | ui/Button + ui/field TextInput key/value rows (:1217, :1230) + Remove (:1243) | variant attributes as key/value pairs | free text | free | rare | ok |
| `products/[id]/page.tsx:1269` | ui/RadioGroup card (on the 5th tab) | publish state: Draft, Published, Archived | 3 | static | per record | **wrong fit** |
| `products/[id]/page.tsx:1297` | ui/Switch | featured on homepage | 2 | static | occasional | **wrong fit** |
| `products/[id]/page.tsx:1305` | ui/Switch | new release badge | 2 | static | occasional | **wrong fit** |
| `products/[id]/page.tsx:1380` | ui/StickySaveBar (Save, Discard) + Cmd/Ctrl-S | save or discard all edits | 2 actions | static | per record | ok |

## /sysuser/reviews (weekly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `reviews/page.tsx:108` | ui/Select searchable | product or service the testimonial is about | loaded (all services + all products) | loaded | per record | ok |
| `reviews/page.tsx:117` | ui/Select | where the feedback came from | 5 (WhatsApp, Google, in person, email, other) | static | per record | **wrong fit** |
| `reviews/page.tsx:126` | ui/Select (options are star glyphs) | star rating | 5 (5 to 1 stars) | static | per record | **wrong fit** |
| `reviews/page.tsx:137` | ui/TextInput (required, max 80) | customer name | free text | free | per record | ok |
| `reviews/page.tsx:145` | ui/TextInput (required, max 120) | testimonial title | free text | free | per record | ok |
| `reviews/page.tsx:154` | ui/Textarea (required, max 2000) | what the customer said | free text | free | per record | ok |
| `reviews/page.tsx:164` | ui/Button submit: Add testimonial | publish the testimonial | 1 | static | per record | ok |
| `reviews/page.tsx:210` | ui/confirm (promise dialog, variant danger) | confirm deleting a review | 2 (Confirm / Cancel) | static | occasional | ok |
| `reviews/page.tsx:231` | ui/Tabs (3 Tab) | which reviews to list | 3 (Pending, Approved, All) | static | every visit | ok |
| `reviews/page.tsx:305` | row button stack: Approve \| Unapprove + Delete (ui/Button) | approve, unapprove or delete a review | 2 | static | per record | ok |

## (shared) CurationPicker: used only by /sysuser/homepage (homepage/page.tsx:885, :943; that screen is in another slice) (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/curation-picker.tsx:78` | raw <input> search | search items | free text | free | per record | ok |
| `components/sysuser/curation-picker.tsx:103` | ui/Checkbox per item | include an item (multi-select) | loaded (host items, 10 per page) | loaded | per record | ok |
| `components/sysuser/curation-picker.tsx:114` | icon buttons up/down on checked rows only | order of the picked items | 2 actions per picked item | static | per record | **wrong fit** |
| `components/sysuser/curation-picker.tsx:138` | ui/Pagination | page and page size | 4 sizes | static | occasional | ok |

## (shared) ProductPicker: used by /sysuser/bundles/[id], /sysuser/collections/[id], /sysuser/homepage (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/product-picker.tsx:169` | icon buttons up/down (aria-label, never disabled) | order of picked products | 2 actions per item | static | per record | ok |
| `components/sysuser/product-picker.tsx:185` | icon button X (aria-label Remove) | remove a picked product | 1 action | static | occasional | ok |
| `components/sysuser/product-picker.tsx:198` | ui/Button opening ui/Drawer | open the product picker | 1 action | static | per record | ok |
| `components/sysuser/product-picker.tsx:220` | raw <input> search (autofocus) | search by name, slug or tag | free text | free | per record | ok |
| `components/sysuser/product-picker.tsx:234` | hand-rolled filter pills (FilterPill, no aria-pressed) | element filter | 7 (All + 6 hard-coded) | static | occasional | ok |
| `components/sysuser/product-picker.tsx:256` | hand-rolled filter pills (FilterPill) | tag filter | loaded (Any + up to 24 tags, cut at slice(0,24)) | loaded | occasional | **wrong fit** |
| `components/sysuser/product-picker.tsx:284` | row <button> containing ui/Checkbox (:294) | include or exclude a product (multi-select) | loaded (whole catalog, 25 per page) | loaded | per record | ok |
| `components/sysuser/product-picker.tsx:323` | ui/Pagination (inside a 55vh scroll box) | picker page and size | 4 sizes | static | occasional | ok |

## /sysuser/announcement (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `announcement/page.tsx:82` | ui/Button Save (header) + ui/StickySaveBar (159) | Save the bar | 1 action (two buttons) | static | occasional | ok |
| `announcement/page.tsx:108` | ui/TextInput | Message | free text | free | occasional | ok |
| `announcement/page.tsx:116` | ui/TextInput (free-text path) | Where the bar links to | free text (in practice a site page, product, bundle or collection) | free | occasional | **wrong fit** |
| `announcement/page.tsx:128` | ui/ColorPicker | Background colour | colour (presets + custom) | free | occasional | ok |
| `announcement/page.tsx:134` | ui/ColorPicker | Text colour | colour (presets + custom) | free | occasional | ok |
| `announcement/page.tsx:143` | ui/Switch (applied on Save) | Visitors may dismiss the bar | 2 | static | rare | **wrong fit** |
| `announcement/page.tsx:150` | ui/Switch (applied on Save, last control on the page) | Whether the bar is live | 2 | static | occasional | **wrong fit** |

## /sysuser/bundles (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `bundles/page.tsx:69` | ui/prompt (imported as askPrompt) | title of the new bundle | free text | free | occasional | ok |
| `bundles/page.tsx:92` | ui/confirm (danger) | confirm bundle delete | 2 | static | rare | ok |
| `bundles/page.tsx:114` | sysuser/form Button (old kit) | header action: New bundle | 1 action | static | occasional | ok |
| `bundles/page.tsx:120` | raw <input> search box | search by title, slug or product name | free text | free | every visit | ok |
| `bundles/page.tsx:168` | sysuser/form Button danger (per row) | row action: Delete | 1 action | static | rare | ok |
| `bundles/page.tsx:181` | ui/Pagination | page and page size | 4 sizes | static | occasional | ok |

## /sysuser/bundles/[id] (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `bundles/[id]/page.tsx:105` | ui/confirm (danger) | confirm bundle delete | 2 | static | rare | ok |
| `bundles/[id]/page.tsx:128` | button row (sysuser/form Button: Delete, Save) | header actions | 2 actions | static | per record | ok |
| `bundles/[id]/page.tsx:142` | sysuser/BilingualField | bundle title EN + Nepali | free text | free | per record | ok |
| `bundles/[id]/page.tsx:150` | sysuser/form TextInput (old kit) | URL slug | free text | free | rare | **wrong fit** |
| `bundles/[id]/page.tsx:156` | sysuser/BilingualField multiline | bundle description EN + Nepali | free text | free | occasional | ok |
| `bundles/[id]/page.tsx:166` | sysuser/form TextInput type=number (native) | bundle price (NPR) | number | free | per record | **wrong fit** |
| `bundles/[id]/page.tsx:175` | sysuser/form TextInput type=number (native) | compare-at price | number | free | occasional | **wrong fit** |
| `bundles/[id]/page.tsx:190` | sysuser/form TextInput URL + sysuser/ImageUploader (:196) | bundle thumbnail image | URL / file / library | loaded | occasional | **wrong fit** |
| `bundles/[id]/page.tsx:202` | sysuser/ProductPicker (see C-pp-*) | products in the bundle, in order | loaded (whole catalog) | loaded | per record | ok |

## /sysuser/collections (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `collections/page.tsx:69` | ui/prompt (imported as askPrompt) | title of the new collection | free text | free | occasional | ok |
| `collections/page.tsx:92` | ui/confirm (danger) | confirm collection delete | 2 | static | rare | ok |
| `collections/page.tsx:114` | sysuser/form Button (old kit) | header action: New collection | 1 action | static | occasional | ok |
| `collections/page.tsx:120` | raw <input> search box | search by title, slug or subtitle | free text | free | every visit | ok |
| `collections/page.tsx:165` | sysuser/form Button danger (per row) | row action: Delete | 1 action | static | rare | ok |
| `collections/page.tsx:178` | ui/Pagination | page and page size | 4 sizes | static | occasional | ok |

## /sysuser/collections/[id] (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `collections/[id]/page.tsx:93` | ui/confirm (danger) | confirm collection delete | 2 | static | rare | ok |
| `collections/[id]/page.tsx:116` | button row (sysuser/form Button: Delete, Save) | header actions | 2 actions | static | per record | ok |
| `collections/[id]/page.tsx:130` | sysuser/BilingualField | collection title EN + Nepali | free text | free | per record | ok |
| `collections/[id]/page.tsx:138` | sysuser/form TextInput (old kit) | URL slug | free text | free | rare | **wrong fit** |
| `collections/[id]/page.tsx:144` | sysuser/BilingualField multiline | subtitle EN + Nepali | free text | free | occasional | ok |
| `collections/[id]/page.tsx:154` | sysuser/form TextInput URL + sysuser/ImageUploader (:160) | hero image | URL / file / library | loaded | occasional | **wrong fit** |
| `collections/[id]/page.tsx:166` | sysuser/ProductPicker (see C-pp-*) | products in the collection, in order | loaded (whole catalog) | loaded | per record | ok |

## /sysuser/faqs (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `faqs/page.tsx:155` | ui/confirm (danger) | confirm deleting a question | 2 | static | rare | ok |
| `faqs/page.tsx:176` | ui/Button (header New question; also in empty state at 188) | start a new question | 1 action | static | occasional | ok |
| `faqs/page.tsx:198` | native <input> search box | search questions and answers | free text | free | occasional | ok |
| `faqs/page.tsx:206` | ui/Select (filter) | topic filter | 8 (All + 7 topics) | static | occasional | ok |
| `faqs/page.tsx:232` | ui/Badge (read-only published / hidden) | whether the question is live | 2 | static | occasional | **wrong fit** |
| `faqs/page.tsx:236` | row actions: ui/Button Edit, ui/Button danger Delete | edit or delete a question | 2 actions | static | per record | ok |
| `faqs/page.tsx:262` | drawer footer: ui/Button Cancel, Save | cancel or save | 2 actions | static | per record | ok |
| `faqs/page.tsx:270` | sysuser/BilingualField | question (EN + Nepali) | free text | free | per record | ok |
| `faqs/page.tsx:280` | sysuser/BilingualField multiline | answer (EN + Nepali, Markdown) | free text | free | per record | ok |
| `faqs/page.tsx:292` | ui/Select | topic (FAQ page section) | 7 | static | per record | ok |
| `faqs/page.tsx:299` | ui/Select searchable | where it shows (FAQ page or a product category) | loaded (FAQ page + product categories) | loaded | occasional | ok |
| `faqs/page.tsx:312` | ui/TextInput type=number | sort position | number | free | occasional | **wrong fit** |
| `faqs/page.tsx:320` | ui/Switch (saved with the form) | show on home page | 2 | static | occasional | **wrong fit** |
| `faqs/page.tsx:328` | ui/Switch (saved with the form) | published | 2 | static | occasional | **wrong fit** |

## /sysuser/pages/[slug] (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `pages/[slug]/page.tsx:99` | ui/confirm (danger) | confirm deleting the page | 2 | static | rare | ok |
| `pages/[slug]/page.tsx:122` | button row (sysuser/form Button): Delete, Save | delete the page or save edits | 2 actions | static | per record | ok |
| `pages/[slug]/page.tsx:136` | sysuser/BilingualField | page title (EN + Nepali) | free text | free | per record | ok |
| `pages/[slug]/page.tsx:144` | sysuser/form TextInput | page slug (URL) | free text | free | rare | **wrong fit** |
| `pages/[slug]/page.tsx:151` | sysuser/MarkdownEditor (inner controls listed under /sysuser/blog/[id]) | page body in English | free text | free | per record | ok |
| `pages/[slug]/page.tsx:156` | native <textarea> (8 rows) | page body in Nepali | free text | free | per record | **wrong fit** |
| `pages/[slug]/page.tsx:169` | sysuser/SeoPanel (inner controls listed under /sysuser/blog/[id]) | search and social settings | group | free | occasional | ok |

## /sysuser/services (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `services/page.tsx:181` | ui/prompt (askPrompt) with validate | new service name (slug is made from it) | free text | free | rare | ok |
| `services/page.tsx:216` | ui/confirm (danger) | confirm deleting a service | 2 | static | rare | ok |
| `services/page.tsx:238` | sysuser/form Button (+ New service) | start a new service | 1 action | static | rare | ok |
| `services/page.tsx:244` | native <input> search box | search services | free text | free | occasional | ok |
| `services/page.tsx:279` | sysuser/ReorderControls (up/down per table row, saves at once) | service order | 2 actions per row | static | occasional | **wrong fit** |
| `services/page.tsx:302` | row actions: name link + sysuser/form Button danger (Delete) | open or delete a service | 2 actions | static | rare | ok |
| `services/page.tsx:317` | ui/Pagination (prev/next + page-size ui/Select) | page, and rows per page | 4 page sizes | static | rare | ok |
| `services/page.tsx:326` | ui/Accordion (collapsed) holding a second reorder list with sysuser/ReorderControls (345) | service order (compact list) | 2 actions per row | static | occasional | ok |

## /sysuser/services/[slug] (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `services/[slug]/page.tsx:126` | ui/confirm (danger) | confirm deleting the service | 2 | static | rare | ok |
| `services/[slug]/page.tsx:147` | button row (sysuser/form Button): Delete, Save | delete the service or save edits | 2 actions | static | per record | ok |
| `services/[slug]/page.tsx:159` | sysuser/BilingualField | service name (EN + Nepali) | free text | free | per record | ok |
| `services/[slug]/page.tsx:167` | sysuser/form Select (native <select>) | element | 6 | static | rare | ok |
| `services/[slug]/page.tsx:185` | sysuser/BilingualField | duration text (EN + Nepali) | free text | free | per record | ok |
| `services/[slug]/page.tsx:193` | sysuser/form TextInput type=number | price per session (NPR) | number (money) | free | per record | **wrong fit** |
| `services/[slug]/page.tsx:206` | sysuser/form TextInput (URL only) | hero image URL | free text | free | occasional | **wrong fit** |
| `services/[slug]/page.tsx:211` | sysuser/BilingualField multiline | summary (EN + Nepali) | free text | free | per record | ok |
| `services/[slug]/page.tsx:220` | sysuser/form Textarea (one bullet per line) | what to expect (English only) | free text | free | occasional | ok |
| `services/[slug]/page.tsx:229` | sysuser/form TextInput (comma-separated slugs) | related products | loaded (all products) | free | occasional | **wrong fit** |
| `services/[slug]/page.tsx:238` | sysuser/SeoPanel (inner controls listed under /sysuser/blog/[id]) | search and social settings | group | free | occasional | ok |

## /sysuser/site (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/link-destination-picker.tsx:79` | trigger button showing current href (+ 'ext' tag) | open the destination picker | 1 action | static | rare | ok |
| `components/sysuser/nav-editor.tsx:145` | sysuser/LinkDestinationPicker via HrefPicker (dialog) | logo destination | loaded (site targets) + custom URL | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:157` | CtaPair x5 (hero primary 157, hero secondary 162, view-all buttons 183/188/193) | label, destination and new-tab for five homepage buttons | group | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:170` | sysuser/LinkDestinationPicker via HrefPicker | hero scroll-down link destination | loaded + custom URL | loaded | rare | **wrong fit** |
| `components/sysuser/link-destination-picker.tsx:204` | vertical kind list (9 kinds + Custom URL at 231) with per-kind search (287) | which kind of page to link to (Sections, Pages, Products, Categories, Collections, Energy services, Stories, Nature, Bundles, Custom URL) | 10 | loaded | rare | **wrong fit** |
| `components/sysuser/nav-editor.tsx:205` | ui/Button secondary (Add link, header nav) | add a header link | 1 action | static | rare | ok |
| `components/sysuser/nav-editor.tsx:223` | SortableLinkList (header 223, legal 304, each footer column 660) | ordered list of links | group | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:237` | ui/TextInput | login link label | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:245` | sysuser/LinkDestinationPicker via HrefPicker x3 (login 245, search 251, wishlist 257) | where the header login / search / wishlist icons go, or hide them | loaded + custom URL | loaded | rare | **wrong fit** |
| `components/sysuser/link-destination-picker.tsx:249` | ui/TextInput (Custom URL tab, hidden for HrefPicker) | link label | free text | free | rare | ok |
| `components/sysuser/link-destination-picker.tsx:260` | ui/TextInput (Custom URL tab) | custom URL / mailto / tel | free text | free | rare | ok |
| `components/sysuser/link-destination-picker.tsx:266` | ui/Switch sm (Custom URL tab) | open in new tab | 2 | static | rare | ok |
| `components/sysuser/nav-editor.tsx:271` | ui/Button secondary (Add column, disabled at 3) | add a footer column | 1 action | static | rare | ok |
| `components/sysuser/link-destination-picker.tsx:273` | ui/Button primary (Use this URL, disabled when empty) | confirm the custom URL | 1 action | static | rare | ok |
| `components/sysuser/link-destination-picker.tsx:287` | native <input> search (per kind, autofocus) | filter targets of the selected kind | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:295` | ui/TextInput | footer italic quote (English only) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:313` | ui/Button secondary (Add legal link) | add a legal link | 1 action | static | rare | ok |
| `components/sysuser/link-destination-picker.tsx:320` | list of target buttons (current one marked) | the destination | loaded (site targets) | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:354` | sysuser/LinkDestinationPicker via HrefPicker opening on Custom URL (x5 socials) | social profile URL (Instagram, TikTok, Facebook, YouTube, WhatsApp) | free text URL | free | rare | **wrong fit** |
| `components/sysuser/nav-editor.tsx:378` | ui/TextInput | product 'Enquire on WhatsApp' button label (English only) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:386` | ui/TextInput | floating WhatsApp button label (English only) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:394` | ui/TextInput | newsletter subscribe button label | free text | free | rare | **wrong fit** |
| `site/page.tsx:482` | ui/Button (header Save, disabled until dirty) | save the whole site config | 1 action | static | every visit | ok |
| `site/page.tsx:489` | ui/Tabs (6: Brand, Home copy, Navigation, Contact, SEO, Locale) | which settings group to see | 6 | static | every visit | ok |
| `site/page.tsx:491` | Home copy tab content: 73 sysuser/BilingualField (146 inputs) + 5 lists in 11 Cards on one scroll | which home/sub-page text to edit | ~90 fields | static | occasional | **wrong fit** |
| `site/page.tsx:502` | ui/TextInput | site name | free text | free | rare | ok |
| `site/page.tsx:508` | ui/TextInput | tagline | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:508` | drag handle button (dnd-kit, pointer + keyboard) | link order | drag | static | rare | ok |
| `components/sysuser/nav-editor.tsx:518` | ui/TextInput (per link row) | link label (English only) | free text | free | rare | ok |
| `site/page.tsx:520` | ui/TextInput | logo URL | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:523` | sysuser/LinkDestinationPicker (per link row) | link destination | loaded (site targets) + custom URL | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:528` | ui/Switch sm 'External' (per link row, saved with the form) | open in new tab | 2 | static | rare | **wrong fit** |
| `site/page.tsx:529` | sysuser/ImageUploader | logo file | loaded (media library) | loaded | rare | ok |
| `components/sysuser/nav-editor.tsx:536` | icon button Remove (aria-label Remove) | remove a link | 1 action | static | rare | ok |
| `site/page.tsx:550` | ui/TextInput | favicon URL | free text | free | rare | ok |
| `site/page.tsx:562` | sysuser/ImageUploader (accept image/*) | favicon file | loaded (media library) | loaded | rare | ok |
| `site/page.tsx:589` | ui/ColorPicker x3 (primary, secondary, accent) | brand colours | colour (HSL + hex + presets) | free | rare | **wrong fit** |
| `site/page.tsx:614` | sysuser/BilingualField | home copy: Eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:623` | sysuser/BilingualField | home copy: CTA label (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:633` | sysuser/BilingualField | home copy: Title (EN + Nepali) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:638` | drag handle button (column) | footer column order | drag | static | rare | ok |
| `site/page.tsx:642` | sysuser/BilingualField multiline | home copy: Subtitle (EN + Nepali) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:649` | ui/TextInput | footer column heading (English only) | free text | free | rare | ok |
| `site/page.tsx:653` | ui/TextInput | hero CTA link (Home copy) | free text (site path) | free | rare | **wrong fit** |
| `components/sysuser/nav-editor.tsx:656` | ui/Button danger icon-only (no aria-label) | remove a footer column | 1 action | static | rare | ok |
| `site/page.tsx:661` | sysuser/BilingualField | home copy: Floating chip (top-left) (EN + Nepali) | free text | free | rare | **wrong fit** |
| `components/sysuser/nav-editor.tsx:667` | ui/Button secondary (Add link, per column) | add a link to a column | 1 action | static | rare | ok |
| `site/page.tsx:670` | sysuser/BilingualField | home copy: Floating chip (bottom-right) (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:680` | sysuser/BilingualField | home copy: Card caption title (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:689` | sysuser/BilingualField multiline | home copy: Card caption text (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:705` | ui/TextInput (per hero stat row) | hero stat value (English only) | free text | free | rare | ok |
| `site/page.tsx:718` | ui/TextInput (per hero stat row) | hero stat label (English only) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:723` | ui/TextInput (inside CtaPair) | button label (English only) | free text | free | rare | ok |
| `components/sysuser/nav-editor.tsx:729` | sysuser/LinkDestinationPicker (inside CtaPair) | button destination | loaded (site targets) + custom URL | loaded | rare | ok |
| `site/page.tsx:730` | ui/Button danger (Remove stat) | remove a hero stat | 1 action | static | rare | ok |
| `components/sysuser/nav-editor.tsx:736` | ui/Switch sm (inside CtaPair, saved with the form) | open in new tab | 2 | static | rare | **wrong fit** |
| `site/page.tsx:744` | ui/Button secondary (+ Add stat) | add a hero stat | 1 action | static | rare | ok |
| `site/page.tsx:783` | ui/Button danger (Remove card) | remove a brand-strip card | 1 action | static | rare | ok |
| `site/page.tsx:797` | ui/TextInput (per card) | brand-strip card title (English only) | free text | free | rare | ok |
| `site/page.tsx:810` | ui/Textarea (per card) | brand-strip card body (English only) | free text | free | rare | ok |
| `site/page.tsx:825` | ui/Button secondary (+ Add card) | add a brand-strip card | 1 action | static | rare | ok |
| `site/page.tsx:846` | sysuser/BilingualField multiline | home copy: Quote (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:856` | sysuser/BilingualField | home copy: Subline (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:873` | sysuser/BilingualField | home copy: Offers eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:882` | sysuser/BilingualField | home copy: Offers heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:891` | sysuser/BilingualField | home copy: Campaign eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:901` | sysuser/BilingualField | home copy: Campaign heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:910` | sysuser/BilingualField multiline | home copy: Campaign blurb (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:920` | sysuser/BilingualField multiline | home copy: Campaign note (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:930` | sysuser/BilingualField | home copy: Member price prefix (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:942` | sysuser/BilingualField | home copy: Campaign CTA label (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:956` | sysuser/BilingualField | home copy: Eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:965` | sysuser/BilingualField | home copy: Heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:974` | sysuser/BilingualField multiline | home copy: Blurb (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:984` | sysuser/BilingualField multiline | home copy: Footer note (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:994` | sysuser/BilingualField | home copy: Percent prefix (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1020` | ui/Button danger (Remove item) | remove a trust-band item | 1 action | static | rare | ok |
| `site/page.tsx:1034` | ui/TextInput (per item) | trust-band item title (English only) | free text | free | rare | ok |
| `site/page.tsx:1047` | ui/Textarea (per item) | trust-band item body (English only) | free text | free | rare | ok |
| `site/page.tsx:1062` | ui/Button secondary (+ Add item) | add a trust-band item | 1 action | static | rare | ok |
| `site/page.tsx:1083` | sysuser/BilingualField | home copy: Eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1092` | sysuser/BilingualField | home copy: Heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1101` | sysuser/BilingualField | home copy: Passport quote (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1110` | sysuser/BilingualField | home copy: CTA label (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1119` | sysuser/BilingualField multiline | home copy: WhatsApp note (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1134` | ui/Textarea (one paragraph per line, split on every keystroke) | Who we are paragraphs (English only) | free text list | free | rare | **wrong fit** |
| `site/page.tsx:1154` | sysuser/BilingualField | home copy: Eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1163` | sysuser/BilingualField | home copy: Heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1172` | sysuser/BilingualField multiline | home copy: Lede (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1183` | ui/Textarea (one benefit per line, split on every keystroke) | Member Circle benefits (English only) | free text list | free | rare | **wrong fit** |
| `site/page.tsx:1198` | sysuser/BilingualField | home copy: Form heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1209` | sysuser/BilingualField multiline | home copy: Form description (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1221` | sysuser/BilingualField | home copy: Name field label (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1232` | sysuser/BilingualField | home copy: WhatsApp field label (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1243` | sysuser/BilingualField | home copy: Submit button label (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1254` | sysuser/BilingualField | home copy: Fine print (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1265` | sysuser/BilingualField | home copy: Success heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1277` | sysuser/BilingualField multiline | home copy: Success message (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1294` | sysuser/BilingualField | home copy: Elements heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1303` | sysuser/BilingualField | home copy: Elements subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1312` | sysuser/BilingualField | home copy: Categories eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1321` | sysuser/BilingualField | home copy: Categories heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1330` | sysuser/BilingualField | home copy: Categories subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1339` | sysuser/BilingualField | home copy: New releases eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1348` | sysuser/BilingualField | home copy: New releases heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1357` | sysuser/BilingualField | home copy: New releases subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1366` | sysuser/BilingualField | home copy: Featured story eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1375` | sysuser/BilingualField | home copy: Featured story heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1384` | sysuser/BilingualField multiline | home copy: Featured story subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1394` | sysuser/BilingualField | home copy: Services eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1403` | sysuser/BilingualField | home copy: Services heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1412` | sysuser/BilingualField multiline | home copy: Services subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1430` | sysuser/BilingualField | home copy: Nature page eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1439` | sysuser/BilingualField | home copy: Nature page heading (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:1448` | sysuser/BilingualField multiline | home copy: Nature page subheading (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:1458` | sysuser/BilingualField | home copy: Energy page eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1467` | sysuser/BilingualField | home copy: Energy page heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1476` | sysuser/BilingualField multiline | home copy: Energy page subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1486` | sysuser/BilingualField | home copy: Energy empty state (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1496` | sysuser/BilingualField | home copy: Stories page eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1505` | sysuser/BilingualField | home copy: Stories page heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1514` | sysuser/BilingualField multiline | home copy: Stories page subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1527` | ui/Textarea | Stories page Nepali couplet | free text | free | rare | ok |
| `site/page.tsx:1536` | sysuser/BilingualField | home copy: Bundles page eyebrow (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1545` | sysuser/BilingualField | home copy: Bundles page heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1554` | sysuser/BilingualField multiline | home copy: Bundles page subheading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1564` | sysuser/BilingualField | home copy: Contact page heading (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1573` | sysuser/BilingualField | home copy: Contact page subheading (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:1582` | sysuser/BilingualField multiline | home copy: Contact response note (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1597` | sysuser/BilingualField | home copy: Newsletter heading (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:1606` | sysuser/BilingualField | home copy: Newsletter description (EN + Nepali) | free text | free | rare | **wrong fit** |
| `site/page.tsx:1615` | sysuser/BilingualField multiline | home copy: Footer tagline (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1625` | sysuser/BilingualField | home copy: Footer copyright line (EN + Nepali) | free text | free | rare | ok |
| `site/page.tsx:1638` | sysuser/NavEditor (inner controls D-site entries for nav-editor.tsx and link-destination-picker.tsx) | header, footer, hero and section links | group | loaded | rare | ok |
| `site/page.tsx:1648` | ui/TextInput (plain text, no type=email) | contact email | free text | free | rare | ok |
| `site/page.tsx:1659` | ui/TextInput (plain text, no inputMode=tel) | contact phone | free text (phone) | free | rare | ok |
| `site/page.tsx:1672` | ui/Textarea | contact address | free text | free | rare | ok |
| `site/page.tsx:1688` | ui/TextInput per existing social key (Object.entries) | social handles for structured data | free text | free | rare | **wrong fit** |
| `site/page.tsx:1702` | ui/TextInput | default SEO title | free text | free | rare | **wrong fit** |
| `site/page.tsx:1714` | ui/Textarea | default SEO description | free text | free | rare | **wrong fit** |
| `site/page.tsx:1729` | ui/TextInput | default OG image URL | free text | free | rare | ok |
| `site/page.tsx:1738` | sysuser/ImageUploader | default OG image file | loaded (media library) | loaded | rare | ok |
| `site/page.tsx:1757` | ui/TextInput | currency code | free text | free | rare | **wrong fit** |
| `site/page.tsx:1765` | ui/TextInput | default language code | free text (2 known values: en, ne) | free | rare | **wrong fit** |
| `site/page.tsx:1776` | ui/TextInput (comma-separated, split on every keystroke) | enabled languages | free text (2 known values) | free | rare | **wrong fit** |
| `site/page.tsx:1794` | ui/StickySaveBar (Save only, no Discard) | save edits | 1 action | static | every visit | ok |

## /sysuser/staff (monthly)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `staff/page.tsx:184` | ui/Button (header) | Open the New staff dialog | 1 action | static | occasional | ok |
| `staff/page.tsx:203` | ui/DataTable onRowClick (whole row opens edit) | Which staff member to edit | loaded (staff rows) | loaded | occasional | ok |
| `staff/page.tsx:214` | dialog footer button row (Cancel, Save) | Save or cancel | 2 actions | static | occasional | ok |
| `staff/page.tsx:226` | ui/TextInput | Name | free text | free | occasional | ok |
| `staff/page.tsx:233` | ui/TextInput (text, no type=tel) | Phone number | free text (phone) | free | occasional | **wrong fit** |
| `staff/page.tsx:243` | ui/TextInput (text, no inputMode) | Telegram numeric user ID | free text (digits) | free | occasional | **wrong fit** |
| `staff/page.tsx:255` | ui/Select (placeholder '- Floater -', no empty option) | Default showroom, or none for a floater | loaded (~3 showrooms; 'Floater' exists only as placeholder) | loaded | occasional | **wrong fit** |
| `staff/page.tsx:262` | ui/Switch (submitted with the form) | Active or inactive | 2 | static | rare | **wrong fit** |

## (shared) ReorderControls: used by /sysuser/categories, /sysuser/elements, showrooms, services (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `components/sysuser/reorder-row.tsx:31` | two icon buttons (aria-label Move up / Move down, disabled at ends) | move one step up or down | 2 actions | static | rare | ok |

## /sysuser/account (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `account/page.tsx:57` | sysuser/form TextInput type=password (old kit) | Current password | free text | free | rare | ok |
| `account/page.tsx:66` | sysuser/form TextInput type=password (old kit), minLength 8 | New password | free text | free | rare | ok |
| `account/page.tsx:76` | sysuser/form TextInput type=password (old kit) | Confirm new password | free text | free | rare | ok |
| `account/page.tsx:97` | sysuser/form Button (old kit, submit) | Submit the change | 1 action | static | rare | ok |

## /sysuser/blog/categories (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `blog/categories/page.tsx:112` | ui/confirm (danger) | confirm deleting a category | 2 | static | rare | ok |
| `blog/categories/page.tsx:135` | ui/Button (header New category; also in empty state at 147) | start a new category | 1 action | static | rare | ok |
| `blog/categories/page.tsx:156` | native <input> search box | search categories | free text | free | occasional | ok |
| `blog/categories/page.tsx:178` | row actions: ui/Button Edit, ui/Button danger Delete | edit or delete a category | 2 actions | static | occasional | ok |
| `blog/categories/page.tsx:197` | ui/Pagination (prev/next + page-size ui/Select) | page, and rows per page | 4 page sizes | static | rare | ok |
| `blog/categories/page.tsx:214` | drawer footer: ui/Button Cancel, Save | cancel or save the drawer | 2 actions | static | per record | ok |
| `blog/categories/page.tsx:227` | sysuser/BilingualField | category name (EN + Nepali) | free text | free | per record | ok |
| `blog/categories/page.tsx:246` | ui/SlugInput | category slug | free text | free | per record | **wrong fit** |
| `blog/categories/page.tsx:256` | ui/Textarea | description in English | free text | free | per record | ok |
| `blog/categories/page.tsx:268` | ui/Textarea | description in Nepali | free text | free | per record | ok |

## /sysuser/blog/tags (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `blog/tags/page.tsx:61` | ui/prompt (askPrompt) with validate | new tag name | free text | free | rare | ok |
| `blog/tags/page.tsx:87` | ui/confirm (danger) | confirm removing a tag from all posts | 2 | static | rare | ok |
| `blog/tags/page.tsx:130` | native <input> search box | search tags | free text | free | occasional | ok |
| `blog/tags/page.tsx:150` | row actions: ui/Button Rename, ui/Button danger Delete | rename or delete a tag | 2 actions | static | occasional | ok |
| `blog/tags/page.tsx:170` | ui/Pagination (prev/next + page-size ui/Select) | page, and rows per page | 4 page sizes | static | rare | ok |

## /sysuser/categories (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `categories/page.tsx:98` | ui/prompt (imported as askPrompt) | name of the new category | free text | free | rare | ok |
| `categories/page.tsx:131` | ui/confirm (danger) | confirm category delete | 2 | static | rare | ok |
| `categories/page.tsx:185` | sysuser/form Button ('+ New') | header action: new category | 1 action | static | rare | ok |
| `categories/page.tsx:191` | raw <input> search box | search by name or slug | free text | free | occasional | ok |
| `categories/page.tsx:216` | sysuser/form TextInput (old kit) | category slug | free text | free | rare | **wrong fit** |
| `categories/page.tsx:226` | sysuser/BilingualField | category name EN + Nepali | free text | free | rare | ok |
| `categories/page.tsx:242` | sysuser/ReorderControls (per edit card) | move a category up or down | 2 actions | static | rare | **wrong fit** |
| `categories/page.tsx:250` | sysuser/form Button row (Save, '✕' delete) | save this row / delete this row | 2 actions per row | static | rare | **wrong fit** |
| `categories/page.tsx:257` | sysuser/form TextInput (URL) | category image | free text URL | free | rare | **wrong fit** |
| `categories/page.tsx:274` | ui/Pagination | page and page size | 4 sizes | static | rare | ok |
| `categories/page.tsx:283` | ui/Accordion (open by default) + sysuser/ReorderControls (:302) | category order in a compact sorted list | 2 actions per row | loaded | rare | ok |

## /sysuser/elements (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `elements/page.tsx:132` | ui/confirm (danger) | confirm element delete | 2 | static | rare | ok |
| `elements/page.tsx:163` | raw <input> search box | search by name or slug | free text | free | rare | ok |
| `elements/page.tsx:184` | sysuser/ReorderControls (per card) | move an element up or down | 2 actions | static | rare | **wrong fit** |
| `elements/page.tsx:191` | sysuser/form Button danger | delete an element | 1 action | static | rare | ok |
| `elements/page.tsx:201` | sysuser/form TextInput readOnly | slug (display only) | read-only | loaded | rare | ok |
| `elements/page.tsx:204` | sysuser/form TextInput | icon glyph shown on storefront chips | free text | free | rare | ok |
| `elements/page.tsx:214` | sysuser/form TextInput | accent colour (hex) | free text | free | rare | **wrong fit** |
| `elements/page.tsx:224` | sysuser/form Button (per card) | save this element | 1 action | static | rare | ok |
| `elements/page.tsx:227` | sysuser/BilingualField | element name EN + Nepali | free text | free | rare | ok |
| `elements/page.tsx:243` | sysuser/BilingualField | nature source EN + Nepali | free text | free | rare | ok |
| `elements/page.tsx:259` | sysuser/BilingualField multiline | energy description EN + Nepali | free text | free | rare | ok |
| `elements/page.tsx:281` | ui/Pagination | page and page size | 4 sizes | static | rare | ok |
| `elements/page.tsx:290` | ui/Accordion (collapsed) + sysuser/ReorderControls (:309) | element order in a compact sorted list | 2 actions per row | loaded | rare | ok |

## /sysuser/mcp-tokens (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `mcp-tokens/page.tsx:69` | ui/confirm (danger) | Confirm revoking a token | 2 | static | rare | ok |
| `mcp-tokens/page.tsx:93` | ui/confirm (danger) | Confirm revoking an idle client | 2 | static | rare | ok |
| `mcp-tokens/page.tsx:123` | ui/prompt (askPrompt modal) | Nickname for a connection | free text | free | rare | ok |
| `mcp-tokens/page.tsx:193` | icon-only button (title 'Copy') | Copy the endpoint URL | 1 action | static | rare | ok |
| `mcp-tokens/page.tsx:268` | button row per connection (Rename, Revoke) | Rename or revoke a live connection | 2 actions | static | rare | ok |
| `mcp-tokens/page.tsx:311` | ui/Button (Revoke, idle grant row) | Revoke an idle connection | 1 action | static | rare | ok |

## /sysuser/modules (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `modules/page.tsx:140` | ui/Button Save (header) + ui/StickySaveBar (174) | Save all switches | 1 action (two buttons) | static | rare | ok |
| `modules/page.tsx:163` | ui/Switch x25 (rendered in a loop over 3 groups; applied only on Save) | Whether each site section or feature is on | 2 each, 25 switches | static | rare | **wrong fit** |

## /sysuser/oauth-consent (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `oauth-consent/oauth-consent-client.tsx:143` | ui/Select | Role granted to the connecting client | 3 (Viewer, Editor, Owner) | static | rare | **wrong fit** |
| `oauth-consent/oauth-consent-client.tsx:154` | button row (Deny, Approve) | Approve or deny the connection | 2 actions | static | rare | ok |

## /sysuser/pages (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `pages/page.tsx:34` | window.prompt | new page slug | free text | free | rare | **wrong fit** |
| `pages/page.tsx:36` | window.prompt | new page title | free text | free | rare | **wrong fit** |
| `pages/page.tsx:50` | ui/confirm (danger) | confirm deleting a page | 2 | static | rare | ok |
| `pages/page.tsx:72` | sysuser/form Button (+ New page) | start a new page | 1 action | static | rare | ok |
| `pages/page.tsx:106` | row actions: slug link + sysuser/form Button danger (Delete) | open or delete a page | 2 actions | static | rare | ok |

## /sysuser/practitioners (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `practitioners/page.tsx:136` | ui/confirm (danger) | confirm deleting a practitioner | 2 | static | rare | ok |
| `practitioners/page.tsx:154` | ui/Button (header New practitioner; also in empty state at 166) | start a new practitioner | 1 action | static | rare | ok |
| `practitioners/page.tsx:200` | ui/Badge (read-only published / hidden) | whether the practitioner is live | 2 | static | occasional | **wrong fit** |
| `practitioners/page.tsx:204` | row actions: ui/Button Edit, ui/Button danger Delete | edit or delete a practitioner | 2 actions | static | occasional | ok |
| `practitioners/page.tsx:227` | drawer footer: ui/Button Cancel, Save | cancel or save | 2 actions | static | per record | ok |
| `practitioners/page.tsx:235` | sysuser/BilingualField | name (EN + Nepali) | free text | free | per record | ok |
| `practitioners/page.tsx:243` | sysuser/BilingualField | role (EN + Nepali) | free text | free | per record | ok |
| `practitioners/page.tsx:251` | sysuser/BilingualField multiline | bio (EN + Nepali, Markdown) | free text | free | per record | ok |
| `practitioners/page.tsx:261` | sysuser/BilingualField multiline | training and certifications (EN + Nepali) | free text | free | per record | ok |
| `practitioners/page.tsx:276` | sysuser/ImageUploader (upload or library) | photo | loaded (media library) | loaded | per record | ok |
| `practitioners/page.tsx:281` | ui/Button secondary (Remove photo) | clear the photo | 1 action | static | rare | ok |
| `practitioners/page.tsx:290` | ui/Checkbox list | services this person leads (multi-select) | loaded (services, few) | loaded | per record | ok |
| `practitioners/page.tsx:304` | ui/TextInput type=number | sort position | number | free | rare | **wrong fit** |
| `practitioners/page.tsx:312` | ui/Switch (saved with the form) | published | 2 | static | occasional | **wrong fit** |

## /sysuser/redirects (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `redirects/page.tsx:120` | ui/confirm (danger) | Confirm deleting a redirect | 2 | static | rare | ok |
| `redirects/page.tsx:137` | ui/Button (header; repeated in empty state at 149) | Open the New redirect drawer | 1 action | static | rare | ok |
| `redirects/page.tsx:158` | native <input> with search icon (raw, client-side, debounced) | Search text over from path, to path, note | free text | free | occasional | ok |
| `redirects/page.tsx:177` | ui/Badge on/off (read-only) | Whether a redirect is enabled | 2 | static | occasional | **wrong fit** |
| `redirects/page.tsx:182` | button row per redirect (Edit, Delete) | Edit or delete a redirect | 2 actions | static | rare | ok |
| `redirects/page.tsx:201` | ui/Pagination (prev/next + per-page ui/Select) | Page and page size (client-side) | 4 page sizes | static | occasional | ok |
| `redirects/page.tsx:217` | drawer footer button row (Cancel, Save) | Save or cancel | 2 actions | static | rare | ok |
| `redirects/page.tsx:230` | ui/TextInput | Old path | free text | free | rare | ok |
| `redirects/page.tsx:242` | ui/TextInput (free-text path) | New destination path | free text (in practice an existing page or product) | free | rare | **wrong fit** |
| `redirects/page.tsx:255` | ui/Select | HTTP status code | 4 (308, 301, 307, 302) | static | rare | **wrong fit** |
| `redirects/page.tsx:273` | ui/Switch (submitted with the drawer form) | Enabled | 2 | static | rare | **wrong fit** |
| `redirects/page.tsx:286` | ui/TextInput | Internal note | free text | free | rare | ok |

## /sysuser/reset (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `app/sysuser/reset/page.tsx:163` | native <input type=email> (raw, FIELD_CLASS) | Account email | free text | free | rare | ok |
| `app/sysuser/reset/page.tsx:174` | native submit button + Back to sign in link | Send the link | 2 actions | static | rare | ok |
| `app/sysuser/reset/page.tsx:245` | native <input type=password> (raw) with live rule checklist | New password | free text | free | rare | ok |
| `app/sysuser/reset/page.tsx:257` | native <input type=password> (raw) | Confirm new password | free text | free | rare | ok |
| `app/sysuser/reset/page.tsx:278` | native submit button (disabled until rules pass) | Set the new password | 1 action | static | rare | ok |

## /sysuser/showrooms (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `showrooms/page.tsx:91` | window.prompt | new showroom key (e.g. thamel) | free text | free | rare | **wrong fit** |
| `showrooms/page.tsx:109` | ui/confirm (danger) | confirm deleting a showroom | 2 | static | rare | ok |
| `showrooms/page.tsx:157` | sysuser/form Button (+ New) | start a new showroom | 1 action | static | rare | ok |
| `showrooms/page.tsx:163` | native <input> search box | search showrooms | free text | free | rare | ok |
| `showrooms/page.tsx:183` | sysuser/ReorderControls (per card, saves at once) | showroom order | 2 actions per card | static | rare | **wrong fit** |
| `showrooms/page.tsx:193` | sysuser/form TextInput readOnly | showroom key (display only) | - | static | rare | ok |
| `showrooms/page.tsx:196` | sysuser/form TextInput | showroom name (English only) | free text | free | rare | ok |
| `showrooms/page.tsx:207` | sysuser/form Textarea | address (English only) | free text | free | rare | ok |
| `showrooms/page.tsx:219` | sysuser/form TextInput | WhatsApp number | free text (phone) | free | rare | ok |
| `showrooms/page.tsx:230` | sysuser/form Textarea | Google Maps embed URL | free text | free | rare | ok |
| `showrooms/page.tsx:244` | card actions (sysuser/form Button): Delete, Save | delete or save this showroom | 2 actions | static | rare | ok |
| `showrooms/page.tsx:254` | ui/Pagination (prev/next + page-size ui/Select) | page, and rows per page | 4 page sizes | static | rare | ok |
| `showrooms/page.tsx:263` | ui/Accordion (collapsed) holding a second reorder list with sysuser/ReorderControls (282) | showroom order (compact list) | 2 actions per row | static | rare | ok |

## /sysuser/users (rare)

| File:line | Component | Choosing or entering | Options | Source | Used | Fit |
|---|---|---|---|---|---|---|
| `users/users-client.tsx:152` | ui/confirm (danger) | Confirm deleting a login | 2 | static | rare | ok |
| `users/users-client.tsx:179` | ui/Button (header, 'Invite user') | Open the new-login drawer | 1 action | static | rare | ok |
| `users/users-client.tsx:249` | ui/Select inline per row (applies instantly) | A user's role | 4 | static | rare | **wrong fit** |
| `users/users-client.tsx:254` | button row per user (Reset password, Delete) | Reset a password or delete a login | 2 actions | static | rare | ok |
| `users/users-client.tsx:283` | drawer footer button row (Cancel, Create) | Create or cancel | 2 actions | static | rare | ok |
| `users/users-client.tsx:296` | ui/TextInput type=email | Email | free text | free | rare | ok |
| `users/users-client.tsx:308` | ui/TextInput | Name (optional) | free text | free | rare | ok |
| `users/users-client.tsx:320` | ui/Select | Role of the new login | 4 (each label carries a description) | static | rare | **wrong fit** |
| `users/users-client.tsx:335` | ui/TextInput type=password | Initial password | free text | free | rare | ok |
| `users/users-client.tsx:362` | ui/TextInput (text, no inputMode) | Telegram numeric user ID | free text (digits) | free | rare | **wrong fit** |
| `users/users-client.tsx:377` | ui/Select | Default showroom or floater | loaded (~4: Floater + 3 showrooms) | loaded | rare | **wrong fit** |
| `users/users-client.tsx:405` | drawer footer button row (Cancel, Update) | Save the new password or cancel | 2 actions | static | rare | ok |
| `users/users-client.tsx:422` | ui/TextInput type=password | New password for another user | free text | free | rare | ok |
