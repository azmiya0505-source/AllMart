# AllMart — Product Requirements Document (PRD)

**Version:** 1.0  
**Status:** Revised product direction for owner review  
**Product type:** India-first, location-based classifieds marketplace  
**Reference product:** https://www.olx.in/  
**Design reference:** https://stitch.google.com/projects/11181724663278965644  
**Technology preference:** MERN (MongoDB, Express, React, Node.js)  
**Document purpose:** Source of truth for product design, development, testing and release.

> **Product direction**
> AllMart is a classifieds marketplace inspired by the core user experience and feature set of OLX India. People can discover nearby listings, post items or services for sale, contact sellers, negotiate and manage their ads. AllMart is not a conventional online store: there is no universal shopping cart or mandatory platform checkout for peer-to-peer listings.
>
> Build an original AllMart identity and interface. Use OLX as a functional reference, not as permission to copy its logo, exact visual assets, text, source code or proprietary design.

---

## 1. Product Overview

### 1.1 Vision

Make it simple for people across India to buy, sell, rent, find services and discover opportunities near them.

### 1.2 Value proposition

**“Buy and sell anything nearby.”**

- **Buyers:** Find relevant local listings, compare options, save favourites and contact sellers directly.
- **Sellers:** Create listings with photos, set a price and location, respond to interested buyers and manage ads.
- **Business users:** Publish multiple listings and optionally purchase visibility packages.
- **Administrators:** Moderate users and listings, handle reports, manage categories, review payments and protect marketplace quality.

### 1.3 Core marketplace model

- Customer and seller are account capabilities, not separate account types. A user can buy and sell from the same account.
- Sellers publish classified ads. Buyers contact sellers through in-platform chat and, where enabled, a phone reveal/call action.
- Buyers and sellers arrange inspection, delivery and payment between themselves unless a future AllMart-managed transaction product is explicitly launched.
- AllMart may earn revenue from optional paid listing limits, featured ads, boosts and business packages.
- The platform does not guarantee the condition, ownership, legality or delivery of items listed by users. Clear policies and safety education are required.

### 1.4 Platforms

- Responsive website for mobile, tablet and desktop.
- Architecture must expose documented APIs so Android/iOS apps can be added later.
- Native mobile applications are not part of the first web release.

### 1.5 Launch market

- India only for the first release.
- Currency: INR (₹).
- Primary interface language: English.
- Store and display Indian phone numbers, PIN codes, states and Indian date/number formats.
- Design the content system so Hindi and other Indian languages can be added later.

---

## 2. Product Principles and Decisions

| ID  | Decision       | Requirement                                                                                                              |
| --- | -------------- | ------------------------------------------------------------------------------------------------------------------------ |
| D1  | Business model | Multi-user, consumer-to-consumer and business classifieds marketplace                                                    |
| D2  | Geography      | India-first; listings are discoverable by location and optionally across India                                           |
| D3  | Account        | One account can act as buyer and seller                                                                                  |
| D4  | Contact        | In-app messaging is the default; phone reveal/call is configurable                                                       |
| D5  | Transaction    | Buyer and seller normally complete payment and handover directly; no mandatory cart or checkout                          |
| D6  | Monetisation   | Free listing allowance plus configurable paid promotion/packages                                                         |
| D7  | Authentication | Mobile OTP and email/password; Google sign-in can be added                                                               |
| D8  | Stack          | MERN preferred; REST API; MongoDB                                                                                        |
| D9  | Moderation     | Automated validation plus admin review, user reports and ad rejection/appeal workflow                                    |
| D10 | Location       | User-selected city/area/PIN code; browser location only with explicit permission                                         |
| D11 | Messaging      | Persistent one-to-one buyer-seller conversations tied to a listing                                                       |
| D12 | Admin          | Role-based admin panel with audit logs                                                                                   |
| D13 | Payments       | Payment gateway only for AllMart services/packages in the initial marketplace model, not for peer-to-peer item purchases |
| D14 | Delivery       | Arranged by buyer and seller; no AllMart courier integration in the initial release                                      |

**Owner approval required before production:** OTP provider, payment gateway, free-ad limits, paid package prices, supported categories, phone-number visibility rules, listing expiry periods, moderation policy, and legal entity/contact details.

---

## 3. Users, Roles and Permissions

### 3.1 User types

1. **Guest:** Can browse, search, filter and view public listing details. Must sign in to favourite, chat, make an offer, report or post an ad.
2. **Registered user:** Can act as buyer and seller, manage profile, favourites, chats and own listings.
3. **Business seller:** A registered user with optional business profile and business tools/package eligibility. Business verification is a separate status, not a self-selected trust badge.
4. **Moderator:** Reviews listings and reports, takes moderation actions within assigned permissions.
5. **Support agent:** Handles user support tickets and account/listing queries.
6. **Admin:** Full marketplace configuration and management, including users, categories, packages, moderation and reports.
7. **Super admin:** Manages admin roles, sensitive settings, payment configuration and audit access.

### 3.2 Permission rules

- Users can edit or delete only their own profile, listings, favourites and account data.
- A user can read only conversations in which they are a participant.
- A seller can manage only their own listings and listing enquiries.
- Moderators cannot access payment secrets or change super-admin settings.
- Every privileged API endpoint must enforce authorization on the server.
- Admin and moderator actions must be logged with actor, action, target, timestamp and reason.

---

## 4. Main User Journeys

### J1 — Discover a listing

Open home → choose location → browse category or search → apply filters/sort → open listing → review photos, price, seller and location → favourite or contact seller.

### J2 — Register and contact seller

Open listing → select Chat / Make Offer / Call (if enabled) → sign in or verify phone → conversation opens → send message or offer → receive reply and notifications.

### J3 — Post an ad

Sign in → tap Sell/Post Ad → select category and subcategory → complete category-specific details → upload photos → set price and location → preview → accept policies → submit → moderation review → listing becomes Active or Rejected with reason.

### J4 — Manage listings

My Ads → view Active / Pending / Rejected / Sold / Expired / Draft → edit, renew, mark sold, pause or delete → view leads and listing performance.

### J5 — Negotiate and close a deal

Buyer opens chat → asks questions or makes offer → seller accepts, rejects or counters → parties arrange inspection, payment and handover → seller marks listing Sold (buyer may optionally confirm).

### J6 — Safety and reporting

Open listing/profile/chat → Report or Block → choose reason and provide details → report enters moderation queue → admin reviews → action is recorded and user is notified where appropriate.

### J7 — Promote a listing

Seller opens an eligible active ad → Sell Faster / Promote → chooses Featured, Boost or package → reviews price and duration → pays through gateway → package is applied → listing receives promotion placement until expiry.

### J8 — Admin moderation

Admin opens queue → reviews listing/photos/account/reports → approve, reject, request changes, remove, suspend or escalate → reason and audit entry saved.

---

## 5. Functional Requirements

### 5.1 Authentication and Account

- **FR-001** Register and sign in using mobile number with OTP.
- **FR-002** Support email/password registration and login as an alternative.
- **FR-003** Provide forgot-password and reset-password flow for password accounts.
- **FR-004** Verify mobile number before a user can post an ad or initiate protected actions.
- **FR-005** Support optional Google sign-in when configured.
- **FR-006** Maintain secure sessions with refresh/expiry and logout from current/all devices.
- **FR-007** Prevent OTP abuse with rate limits, resend cooldown, attempt limits and expiry.
- **FR-008** Profile includes display name, profile photo, verified phone/email indicators, member-since date, city and optional business details.
- **FR-009** Users can edit profile information and notification preferences.
- **FR-010** Users can request account deactivation/deletion. Retain only records legally required or needed for fraud/security, according to the published policy.
- **FR-011** Users can view active, sold and expired ads from their public seller profile, subject to privacy settings.
- **FR-012** Account settings include blocked users and account security.

### 5.2 Location and Service Area

- **FR-013** User can select country/state/city/locality or enter a PIN code.
- **FR-014** Ask browser/device for location only after the user grants permission; provide manual location selection.
- **FR-015** Save a preferred browsing location to the user's profile or local preference.
- **FR-016** Home, search and category results prioritize listings near the selected location.
- **FR-017** Provide radius filters such as 5 km, 10 km, 25 km, 50 km, 100 km and All India where supported.
- **FR-018** Listing stores a normalized location, PIN code and approximate map coordinates when available.
- **FR-019** Do not expose a seller's exact home address publicly. Show locality/area and approximate map position only.
- **FR-020** Allow sellers to choose whether an ad is visible locally, in a wider region or across India when the category supports it.

### 5.3 Homepage and Navigation

- **FR-021** Header contains AllMart logo, location selector, prominent search, account access and Post Ad/Sell action.
- **FR-022** Homepage contains category navigation, location-aware recommendations, featured listings, recent listings and relevant discovery sections.
- **FR-023** Display listing cards with primary image, title, price, location, posted/updated time and featured badge where applicable.
- **FR-024** Include a clear empty state when no listings are available in a selected area.
- **FR-025** Footer includes About, Help/Support, Safety, Terms, Privacy, Posting Rules, Contact and grievance details.
- **FR-026** Homepage and navigation must be responsive and usable on narrow mobile screens.

### 5.4 Categories and Subcategories

- **FR-027** Admin can create, edit, reorder, activate and deactivate categories and subcategories.
- **FR-028** Category hierarchy supports at least three levels so category-specific forms can be maintained.
- **FR-029** Each category can define its own fields, filters, validation rules, allowed image count, location behavior and listing expiry.
- **FR-030** Initial category set should cover the major OLX-style marketplace areas:
  - Mobiles
  - Electronics & Appliances
  - Computers & Laptops
  - Furniture
  - Fashion
  - Books, Sports & Hobbies
  - Bikes and Scooters
  - Cars and other vehicles
  - Properties for sale and rent
  - Jobs
  - Services
  - Pets and pet supplies, subject to strict animal welfare and legal rules
  - Other categories configured by admin
- **FR-031** Category selection must guide users to the correct subcategory and prevent obvious category mismatch.
- **FR-032** Category-specific attributes must be configurable without code changes for routine additions.

### 5.5 Create and Publish Listing

- **FR-033** Signed-in, phone-verified users can start a new listing.
- **FR-034** Posting flow is step-based: category → details → photos → price → location → preview → submit.
- **FR-035** Listing fields include title, description, category, subcategory, price, condition where applicable, location, photos, seller and timestamps.
- **FR-036** Support category-specific fields. Examples:
  - Mobiles: brand, model, storage, condition, warranty, accessories.
  - Electronics: brand, model, condition, age, warranty.
  - Vehicles: make, model, variant, year, kilometres driven, fuel, transmission, ownership, registration state.
  - Property: sale/rent, property type, bedrooms, bathrooms, furnishing, area, floor, availability, rent/deposit or sale price.
  - Jobs: job title, company, employment type, salary range, experience, education, work location and application/contact method.
  - Services: service type, description, service area and pricing basis.
  - Furniture: item type, material, condition and dimensions.
- **FR-037** Support multiple image uploads with reorder, preview, remove and primary-image selection.
- **FR-038** Image count is configurable per category. Initial default: up to 12 images; vehicles and property can be configured up to 20.
- **FR-039** Validate image format, file size, dimensions and content; strip unsafe metadata where appropriate.
- **FR-040** Allow draft saving and resuming later.
- **FR-041** Preview listing exactly as it will appear publicly.
- **FR-042** User must confirm they own the item or are authorized to list it and accept Posting Rules.
- **FR-043** On submit, listing status becomes Pending Review unless the configured low-risk auto-approval rules apply.
- **FR-044** Show confirmation and expected review status after submission.
- **FR-045** Prevent duplicate/spam listings using duplicate detection signals, rate limits and moderation.
- **FR-046** Block prohibited goods, illegal services, misleading claims, counterfeit items and other policy-violating content.
- **FR-047** Listing title and description have configurable character limits and server-side validation.

### 5.6 Listing Lifecycle and Seller Management

- **FR-048** Listing statuses: Draft, Pending Review, Changes Requested, Active, Rejected, Paused, Sold, Expired, Removed and Archived.
- **FR-049** Seller can edit active listings. Material edits may return the listing to Pending Review.
- **FR-050** Seller can pause and reactivate an eligible listing.
- **FR-051** Seller can mark a listing Sold and optionally indicate whether it was sold through AllMart.
- **FR-052** Seller can renew an eligible expired listing, subject to free limits and policy.
- **FR-053** Seller can delete/archive their listing; historical moderation and transaction references remain available to admins.
- **FR-054** My Ads page supports status tabs, search, sort and pagination.
- **FR-055** Show listing views, favourites and chat enquiries to the seller. Do not expose private buyer data beyond what is necessary for the conversation.
- **FR-056** Display listing expiry date and renewal eligibility.
- **FR-057** Admin can configure listing duration by category and account/package type.

### 5.7 Search, Filters and Sorting

- **FR-058** Global search supports keywords across listing title, description, category and selected attributes.
- **FR-059** Search suggestions/autocomplete show relevant categories and popular queries where available.
- **FR-060** Search results update based on selected location and radius.
- **FR-061** Filters include category, subcategory, price range, condition, location/radius and category-specific attributes.
- **FR-062** Sorting includes relevance, newest first, price low-to-high, price high-to-low and distance when location is available.
- **FR-063** Users can clear individual filters or reset all filters.
- **FR-064** Search URL should be shareable and preserve query, location, filters and sort.
- **FR-065** No-results screen suggests changing location, removing filters or browsing related categories.
- **FR-066** Search must not reveal listings hidden by moderation, privacy or account restrictions.

### 5.8 Listing Detail Page

- **FR-067** Show image gallery, title, price, description, category attributes, location, posted date and listing ID.
- **FR-068** Show seller profile summary, member-since date and available verification indicators.
- **FR-069** Actions include Favourite, Share, Chat, Make Offer and Call/Show Number where enabled.
- **FR-070** Show similar/relevant listings from the same category and area.
- **FR-071** Show safety reminders appropriate to the listing category.
- **FR-072** Show a clear Sold, Expired, Removed or Unavailable state when listing is no longer active.
- **FR-073** Provide Report Listing action.
- **FR-074** Never display private seller contact details unless the user explicitly uses a permitted contact action and applicable access rules are met.

### 5.9 Favourites and Saved Searches

- **FR-075** Signed-in users can add/remove listings from Favourites.
- **FR-076** Favourites page shows active listings and marks sold/expired/unavailable listings clearly.
- **FR-077** Users can save a search including keyword, category, location and filters.
- **FR-078** Users can edit, pause or delete saved searches.
- **FR-079** Notify users about new matching listings if saved-search alerts are enabled.
- **FR-080** Favourites and saved searches sync across devices.

### 5.10 Chat and Offers

- **FR-081** Provide real-time or near-real-time in-app one-to-one messaging between buyer and seller.
- **FR-082** A conversation is associated with a listing and its buyer/seller participants.
- **FR-083** Chat list shows listing thumbnail/title, other participant, latest message, timestamp and unread count.
- **FR-084** Chat supports text messages and listing context. Image attachments can be enabled after moderation and storage controls are in place.
- **FR-085** Provide Make Offer with an amount in INR and optional message.
- **FR-086** Seller can accept, reject or counter an offer. Offer state and history must be visible to both participants.
- **FR-087** An accepted offer is not a payment or binding sale confirmation; it records negotiation only.
- **FR-088** Show message delivery/read states where technically available.
- **FR-089** Users can block/report the other participant from chat.
- **FR-090** Prevent users from messaging themselves.
- **FR-091** Rate-limit new conversations and messages to reduce spam and abuse.
- **FR-092** Support chat search and conversation archive/delete from the user's own view, without deleting records needed for safety investigations.
- **FR-093** Provide notification when a new message or offer arrives.
- **FR-094** Phone/call action is configurable by category, user verification and anti-abuse policy. Log contact reveal events without exposing the number in public HTML.

### 5.11 Notifications

- **FR-095** In-app notification centre with unread count and read/unread states.
- **FR-096** Email notifications for account verification, password reset, listing submitted, approved/rejected, expiring, expired, sold, new chat, offer received, offer response, report outcome and package purchase.
- **FR-097** SMS/OTP provider is used for authentication and critical verification only in initial release.
- **FR-098** Push notifications are a future mobile-app capability; web push is optional.
- **FR-099** Users can control non-essential notification preferences.
- **FR-100** Notification links must open the relevant listing, chat, offer or account screen after authentication.

### 5.12 Trust, Safety and Moderation

- **FR-101** Users can report listings, profiles and chat messages.
- **FR-102** Report reasons include scam/fraud, prohibited item, counterfeit, misleading description, duplicate/spam, harassment, wrong category, inappropriate content and other.
- **FR-103** Report form supports optional details and evidence upload with file validation.
- **FR-104** Users can block another user; blocked users cannot initiate new chats or offers with the blocker.
- **FR-105** Moderation queue supports priority, status, assignment, reason and internal notes.
- **FR-106** Moderators can approve, reject, request changes, remove, pause or escalate a listing.
- **FR-107** Rejection/removal requires a reason selected from policy categories and an optional explanation.
- **FR-108** User can edit and resubmit a rejected/changes-requested listing where allowed.
- **FR-109** Admin can warn, restrict, temporarily suspend or permanently ban accounts, with reason and audit trail.
- **FR-110** Detect suspicious patterns such as repeated duplicate ads, rapid posting, spam messages, suspicious links and repeated reports.
- **FR-111** Provide a Safety Centre with buyer/seller safety guidance, scam warnings and support contact.
- **FR-112** Provide clear disclaimers: inspect items, verify ownership/documents, meet in a public place, avoid sharing OTP/PINs, avoid suspicious advance-payment links and use caution with off-platform payments.
- **FR-113** High-risk categories (vehicles, property, jobs, services) require additional field validation and moderation rules.
- **FR-114** Prohibited-item and category rules must be editable by admins and published to users.
- **FR-115** Admin can review listing and user history relevant to a report, with access logged.

### 5.13 Paid Promotions and Monetisation

- **FR-116** Support configurable free ad limits by category, account type, location and time period.
- **FR-117** When a user reaches a limit, explain the limit and show available packages or the next reset date.
- **FR-118** Promotion types include Featured Ad, Boost to Top, longer listing duration and business/multiple-ad packages.
- **FR-119** Each package defines name, description, eligible categories, location scope, price, tax, duration, usage count and placement behavior.
- **FR-120** Seller can purchase a package for a specific listing or category/location package where applicable.
- **FR-121** Checkout for AllMart packages supports configured payment gateway methods and server-side payment verification.
- **FR-122** Apply promotion only after verified payment. Failed/abandoned payments must not grant benefits.
- **FR-123** Show active, used, expired and pending packages in account purchase history.
- **FR-124** Featured/boosted listings must be labelled clearly as promoted.
- **FR-125** Promotion ranking must not bypass prohibited-content rules or moderation.
- **FR-126** Admin can create, edit, pause and retire packages and view package sales.
- **FR-127** Refund/cancellation rules for packages must be published and configurable.
- **FR-128** Do not hardcode package prices, free limits or boost duration.

### 5.14 Business Seller Features

- **FR-129** Users can optionally create a business profile with business name, description, logo, service area and contact preferences.
- **FR-130** Business verification requires admin-approved evidence and must not be self-awarded.
- **FR-131** Business users can manage multiple active listings from a business dashboard.
- **FR-132** Business dashboard shows active ads, views, favourites, enquiries and package usage.
- **FR-133** Business account features and listing limits are controlled by configurable packages.
- **FR-134** Business profile must clearly distinguish verified status from unverified status.

### 5.15 Admin Dashboard and CMS

- **FR-135** Dashboard shows total users, new users, active/pending/removed ads, reports, chats, package revenue and moderation backlog.
- **FR-136** User management supports search, filters, profile review, verification status, restrictions, suspension and ban.
- **FR-137** Listing management supports search by ID/title/user/category/location/status/date and moderation actions.
- **FR-138** Category management supports nested categories and configurable attributes/filters.
- **FR-139** Report management supports assignment, status, priority, internal notes and resolution.
- **FR-140** Package management supports pricing, eligibility, duration, availability and sales reporting.
- **FR-141** Content management for homepage banners, featured sections, help pages, safety content, terms and policies.
- **FR-142** Admin can configure listing expiry, free ad limits, image limits, phone reveal rules and location radius options.
- **FR-143** Admin can view payment records for AllMart packages, gateway references, refunds and reconciliation status. Never store card details.
- **FR-144** Export permitted operational reports to CSV.
- **FR-145** Admin actions affecting users, listings, payments or policies are audit logged.
- **FR-146** Support role-based admin permissions and optional admin two-factor authentication.

### 5.16 Help, Support and Legal Pages

- **FR-147** Help Centre with searchable FAQs and contact/support form.
- **FR-148** Safety Centre for buyers and sellers.
- **FR-149** Publish Terms of Use, Privacy Policy, Posting Rules, Prohibited Items, Paid Services/Packages, Refund Policy and Contact/Grievance page.
- **FR-150** Support ticket stores user, topic, description, attachments, status, assigned agent and timestamps.
- **FR-151** Admin/support can respond, add internal notes and resolve tickets.
- **FR-152** Publish marketplace operator's legal name, registered address, customer-care details and grievance officer details as required by applicable Indian law.
- **FR-153** Provide a process for privacy/data requests and complaints.
- **FR-154** Policies must explain that AllMart connects users and does not automatically inspect or guarantee every item or private transaction.

---

## 6. Pages and Screens

### 6.1 Public / Buyer Screens

1. Homepage
2. Location selector
3. Category landing page
4. Subcategory listing page
5. Search results page
6. Listing detail page
7. Public seller profile
8. Login / Register / OTP verification
9. Forgot password / Reset password
10. Safety Centre
11. Help Centre / FAQ
12. About AllMart
13. Terms of Use
14. Privacy Policy
15. Posting Rules / Prohibited Items
16. Paid Packages and Refund Policy
17. Contact / Grievance
18. 404, 403 and general error pages

### 6.2 Signed-in User Screens

19. User dashboard / My Account
20. Edit profile
21. My Ads (Active, Pending, Rejected, Sold, Expired, Draft)
22. Post Ad wizard
23. Edit Ad / Preview Ad
24. Favourites
25. Saved Searches
26. Chat inbox
27. Conversation detail
28. Offers and offer history
29. Notifications
30. Blocked users
31. Package selection / package checkout
32. Package purchase history
33. Business profile/dashboard (if enabled)
34. Support tickets

### 6.3 Admin Screens

35. Admin login
36. Admin dashboard
37. Users list / user detail
38. Listings list / listing detail
39. Moderation queue
40. Reports queue / report detail
41. Chats/messages safety review (restricted, audited access)
42. Categories and subcategories
43. Category attributes and filters builder
44. Packages and promotions
45. Package payments / reconciliation
46. Support tickets
47. Homepage and static content management
48. Policy and prohibited-item management
49. Marketplace settings
50. Admin roles and permissions
51. Audit logs
52. Analytics and CSV exports

---

## 7. Data Model (Conceptual)

The implementation team may refine schemas, but must preserve the relationships and privacy rules.

| Entity            | Important fields                                                                                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| User              | id, displayName, email, phone, passwordHash, role flags, verification status, profilePhoto, city, preferences, accountStatus, createdAt                                         |
| BusinessProfile   | id, userId, businessName, description, logo, serviceArea, verificationStatus, documents metadata                                                                                |
| Category          | id, name, slug, parentId, icon, sortOrder, isActive                                                                                                                             |
| CategoryAttribute | id, categoryId, key, label, type, options, required, searchable, filterable, validation                                                                                         |
| Listing           | id, sellerId, categoryId, title, slug, description, price, priceType, condition, attributes, images, location, visibilityScope, status, expiryAt, moderation fields, timestamps |
| ListingImage      | id, listingId, storageKey, url, sortOrder, isPrimary, moderationStatus                                                                                                          |
| Favourite         | id, userId, listingId, createdAt                                                                                                                                                |
| SavedSearch       | id, userId, query, categoryId, location, radius, filters, alertEnabled                                                                                                          |
| Conversation      | id, listingId, buyerId, sellerId, lastMessageAt, status                                                                                                                         |
| Message           | id, conversationId, senderId, body, attachment metadata, readAt, moderation flags, createdAt                                                                                    |
| Offer             | id, conversationId, listingId, buyerId, sellerId, amount, message, status, counterOfferId, timestamps                                                                           |
| Notification      | id, userId, type, title, body, targetType, targetId, readAt                                                                                                                     |
| Report            | id, reporterId, targetType, targetId, reason, details, evidence, status, priority, assignedTo, resolution                                                                       |
| Block             | id, blockerId, blockedUserId, createdAt                                                                                                                                         |
| Package           | id, name, type, price, tax, duration, eligibleCategories, locationScope, usageRules, isActive                                                                                   |
| PackagePurchase   | id, userId, packageId, listingId, amount, paymentStatus, gatewayRefs, appliedAt, expiresAt                                                                                      |
| PaymentRecord     | id, userId, purpose, orderReference, gatewayOrderId, gatewayPaymentId, amount, status, timestamps                                                                               |
| SupportTicket     | id, userId, topic, description, attachments, status, assignedTo, messages, timestamps                                                                                           |
| AdminAuditLog     | id, actorId, action, targetType, targetId, reason, metadata, createdAt                                                                                                          |
| AppSetting        | key, value, updatedBy, updatedAt                                                                                                                                                |

### Data integrity rules

- All listing ownership and conversation participant checks are enforced server-side.
- Store money as integer paise. Display INR using Indian number formatting.
- Store timestamps in UTC and render in the user's local timezone.
- Search indexes must support category, location, status, price and common listing attributes.
- Soft-delete or archive records where audit, safety or legal retention requires history.
- Never store OTPs or passwords in plain text.
- Do not store card numbers, CVV or banking credentials.
- Public APIs must never expose private phone, email, exact home address, moderation notes or internal account risk signals.

---

## 8. Search Ranking and Discovery

- Default results should prioritize relevance, location proximity, freshness and listing quality.
- Promoted placements may appear in designated positions and must carry a Featured/Sponsored label.
- Ranking must exclude inactive, expired, rejected, removed, blocked and policy-violating listings.
- Search must not allow paid promotion to override safety or moderation decisions.
- Avoid presenting the same seller's duplicate listings repeatedly.
- Support pagination or cursor-based loading; do not load the entire marketplace at once.
- Record aggregate impressions and listing views for analytics, with privacy-aware retention.

---

## 9. Non-Functional Requirements

| ID      | Area             | Requirement                                                                                                              |
| ------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------ |
| NFR-001 | Responsive UI    | Usable from 360px mobile width through desktop                                                                           |
| NFR-002 | Performance      | Core pages target under 3 seconds on typical 4G; optimize images and paginate results                                    |
| NFR-003 | API              | Typical read APIs target p95 under 500ms at expected MVP load                                                            |
| NFR-004 | Security         | HTTPS, secure password hashing, input validation, output encoding, rate limits and protection against common web attacks |
| NFR-005 | Authorization    | Enforce ownership and role checks on every protected server endpoint                                                     |
| NFR-006 | Privacy          | Minimize personal data; protect phone/email/address and provide privacy request workflow                                 |
| NFR-007 | Reliability      | Graceful handling of network failures, retries and duplicate submissions                                                 |
| NFR-008 | Availability     | MVP target 99% monthly uptime; scheduled database backups                                                                |
| NFR-009 | Accessibility    | WCAG 2.1 AA basics: keyboard access, labels, contrast, focus states and alt text                                         |
| NFR-010 | SEO              | Public category and listing pages have unique titles, descriptions, canonical URLs and structured data where appropriate |
| NFR-011 | Observability    | Centralized error logs, request IDs, moderation/payment audit trails and alerting for critical failures                  |
| NFR-012 | Maintainability  | Environment-based configuration, documented APIs, automated tests and no secrets in source control                       |
| NFR-013 | Scalability      | Use indexes, pagination, CDN image delivery and background processing where justified by measured load                   |
| NFR-014 | Abuse prevention | Rate limits for OTP, posting, messaging, offers, reports and contact reveals                                             |
| NFR-015 | Localization     | INR formatting, +91 mobile validation, 6-digit PIN validation and Indian address conventions                             |

---

## 10. Integrations

| Integration             | Purpose                                                        | Release                            |
| ----------------------- | -------------------------------------------------------------- | ---------------------------------- |
| OTP/SMS provider        | Phone verification and OTP login                               | Required                           |
| Email provider          | Account, listing, message and support emails                   | Required                           |
| Image storage/CDN       | Listing and profile images                                     | Required                           |
| Maps/geocoding provider | Location selection, approximate map and distance search        | Required for location features     |
| Realtime messaging      | WebSocket or managed realtime service                          | Required                           |
| Payment gateway         | AllMart promotion/package purchases only                       | Required when paid packages launch |
| Search engine           | Advanced text and geo search if MongoDB search is insufficient | Later/scale phase                  |
| Analytics               | Aggregate traffic, listing and conversion metrics              | Optional MVP; recommended          |
| Push provider           | Native app push notifications                                  | Future mobile apps                 |

The implementation team must propose providers and disclose cost, free-tier limits, data location, privacy implications and setup requirements before production integration.

---

## 11. Loading, Empty and Error States

### Loading

- Skeleton cards for home, search, profile and listing pages.
- Upload progress and retry for images.
- Sending indicator for chat messages.
- Disable submit buttons during requests to prevent duplicates.
- Show progress during OTP verification and package payment confirmation.

### Empty states

- No listings in area: suggest widening radius or changing location.
- No search results: suggest clearing filters or changing keywords.
- No favourites: prompt user to save listings.
- No chats: prompt user to contact a seller.
- No ads: show Post Ad action.
- No saved searches: prompt user to save a search.
- No reports/tickets: show a clear empty state to admin/support.

### Error states

- Network error: friendly message and retry.
- Invalid OTP: clear message, remaining attempts and resend cooldown.
- Image upload failure: show failed image and retry/remove.
- Listing rejected: show reason and permitted correction action.
- Chat send failure: preserve draft and allow retry.
- Package payment pending: show status and reconcile with gateway before applying benefits.
- Unauthorized: request sign-in and return to intended page.
- Forbidden: show access denied without leaking private data.
- Listing unavailable: explain that it may have been sold, expired or removed.

---

## 12. Analytics and Success Metrics

Track aggregate events with privacy safeguards:

- Search performed and no-result searches
- Category and listing views
- Favourite added/removed
- Post-ad started/completed/abandoned
- Listing approval/rejection time
- Chat initiated and response time
- Offer sent/accepted/rejected
- Listing marked sold
- Report volume and resolution time
- Package view/purchase/application
- OTP delivery and verification success

### Initial success criteria

- A new user can register, search, open a listing and contact a seller without assistance.
- A verified seller can create and submit a valid listing in under 5 minutes.
- A moderator can review and resolve a listing/report from the admin panel.
- A buyer and seller can exchange messages and negotiate an offer.
- Search respects category, location, filters and listing status.
- No user can access another user's private chats, account data or listing controls.
- Payment success/failure for packages is reconciled correctly and never grants unpaid benefits.
- All key flows work on mobile and desktop.

---

## 13. Scope and Release Plan

### Phase 1 — Marketplace MVP

- Responsive homepage, category navigation and location selection
- Registration/login with phone OTP and account profile
- Category/subcategory and configurable listing fields
- Post, edit, preview and manage ads
- Listing photos and image storage
- Search, filters, sorting and location-based discovery
- Listing detail and public seller profile
- Favourites
- In-app chat and basic Make Offer workflow
- My Ads and basic notifications
- Report listing/user and block user
- Admin dashboard, user/listing management and moderation queue
- Help, safety, terms and privacy pages
- Audit logs and core analytics

### Phase 2 — Growth and Monetisation

- Featured ads and boost-to-top
- Paid packages and payment gateway
- Free listing limits and category-specific package rules
- Saved searches and alerts
- Business seller profiles and dashboard
- Advanced seller analytics
- Enhanced moderation signals and support ticket management
- SEO improvements and richer category landing pages

### Phase 3 — Advanced Marketplace

- Advanced search engine and relevance tuning
- In-app image attachments and richer chat tools
- Optional verified seller/business workflows
- More notification channels
- Native Android/iOS apps using the same API
- Additional Indian languages
- Optional delivery/transaction protection only after a separate product and legal review

### Explicitly not part of the initial release

- Universal shopping cart and checkout for classified items
- AllMart holding or transferring buyer-to-seller item payments
- Guaranteed shipping, escrow or buyer protection
- Live courier tracking
- Native Android/iOS applications
- Automated valuation or AI recommendations
- Public ratings/reviews unless a later anti-abuse design is approved
- Unmoderated listings for regulated or prohibited goods

---

## 14. Technical Architecture Guidance

- **Frontend:** React, responsive component system and accessible forms.
- **Backend:** Node.js + Express REST API.
- **Database:** MongoDB with indexes for listing search, category, seller, location and status.
- **Authentication:** secure session/JWT strategy with refresh-token rotation and OTP provider integration.
- **Realtime:** WebSocket-based chat or a managed realtime service.
- **Media:** object storage plus CDN; never rely on local server disk in production.
- **Maps:** provider abstraction so map/geocoding vendor can be changed.
- **Payments:** gateway integration isolated to package purchases; verify signatures/webhooks server-side.
- **Deployment:** separate development, staging and production environments.
- **API documentation:** OpenAPI/Swagger or equivalent.
- **Testing:** unit, API integration, authorization, moderation, upload, chat and payment tests.

Do not introduce microservices by default. Start with a modular monolith and split services only when real scale or operational needs justify it.

### Suggested backend modules

1. Auth and Users
2. Profiles and Business Profiles
3. Locations
4. Categories and Attributes
5. Listings and Media
6. Search and Discovery
7. Favourites and Saved Searches
8. Conversations, Messages and Offers
9. Notifications
10. Reports, Blocks and Moderation
11. Packages and Payments
12. Support and CMS
13. Admin, Roles and Audit Logs
14. Analytics and Settings

---

## 15. Security, Privacy and India Compliance

This section is a product checklist, not legal advice. Obtain professional legal review before launch.

- Publish the marketplace operator's legal identity, address, support and grievance contact details as applicable.
- Review applicability of the Consumer Protection Act and Consumer Protection (E-Commerce) Rules, 2020, including amendments and current commencement dates.
- Review the Digital Personal Data Protection Act, 2023 and rules/notifications in force at launch.
- Publish clear privacy notice, purposes of processing, consent/notice flows, retention periods and grievance process.
- Provide a process for access, correction and deletion requests where applicable.
- Establish prohibited-item rules and a process for handling illegal or harmful listings.
- Review category-specific requirements for vehicles, property, jobs, services, pets and regulated products.
- Do not allow sale of prohibited goods, counterfeit goods, controlled substances, weapons or other unlawful items.
- Protect user contact details and exact location.
- Define response and escalation processes for law-enforcement or legally valid requests.
- Keep audit records for moderation, account restrictions and payment-related package actions.

---

## 16. Acceptance Criteria

A release is not complete until the following tests pass:

1. Guest can browse and search without signing in.
2. User can register, verify phone and sign in securely.
3. User can post an ad with valid category-specific fields and images.
4. Invalid, duplicate or prohibited listings are blocked or routed to moderation.
5. Seller can edit, pause, mark sold and renew eligible ads.
6. Search filters and sorting return correct active listings for the selected location.
7. Buyer can favourite a listing and contact its seller.
8. Buyer and seller can chat only within authorized conversations.
9. Buyer can send an offer and seller can accept, reject or counter it.
10. Users can report listings/profiles/messages and block other users.
11. Admin can review, approve, reject, remove and restore listings according to permissions.
12. Admin can investigate reports and record a resolution.
13. Private user data and conversations cannot be accessed by other users.
14. Promotion benefits are applied only after verified payment.
15. Listing expiry and package expiry are enforced server-side.
16. Critical admin actions are audit logged.
17. Mobile and desktop layouts pass responsive QA.
18. Loading, empty and error states are implemented for all major flows.

---

## 17. Delivery Instructions for the Coding Agent

1. Treat this PRD as the functional source of truth. If a detail is not specified, make no irreversible assumption; record the question for the owner.
2. Build in this order: foundation/auth → categories/location → listing creation and management → search/listing detail → favourites → chat/offers → moderation/admin → notifications → monetisation.
3. Implement server-side validation and authorization before polishing the UI.
4. Use realistic seed data across multiple categories and locations for development. Clearly mark seed/demo listings.
5. Build reusable category-driven forms rather than separate hardcoded posting forms for every category.
6. Keep all prices, limits, categories, expiry periods and package rules configurable through admin settings.
7. Do not hardcode secrets, OTPs, payment keys or private contact data.
8. Provide a working demo after each milestone and test the acceptance criteria before moving on.
9. Do not copy OLX branding or assets. Create an original AllMart design that follows familiar classifieds usability patterns.
10. Update this PRD when an owner-approved scope decision changes.

---

## 18. Reference Research

The following public OLX India resources were used to understand marketplace workflows. They are references for functional patterns, not a requirement to reproduce proprietary implementation.

- OLX India homepage: https://www.olx.in/
- OLX India About Us: https://www.olx.in/about-us
- How to post an ad: https://help.olx.in/hc/en-us/articles/10877414982557-How-can-I-post-an-ad
- Buying process: https://help.olx.in/hc/en-us/articles/36384134614045-Buying-process-on-OLX
- Initiating a chat with a seller: https://help.olx.in/hc/en-us/articles/10845259300253-How-do-I-initiate-a-chat-with-a-seller
- Choosing the right category: https://help.olx.in/hc/en-us/articles/10877490246173-Choose-the-Right-Category-for-your-Items-Services
- Fraud prevention: https://help.olx.in/hc/en-us/articles/10918247205533-How-can-I-protect-myself-from-fraudsters
- OLX packages and promotions: https://help.olx.in/hc/en-us/articles/20039559231901-What-are-the-different-packages-at-OLX-and-how-can-I-use-them
