# AllMart — DATABASE.md (classifieds, Phase 1)

**Version:** 0.2 draft for owner approval
**Source:** PRD.md v1.0 (classifieds). Replaces the single-store DATABASE.md once approved.
**Scope:** PRD Section 13, Phase 1 only. No cart, orders, packages, payments, saved searches, business profiles or support tickets.

## 1. Decisions needing approval

| #    | Decision                                          | Proposed default                                                                                                           |
| ---- | ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| C-1  | Database                                          | MongoDB Atlas with Mongoose, replica set                                                                                   |
| C-2  | Listing duration                                  | 30 days, overridable per category                                                                                          |
| C-3  | Material edits that return an active ad to review | Title, description, category, attributes, photos. Price and location do not                                                |
| C-4  | Auto-approval                                     | Off. Every submission is reviewed                                                                                          |
| C-5  | Distance sort with a keyword (FR-062)             | Not offered in Phase 1. MongoDB cannot sort by distance in the same query as its text search. Radius filtering still works |
| C-6  | Realtime chat transport                           | WebSocket library (new dependency). Messages are always saved through REST first                                           |
| C-7  | OTP provider                                      | Not chosen. Development uses a local stand-in that is blocked in production                                                |
| C-8  | Phone reveal                                      | Off by default; enabled per category and by each seller                                                                    |
| C-9  | Retention                                         | Notifications 90 days, phone reveals 180 days, audit logs and reports 2 years (legal review needed)                        |
| C-10 | Staff roles in Phase 1                            | `moderator`, `admin`, `super_admin`. `support` arrives with tickets                                                        |

## 2. Conventions

- `_id` is an ObjectId unless stated. References are named `<thing>Id` and checked in services.
- IDs are ObjectId in the database and exposed as strings to the API (never raw ObjectId in responses).
- `createdAt` and `updatedAt` are UTC on every collection unless stated.
- Money is integer paise.
- Secrets, OTPs and tokens are stored only as hashes.
- Users and listings are never hard-deleted by normal actions.
- Collections and indexes are created only by migrations.

## 3. Collections

`R` = required.

### users

| Field                            | Rules                                                            |
| -------------------------------- | ---------------------------------------------------------------- |
| displayName                      | R, 1-60                                                          |
| email                            | optional, lowercased, unique when present                        |
| phone                            | optional, `+91` then 10 digits starting 6-9, unique when present |
| passwordHash                     | optional (argon2id), never selected by default                   |
| emailVerifiedAt, phoneVerifiedAt | dates                                                            |
| role                             | R: `user`, `moderator`, `admin`, `super_admin`; default `user`   |
| accountStatus                    | R: `active`, `restricted`, `suspended`, `banned`, `deactivated`  |
| suspendedUntil                   | date                                                             |
| photoPublicId, city              | optional                                                         |
| browseLocation                   | optional location object                                         |
| notificationPrefs                | `{ emailChat, emailOffers, emailListing }`, booleans             |

At least one of email or phone is required.

### refresh_tokens, password_resets

Hashed token, expiry with TTL, rotation family for refresh tokens, 30-minute single-use resets. Stored in MongoDB (not Redis).

### categories

`name` R, `slug` R unique, `parentId`, `depth` (0-2), `sortOrder`, `isActive`, `listingDays`, `maxImages` (default 12, at most 20), `phoneRevealAllowed`, `isHighRisk`, `safetyText`, and `attributes[]`:
`key`, `label`, `type` (`text`, `number`, `select`, `boolean`), `options[]`, `required`, `filterable`, `min`, `max`.

### listings

| Field                                   | Rules                                                                                         |
| --------------------------------------- | --------------------------------------------------------------------------------------------- |
| sellerId                                | R                                                                                             |
| categoryId, categoryPath[]              | R; path holds ancestors and self                                                              |
| title                                   | 5-100 (configurable)                                                                          |
| slug                                    | R                                                                                             |
| description                             | 20-4000, plain text                                                                           |
| price                                   | paise, 0 or more                                                                              |
| priceType                               | `fixed`, `negotiable`, `free`, `on_request`                                                   |
| condition                               | `new`, `used`, or null                                                                        |
| attributes[]                            | `{ key, value }`, validated against the category                                              |
| images[]                                | `{ publicId, sortOrder }`; first is primary                                                   |
| location                                | `{ state, city, locality, pinCode, point }`; point is GeoJSON, rounded to about 1 km (FR-019) |
| visibility                              | `local`, `region`, `india`                                                                    |
| allowPhoneReveal                        | boolean                                                                                       |
| status                                  | R, see Section 4                                                                              |
| moderation                              | `{ reasonCode, note, reviewedBy, reviewedAt }`                                                |
| policyAcceptedAt                        | set at submit                                                                                 |
| publishedAt, expiresAt, soldAt          | dates                                                                                         |
| soldViaAllMart                          | boolean or null                                                                               |
| viewCount, favouriteCount, enquiryCount | integers                                                                                      |
| version                                 | integer, for guarded edits                                                                    |

Drafts may omit fields; all rules apply at submit.

### favourites

`userId`, `listingId`. Unique pair.

### conversations

`listingId`, `buyerId`, `sellerId`, `lastMessageAt`, `lastMessagePreview`, `buyerUnread`, `sellerUnread`, `buyerArchivedAt`, `sellerArchivedAt`. Unique `(listingId, buyerId)`. Buyer and seller must differ.

### messages

`conversationId`, `senderId`, `kind` (`text`, `offer`, `system`), `body` (up to 2000), `offerId`, `clientMessageId` (unique per conversation and sender), `readAt`.

### offers

`conversationId`, `listingId`, `buyerId`, `sellerId`, `proposedBy`, `amount` (paise, above 0), `message` (up to 300), `status` (`pending`, `accepted`, `rejected`, `countered`), `counterOfId`, `respondedAt`. At most one pending offer per conversation. An accepted offer records negotiation only (FR-087).

### blocks

`blockerId`, `blockedUserId`. Unique pair.

### reports

`reporterId`, `targetType` (`listing`, `user`, `message`), `targetId`, `reason` (PRD FR-102 list), `details` (up to 1000), `evidence[]` (up to 3 image ids), `status` (`open`, `in_review`, `resolved`, `dismissed`), `priority`, `assignedTo`, `internalNotes[]`, `resolution`.

### notifications

`userId`, `type`, `title`, `body`, `targetType`, `targetId`, `readAt`. TTL per C-9.

### contact_reveals

`listingId`, `viewerId`, `sellerId`, `createdAt`. Stores no phone number. TTL per C-9.

### audit_logs

`actorId`, `action`, `targetType`, `targetId`, `reason`, `metadata`, `createdAt`. Append-only.

### settings

One document, `_id: "marketplace"`: radius options, posting limit per day, title and description limits, legal and grievance details.

### email_log, migrations

Email attempts with status and retry time (TTL 90 days, no bodies); applied migration ids.

## 4. Listing lifecycle

Only the listing service writes `status`, with a guarded update on the current status and version.

| From                        | To                                                     | Who                               |
| --------------------------- | ------------------------------------------------------ | --------------------------------- |
| draft                       | pending_review, archived                               | seller                            |
| pending_review              | active, rejected, changes_requested                    | moderator                         |
| changes_requested, rejected | pending_review, archived                               | seller                            |
| active                      | paused, sold, archived, pending_review (material edit) | seller                            |
| active, paused              | removed                                                | moderator                         |
| active                      | expired                                                | system                            |
| paused                      | active, sold, archived                                 | seller (active only if unexpired) |
| expired                     | pending_review, archived                               | seller (renew)                    |
| sold                        | archived                                               | seller                            |
| removed                     | active                                                 | moderator (restore)               |

## 5. Indexes

| Collection                      | Index                                                                                                                                                                  |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| users                           | unique partial `email`; unique partial `phone`                                                                                                                         |
| refresh_tokens, password_resets | unique `tokenHash`; TTL `expiresAt`                                                                                                                                    |
| categories                      | unique `slug`; `(parentId, sortOrder)`                                                                                                                                 |
| listings                        | 2dsphere `location.point`; text `title, description`; `(status, categoryPath, publishedAt)`; `(status, price)`; `(sellerId, status, updatedAt)`; `(status, expiresAt)` |
| favourites                      | unique `(userId, listingId)`                                                                                                                                           |
| conversations                   | unique `(listingId, buyerId)`; `(buyerId, lastMessageAt)`; `(sellerId, lastMessageAt)`                                                                                 |
| messages                        | `(conversationId, createdAt)`; unique `(conversationId, senderId, clientMessageId)`                                                                                    |
| offers                          | unique partial `conversationId` where pending                                                                                                                          |
| blocks                          | unique `(blockerId, blockedUserId)`                                                                                                                                    |
| reports                         | `(status, priority, createdAt)`; unique partial `(reporterId, targetType, targetId)` where open                                                                        |
| notifications                   | `(userId, createdAt)`                                                                                                                                                  |
| audit_logs                      | `(targetType, targetId, createdAt)`; `(actorId, createdAt)`                                                                                                            |

## 6. Atlas Search (listings)

**Index name:** `listings_search`

| Field             | Type        | Analyzer / options                                      | Purpose                                                       |
| ----------------- | ----------- | ------------------------------------------------------- | ------------------------------------------------------------- |
| `title`           | string      | `lucene.standard`, edge n-grams (min 2, max 10)         | Autocomplete and keyword match on title                       |
| `description`     | string      | `lucene.standard`                                       | Keyword match on description                                  |
| `categoryId`      | string      | exact / filter                                          | Filter by category                                            |
| `categoryPath[]`  | string[]    | exact / filter                                          | Filter by category path                                       |
| `city`            | string      | exact / filter                                          | Filter by city                                                |
| `price`           | number      | double / filter, range                                  | Filter by price range                                         |
| `status`          | string      | exact / filter                                          | Filter to `active` only                                       |
| `condition`       | string      | exact / filter                                          | Filter by condition                                           |
| `attributes.*`    | string/number | dynamic, filter                                         | Filter by category-specific attributes                        |
| `createdAt`       | date        | exact / sort                                            | Sort by newest first                                          |

**Ranking:** `createdAt` descending (newest first) as the default sort; `price` ascending/descending as requested; text score blended with recency for `q` searches. Only `status: "active"` and unexpired listings are searchable. Atlas Search replaces any separate search engine — no Elasticsearch in MVP.

## 7. Redis key design (cache / ephemeral data)

Redis holds **no data that cannot be rebuilt or lost safely**. All persistent data lives in MongoDB Atlas.

| Key pattern           | Value                                   | TTL           | Purpose                                                       |
| --------------------- | --------------------------------------- | ------------- | ------------------------------------------------------------- |
| `otp:{mobile}`        | keyed hash of the 6-digit OTP code      | 5 minutes     | OTP verification; one code per mobile, replaced on resend     |
| `otp-attempts:{mobile}` | integer counter of wrong attempts     | 1 hour        | Enforce 5-attempt lockout per mobile                          |
| `rl:{ip}:{route}`     | integer counter of requests             | per route group | Rate limiting (global, login, register, forgot, reset, etc.) |
| `session:{id}`        | refresh-token denylist entry (`"revoked"`) | until token expiry | Revoked refresh tokens; checked on every refresh            |
| `cache:{key}`         | any short-lived cached value            | configurable  | Rebuildable short-lived caches (e.g. category tree)          |

## 8. Data ownership

- **MongoDB Atlas** is the **only source of truth** for all persistent data: users, listings, categories, favourites, conversations, messages, offers, blocks, reports, notifications, contact_reveals, audit_logs, settings, email_log, refresh_tokens, password_resets.
- **Redis** holds only ephemeral, rebuildable data: OTP codes with TTL, rate-limit counters, refresh-token denylist, short-lived caches. Losing Redis does not lose any persistent data.
- **MongoDB Atlas Search** holds a derived, query-optimized copy of listing fields for search. It can be rebuilt from MongoDB if needed.
- **Cloudinary** holds media (images). Image identifiers are stored in MongoDB listings; the actual image bytes live in Cloudinary.

## 9. Access and privacy

- Every user-facing query includes the owner or participant id. Anything else returns 404.
- Public results include only `active`, unexpired listings from accounts in good standing.
- Public responses never contain phone, email, exact coordinates, moderation notes or password data.
- Staff access to conversations requires a linked report and writes an audit entry (FR-115).
- Account deletion anonymizes the user, archives listings and removes tokens. Records needed for safety are kept per C-9.

## 10. Transactions

- Submit, approve, reject, remove: listing status, audit entry (staff actions), notification.
- Send offer or counter: close the previous pending offer, create the offer and message, update the conversation.
- Favourite add or remove: favourite and `favouriteCount`.
- New conversation: conversation, first message, `enquiryCount`.

## 11. Migrations and seeds

Ordered, idempotent: `001-users-auth`, `002-categories`, `003-listings`, `004-engagement` (favourites, conversations, messages, offers, blocks), `005-trust` (reports, audit logs, contact reveals), `006-notifications-settings`.

Seeds: initial categories (FR-030), first super admin from environment variables, and clearly marked demo listings for local and staging only.

Backups: daily snapshots on a paid Atlas tier, with a restore test before launch.
