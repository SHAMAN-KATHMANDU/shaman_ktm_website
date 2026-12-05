# Shaman Kathmandu MCP tools

The reference for whoever connects an AI client (Claude, ChatGPT, Claude Desktop) to the Shaman Kathmandu website. The server is embedded in the website app at `/api/mcp` (stateless Streamable HTTP, Bearer token). Every tool below is also listed, with the same text, to the client at connection time; the server's own instructions (`lib/mcp/server.ts`) tell the client the protocol.

There are **125 tools** (one of them, `get_product_listing_workflow`, is a static text) and one prompt. There are deliberately **no delete tools** and **no tools for login, auth, admin users, MCP tokens or OAuth clients**. Deletions and those settings stay in the admin.

## How access works

**A connection is a person.** A token is created (or an OAuth connection approved) by a signed-in admin. It acts as that admin and can never do more than that admin can do today; if the admin's role is lowered the token is lowered with it, and if the admin is deleted the token stops working. This is decision D-101: *AI connections get exactly the rights of the person's admin role.*

**Roles.** `viewer` < `staff` < `editor` < `owner`. Each tool needs the same role as the admin page or API route it matches (`/api/sysuser/...`); a test (`test/lib/mcp-roles.test.ts`) reads both sides and fails if they differ.

| Role | What it can do through MCP |
|---|---|
| viewer | Read content: products, pages, blog, site settings, media, reviews, FAQs and the like. Cannot read customers, orders or any operations data. |
| staff | Everything a viewer can, plus read **and** record operations: orders, customers, CRM, sales, stock levels and transfers, B2B, footfall, delivery, member leads, marketing figures and the lookups. This is what a shop-floor login holds. |
| editor | Everything staff can, plus change content and settings (all `create_*` / `update_*` content tools), approve reviews, record a physical stock count. |
| owner | Everything, plus the admin activity log. |

An admin with the `staff` role can approve an AI connection (OAuth consent) and the connection gets at most `staff`. The consent screen in the admin still shows owner-only today (see `docs/rebuild/WP-13.md`).

**Writes are recorded against a staff member (D-102).** The tools that record sales, stock moves, payments, leads, deals, footfall and delivery events attribute the record to the **staff record linked to the admin behind the token** (Operations → Staff → the staff member's login). If no active staff record is linked, the tool refuses with a clear `409` ("No staff record is linked to … Create one under Operations → Staff and set its login to this account"), and nothing is written. A token with no admin behind it (an old token) is refused the same way; reconnect it or make a new token while signed in as the staff member. Every write is also audit-logged with the token's name (`mcp:<name>`) as the actor, like the admin routes log the person's email.

**Stock rules.** Stock moves only when a sale is **confirmed** (`confirm_sale`), an order is fulfilled or cancelled, a transfer is made (`transfer_stock`) or a physical count is reconciled (`record_stock_count`, editor). Creating a draft sale moves nothing. Nothing is ever edited: `void_sale` appends a reversing sale that puts the stock back, and ledger rows, payments, delivery events and status changes are append-only.

**Errors are meant to be acted on.** A reference that does not exist fails with `availableOptions` (pick one, or ask). Validation failures list the fields. A role refusal is `403` and says which role the tool needs. Prices are whole NPR integers.

## Tools

Roles are the minimum role. `any` means no role check (a static text).

### Site, homepage and brand

| Tool | Role | What it does |
|---|---|---|
| `get_brand_voice` | viewer | The brand voice guide (markdown, versioned). Call it before writing any customer-facing text. |
| `update_brand_voice` | editor | Replace the whole brand voice guide with new markdown and return the new version. |
| `get_site_config` | viewer | Fetch the singleton site configuration (name, branding, contact, SEO, nav, theme tokens, locales, etc.). |
| `update_site_config` | editor | Update the singleton site configuration. |
| `get_homepage_config` | viewer | Fetch the singleton homepage configuration: the homepage blocks (`wallProductIds`, `signatureProductIds`, `magazineBlocks`, `materialPanels`, `storySlugs`) and the older fields (hero image/video, hero art-wall tiles, featured product/post ids, element spotlights, services preview, offers-grid cards, seasonal campaign rail, clearance section). |
| `update_homepage_config` | editor | Update the singleton homepage configuration. The five homepage block keys keep their stored value when left out of the payload (send `null` or `[]` to clear one); the older fields are replaced as before. Unknown product ids, collection slugs, story slugs and material families fail with `availableOptions`. |
| `get_modules` | viewer | Fetch the modules configuration, stored flags over the code defaults (feature flags for homepage sections, blog, bundles, collections, services, reviews, cart, search, announcement bar, etc.). |
| `update_modules` | editor | Update the modules configuration (feature flags). |
| `get_announcement` | viewer | Fetch the singleton announcement bar configuration (enabled, message, link, colors, dismissable). |
| `update_announcement` | editor | Update the singleton announcement bar. |
| `get_product_listing_workflow` | any | Returns the canonical 5-step product listing SOP (identify products from photos → listings written to the brand voice guide → create drafts in CMS → attach photos → confirm). |

#### Homepage blocks (WP-04)

The new homepage reads five optional keys of the homepage config. Empty means the page falls back: the shop's default order for the wall (first 12) and the signature list (the next 8), the block's collection and the drafted copy for the magazine blocks and material panels, the latest two posts for stories.

| Key | Shape | Notes |
|---|---|---|
| `wallProductIds` | up to 12 product ids | The product wall at the top, in order. 8 to 12 is the intended range. |
| `signatureProductIds` | exactly 8 product ids, or `[]` | The Signature pieces band. |
| `magazineBlocks` | up to 3 of `{ imageUrl?, heading?, headingNe?, text?, textNe?, collectionSlug? , productIds? }` | Page order A (statues and wood), B (home objects), C (jewellery). Use a collection slug or up to 4 product ids, not both. The page shows 3 pieces per block (D-114); a fourth stored id is kept but not drawn. Empty fields fall back per field. |
| `materialPanels` | up to 4 of `{ family, imageUrl?, heading?, headingNe?, text?, textNe? }` | `family` is one of `wood`, `brass-metal`, `shell-pearl`, `stone-crystal`, `bamboo-rope`, `textile`, `clay`, `other`. The panel links to `/products?material=<family>`. |
| `storySlugs` | up to 2 blog post slugs | The Stories strip. |

### Catalogue

| Tool | Role | What it does |
|---|---|---|
| `list_bundles` | viewer | List bundles (id, slug, title, price, position, item count). |
| `get_bundle` | viewer | Fetch one bundle (full payload incl. |
| `create_bundle` | editor | Create a bundle. Mirrors POST /api/sysuser/bundles. |
| `update_bundle` | editor | Update a bundle by id with a FULL payload (same schema as create — items are replaced wholesale). |
| `list_categories` | viewer | List all categories with product count (id, slug, name, imageUrl, position, _count.products). |
| `create_category` | editor | Create a category. Slug must be unique, lower-kebab-case. |
| `update_category` | editor | Update a category by id with a full payload (same schema as create). |
| `list_collections` | viewer | List collections (id, slug, title, position, product count). |
| `get_collection` | viewer | Fetch one collection (full payload incl. |
| `create_collection` | editor | Create a collection. Mirrors POST /api/sysuser/collections. |
| `update_collection` | editor | Update a collection by id with a FULL payload (same schema as create — products are replaced wholesale). |
| `list_elements` | viewer | List all elements (slug, name, icon, accent, natureSource, energyDescription, position). |
| `create_element` | editor | Create an element. Slug must be unique, lower-kebab-case. |
| `update_element` | editor | Update an element by its original slug (`currentSlug`). |
| `upload_media` | editor | Upload a photo/video to the media library in ONE call — no HTTP PUT needed. |
| `add_product_images` | editor | Append one or more images to a product WITHOUT resending the full product (unlike update_product, which replaces images wholesale). |
| `remove_product_image` | editor | Remove one image from a product's gallery by ProductImage id or exact url (get_product lists both). |
| `reorder_product_images` | editor | Set the exact gallery order of a product. |
| `reorder_products` | editor | Set the owner's manual shop order (the storefront's default order). |
| `set_entity_image` | editor | Set (or clear with url=null) a single image URL field on an entity without resending the whole object. |
| `list_media` | viewer | List uploaded media (id, key, url, mime, bytes, width, height, alt). |
| `sign_media_upload` | editor | Two-phase upload for HTTP-capable clients and files above upload_media's caps (large videos). |
| `confirm_media_upload` | editor | Phase 2 of the two-phase flow: confirm that the PUT to uploadUrl succeeded and create/update the Media row. |
| `update_media` | editor | Update media metadata (alt, width, height) by id. |
| `list_products` | viewer | List products (id, slug, name, sku, price, stockQuantity, onlineStock, status, elements, tags, plus wholesale flags). |
| `get_product` | viewer | Fetch one product (full payload incl. |
| `create_product` | editor | Create a product. Mirrors POST /api/sysuser/products. |
| `update_product` | editor | Update a product by id. Call get_product first and send back every field you want kept. |
| `create_upload_session` | editor | Create a short-lived URL for the user to upload photos directly to the CMS without sending file bytes through the chat. |
| `get_upload_session` | viewer | Retrieve a completed upload session with all images/videos and variant labels. |
| `attach_upload_slot` | editor | Move photos and variant labels from a draft upload slot onto an existing product. |
| `cancel_upload_session` | editor | Revoke an upload session by ID. |
| `list_upload_sessions` | viewer | List recent upload sessions, newest first (id, mode, status, source, createdBy, slotCount, uploadCount, createdAt, expiresAt). |

### Pages, blog, FAQs, services, people

| Tool | Role | What it does |
|---|---|---|
| `list_blog_posts` | viewer | List blog posts (id, slug, title, status, isFeatured, categorySlug, tags). |
| `get_blog_post` | viewer | Fetch one blog post (full payload incl. |
| `create_blog_post` | editor | Create a blog post. Mirrors POST /api/sysuser/blog/posts. |
| `update_blog_post` | editor | Update a blog post by id with a FULL payload (same schema as create). |
| `list_blog_categories` | viewer | List blog categories (slug, name, description). |
| `create_blog_category` | editor | Create a blog category. Slug must be lower-kebab-case and unique. |
| `update_blog_category` | editor | Update a blog category with a FULL payload (same schema as create). |
| `list_blog_tags` | viewer | List all blog tags with post counts (name, postCount), sorted alphabetically. |
| `rename_blog_tag` | editor | Rename a blog tag by replacing the old name with a new one across all posts that use it. |
| `list_faqs` | viewer | List FAQ questions (id, question, questionNe, answer, answerNe, topic, categoryId + category, showOnHome, published, position), ordered by position. |
| `get_faq` | viewer | Fetch one FAQ question by id (full payload). |
| `create_faq` | editor | Create an FAQ question. answer/answerNe are markdown (paragraphs, **bold**, [links](/contact), lists). |
| `update_faq` | editor | Update an FAQ question by id with a FULL payload (same schema as create_faq). |
| `list_missing_nepali` | viewer | Audit Nepali (*Ne) coverage. |
| `set_nepali_fields` | editor | Patch ONLY Nepali (*Ne) columns on a single entity — unlike update_* tools, no full payload needed. |
| `list_pages` | viewer | List all pages (slug, title, publishedAt). |
| `get_page` | viewer | Fetch one page (full payload incl. |
| `create_page` | editor | Create a page. Slug must be unique, lower-kebab-case. |
| `update_page` | editor | Update a page with a FULL payload (same schema as create). |
| `list_practitioners` | viewer | List practitioners (id, name, role, bio, training, photoUrl, published, position, services + Nepali fields). |
| `get_practitioner` | viewer | Fetch one practitioner by id (full payload). |
| `create_practitioner` | editor | Create a practitioner. published defaults to true. |
| `update_practitioner` | editor | Update a practitioner by id with a FULL payload (same schema as create_practitioner, serviceSlugs replaces the links). |
| `list_redirects` | viewer | List all redirects (id, fromPath, toPath, statusCode, enabled, note). |
| `create_redirect` | editor | Create a redirect. fromPath must be unique and start with /. |
| `update_redirect` | editor | Update a redirect by id with a FULL payload (same schema as create). |
| `list_reviews` | viewer | List product and service reviews with filters: status=pending\|approved\|all (default all), optional productId or serviceSlug, page (1-indexed), pageSize (1-100, default 25). |
| `set_review_approval` | editor | Set a review's approval status by id. |
| `create_review` | editor | Add a customer testimonial a staff member received (WhatsApp, Google, in person, email, other) for exactly one product (productId) or one service (serviceSlug). |
| `list_services` | viewer | List all services (slug, name, element, pricePerSession, position). |
| `get_service` | viewer | Fetch one service (full payload incl. |
| `create_service` | editor | Create a service. Slug must be lower-kebab-case. |
| `update_service` | editor | Update a service with a FULL payload (same schema as create). |
| `list_showrooms` | viewer | List customer-facing physical showrooms (key, name, address, whatsapp, mapEmbedUrl, position). |
| `create_showroom` | editor | Create a showroom. key is a unique identifier (e.g., 'kathmandu-main'). |
| `update_showroom` | editor | Update a showroom with a FULL payload (same schema as create). |

### Orders, customers, delivery

| Tool | Role | What it does |
|---|---|---|
| `list_customers` | staff | List storefront customer accounts, newest first, with order counts. |
| `get_customer` | staff | Customer profile by id or email (pass exactly one), including their 10 most recent orders. |
| `list_delivery_log` | staff | The append-only delivery log: one row per real thing that happened to a parcel, newest first. |
| `record_delivery_event` | staff | Append one event to an order's delivery log: packed \| dispatched \| out_for_delivery \| failed_attempt \| delivered \| returned \| exchanged. |
| `list_member_leads` | staff | List Member Circle join requests from the homepage form (name, WhatsApp, email, status, note), newest first. |
| `update_member_lead_status` | staff | Move a Member Circle lead through the outreach workflow: new → contacted → activated (or rejected). |
| `promote_member_lead` | staff | Copy a Member Circle signup forward into the CRM pipeline as a CRM lead. |
| `list_orders` | staff | List customer orders, newest first. |
| `get_order` | staff | Full order detail by order number (e.g. "SK-000042"): customer, delivery address, items with price snapshots, and the status-event timeline. |
| `update_order_status` | staff | Move an order (by number) to a new status. |

### CRM, sales and stock

| Tool | Role | What it does |
|---|---|---|
| `list_crm_leads` | staff | CRM leads, newest first, with per-status counts for the same filters (minus status) so a period's figures are derived rather than typed. |
| `get_crm_lead` | staff | One lead with its full append-only status history (oldest first — the row with fromStatus null is the lead's creation) and every logged follow-up (channel, whether the customer replied). |
| `create_crm_lead` | staff | Record a new CRM lead. Needs name, phone, sourceId (list_lead_sources) and interest (retail \| wholesale_b2b \| custom_order); status defaults to "new" (move it later with set_crm_lead_status so the change leaves a history row). |
| `set_crm_lead_status` | staff | The only way to move a lead's status (new \| hot \| warm \| cold \| purchase \| dnc). |
| `add_crm_followup` | staff | Log one follow-up attempt against a lead: channel (whatsapp \| call \| sms \| messenger \| instagram \| in_person), optional followupAt, gotResponse (did they reply) and notes. |
| `list_sales` | staff | Sales across every channel (online \| showroom \| wholesale_b2b \| event), newest first, with a netRevenue total for the same filters. |
| `get_sale` | staff | One sale with its lines, staff by role, payment details, customer, CRM lead and the correction chain (`reverses`, `reversedBy`). |
| `create_sale` | staff | Record a sale as a DRAFT. A draft holds no stock and is not counted in revenue; stock moves only when the sale is confirmed (confirm_sale). |
| `confirm_sale` | staff | Confirm a draft sale: allocates its sale number and takes the stock out of the showroom pool, one movement per line, all-or-nothing (it fails with the shortfall if a line is short). |
| `void_sale` | staff | Void a confirmed sale. The original is never edited: a reversing sale is appended (amounts negated, stock put back) and the original is marked void, so the month it happened in keeps its figure and the correction lands today. |
| `list_stock` | staff | Current stock balance for each (product variation × inventory pool). |
| `list_stock_movements` | staff | Append-only stock ledger, newest first. |
| `record_stock_count` | editor | Reconcile one (variation × pool) to an absolute counted quantity. |
| `transfer_stock` | staff | Move qty of one variation from one showroom pool to another: two ledger rows (minus at the source, plus at the destination) sharing a refId, applied together; refused with the shortfall if the source is short. |

### B2B and marketing

| Tool | Role | What it does |
|---|---|---|
| `list_b2b_accounts` | staff | Trade accounts (hotel \| spa \| interior \| retailer \| exporter \| other) with their tier and, for each one, a derived balance: invoiced (every non-draft sale booked to the account) minus everything received, plus the advances portion. |
| `list_b2b_deals` | staff | Deals with a pipeline summary (count and quote value per stage) for the same filters. |
| `list_b2b_payments` | staff | Money received from trade accounts, newest first, with the total for the same filters. |
| `get_b2b_account` | staff | One trade account with its tier terms, owner, source CRM lead, every deal (with quote lines and the dated stage history), every payment, its sales, and the derived balance (invoiced minus received, advances separate; negative = in credit). |
| `get_b2b_deal` | staff | One deal with its account, owner, tier terms, quote lines (rate, discount, line total, margin) and the append-only stage history (who moved it, when, note). |
| `list_b2b_tiers` | staff | The trade tiers with their terms (discount, target margin, commission, order value band). |
| `convert_lead_to_b2b` | staff | Turn a wholesale-interest CRM lead into a trade account in one step (same as the admin's convert action). |
| `add_b2b_payment` | staff | Record money received from a trade account (append-only; a negative amount is a refund, zero is refused). |
| `create_b2b_deal` | staff | Open a deal on a trade account: b2bAccountId, dealName, optional stage (default is the first pipeline stage), quoteAmount, expectedCloseDate, ownerStaffId (list_staff), tierApplied 1-3, notes. |
| `set_b2b_deal_stage` | staff | The only way to move a deal along the pipeline (contacted → meeting_set → samples_sent → quoted → negotiating → won → lost → deferred). |
| `set_b2b_quote_lines` | staff | Replace ALL quote lines of a deal (send the full list; get_b2b_deal shows the current ones). |
| `list_footfall` | staff | Footfall entries with their inquiries, plus derived period totals: visitorsTotal, convertedEntries, and conversionRate as a percentage. |
| `list_social_metrics` | staff | Monthly social figures per platform (followers, posts, reach, impressions, engagement rate), one row per Nepali month per platform. |
| `list_ad_spend` | staff | Daily ad spend per platform (facebook \| instagram \| tiktok \| google \| youtube) and campaign. |
| `list_content_log` | staff | What was published and how it performed: one row per post (date, platform, contentType, topic, hashtags, reach, impressions, likes, comments, shares, saves, engagementRate, linkClicks) with the staff member who logged it, newest first. |
| `record_footfall` | staff | Record one showroom footfall entry (visitors, source, conversion, and what visitors asked about). |

### Lookups and audit

| Tool | Role | What it does |
|---|---|---|
| `list_admin_activity` | owner | Fetch recent admin audit logs ordered by createdAt descending. |
| `list_staff` | staff | The staff directory: id, name, phone, default showroom, active flag and the linked admin login (email, role). |
| `list_lead_sources` | staff | The lead-source vocabulary (SMS, WhatsApp, Instagram DM, Walk-in, …): the ids that create_crm_lead and the list_crm_leads sourceId filter take. |
| `list_payment_methods` | staff | The controlled payment vocabulary (Cash, QR, eSewa, …): the paymentMethodId that create_sale, confirm_sale and add_b2b_payment take. |
| `list_couriers` | staff | The courier vocabulary (inDrive, NCM, Pathao, Self-delivery, Customer pickup): the courierId that record_delivery_event takes and the list_delivery_log courierId filter. |

## Not exposed on purpose

- Every delete (the admin has 19 delete routes; none has a tool). A sale draft can be discarded in the admin; a wrong sale is voided.
- Login, password, session, admin users (`/users`), MCP tokens, OAuth clients and OAuth consent.
- Editing the trade tier terms, lead sources, payment methods and couriers (commercial policy and vocabulary, edited in the seed or admin). They are readable.
- Creating B2B accounts by hand (use `convert_lead_to_b2b` from a wholesale lead), staff accounts, ad spend, social metrics, the CSV imports, and the content log. These stay in the admin until the owner asks for them.
- Orders are created by storefront checkout only.

## Content tools take the FULL object

Most `update_*` content tools replace the whole record: call the matching `get_*` first, change what you need, send everything back. Exceptions that patch: `set_nepali_fields`, `update_modules`, `add_product_images` / `remove_product_image` / `reorder_product_images`, `set_entity_image`, `update_media`.

## Keeping this file true

`test/lib/mcp-docs.test.ts` fails when a registered tool is missing from the tables above or a table names a tool that no longer exists. When you add a tool, add its row here and its route to `TOOL_ROUTE` in `test/lib/mcp-roles.test.ts`.
