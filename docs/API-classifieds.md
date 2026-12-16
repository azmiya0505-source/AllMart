# AllMart — API.md (classifieds, Phase 1)

**Version:** 0.2 draft for owner approval
**Depends on:** PRD.md v1.0 and DATABASE-classifieds.md (decisions C-1 to C-10).

## 1. Conventions

- REST and JSON under `/api/v1`, same origin through the web proxy.
- Session: httpOnly access and refresh cookies, plus a CSRF header on state-changing requests.
- Strict schemas; unknown fields rejected. Request body limit 100 KB.
- Lists return `items, page, pageSize, total, totalPages` (default 20, max 50). Messages use a `before` cursor.
- Errors return `{ error: { code, message, requestId, fields, details } }`.
- Money is integer paise; times are ISO 8601 UTC.

**Access:** Public; User (signed in); Verified (signed in with verified phone); Staff (moderator or above); Admin (admin or above).
Suspended and banned accounts cannot post, chat, offer or reveal numbers.

## 2. Endpoints

### Auth and account

| Method and path                                                                       | Access  |
| ------------------------------------------------------------------------------------- | ------- |
| GET `/health`                                                                         | Public  |
| POST `/auth/otp/request`, `/auth/otp/verify`                                          | Public  |
| POST `/auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` | Public  |
| POST `/auth/refresh`, `/auth/logout`, `/auth/logout-all`                              | Session |
| GET, PATCH `/me`                                                                      | User    |
| POST `/me/password`, `/me/deactivate`                                                 | User    |
| POST `/me/phone/request`, `/me/phone/verify`                                          | User    |

### Discovery

| Method and path                                      | Access |
| ---------------------------------------------------- | ------ |
| GET `/categories`, `/categories/:slug` (with fields) | Public |
| GET `/listings`                                      | Public |
| GET `/listings/:id`, `/listings/:id/similar`         | Public |
| GET `/users/:id/public`, `/users/:id/listings`       | Public |

`GET /listings` parameters: `q`, `category`, `minPrice`, `maxPrice`, `condition`, `state`, `city`, `pinCode`, `lat`, `lng`, `radiusKm`, `attr.<key>` (filterable fields only), `sort` (`relevance`, `newest`, `price_asc`, `price_desc`, `distance`), `page`, `pageSize`. `distance` needs `lat` and `lng` and cannot be combined with `q` (C-5).

A sold or expired listing returns a limited body with its unavailable state (FR-072). Drafts, pending and rejected listings return 404 to everyone but the owner and staff.

### Seller

| Method and path                                             | Access        |
| ----------------------------------------------------------- | ------------- |
| POST `/me/listings` (create draft)                          | Verified      |
| GET `/me/listings`, `/me/listings/:id`                      | User, own     |
| PATCH `/me/listings/:id` (send `version`)                   | Verified, own |
| POST `/me/listings/:id/submit` (`acceptPolicy`)             | Verified, own |
| POST `/me/listings/:id/pause`, `/resume`, `/sold`, `/renew` | Verified, own |
| DELETE `/me/listings/:id` (archives)                        | User, own     |
| POST `/uploads/sign`                                        | Verified      |

### Favourites, chat and offers

| Method and path                                               | Access                   |
| ------------------------------------------------------------- | ------------------------ |
| GET `/me/favourites`; PUT, DELETE `/me/favourites/:listingId` | User                     |
| POST `/listings/:id/conversations` (first message or offer)   | Verified, not the seller |
| GET `/conversations`, `/conversations/:id/messages`           | Participant              |
| POST `/conversations/:id/messages` (`clientMessageId`)        | Verified participant     |
| POST `/conversations/:id/read`, `/archive`                    | Participant              |
| POST `/conversations/:id/offers`                              | Verified participant     |
| POST `/offers/:id/accept`, `/reject`, `/counter`              | The other party          |
| POST `/listings/:id/phone-reveal`                             | Verified, where enabled  |

### Safety and notifications

| Method and path                                                                 | Access    |
| ------------------------------------------------------------------------------- | --------- |
| POST `/reports`                                                                 | User      |
| GET `/me/blocks`; PUT, DELETE `/me/blocks/:userId`                              | User      |
| GET `/notifications`; POST `/notifications/:id/read`, `/notifications/read-all` | User, own |
| GET `/settings/public`                                                          | Public    |

### Staff and admin

| Method and path                                                                                   | Access |
| ------------------------------------------------------------------------------------------------- | ------ |
| GET `/admin/moderation/listings`, `/admin/listings/:id`                                           | Staff  |
| POST `/admin/listings/:id/decision` (`approve`, `reject`, `request_changes`, `remove`, `restore`) | Staff  |
| GET `/admin/reports`, `/admin/reports/:id`; PATCH `/admin/reports/:id`                            | Staff  |
| GET `/admin/reports/:id/conversation` (audited)                                                   | Staff  |
| GET `/admin/users`, `/admin/users/:id`                                                            | Admin  |
| POST `/admin/users/:id/status` (with reason)                                                      | Admin  |
| POST, PATCH `/admin/categories`, `/admin/categories/:id`                                          | Admin  |
| GET, PUT `/admin/settings`                                                                        | Admin  |
| GET `/admin/dashboard`, `/admin/audit-logs`                                                       | Admin  |

Changing staff roles is done by a server command in Phase 1, not the API.

## 3. Error codes

`VALIDATION_FAILED` 400, `UNAUTHENTICATED` 401, `INVALID_CREDENTIALS` 401, `OTP_INVALID` 400, `OTP_EXPIRED` 400, `FORBIDDEN` 403, `CSRF_INVALID` 403, `PHONE_NOT_VERIFIED` 403, `ACCOUNT_RESTRICTED` 403, `NOT_FOUND` 404, `ALREADY_EXISTS` 409, `VERSION_CONFLICT` 409, `INVALID_TRANSITION` 409, `OFFER_ALREADY_PENDING` 409, `LISTING_UNAVAILABLE` 409, `USER_BLOCKED` 403, `SELF_CONTACT` 422, `POSTING_LIMIT_REACHED` 422, `RATE_LIMITED` 429, `SERVICE_UNAVAILABLE` 503, `INTERNAL_ERROR` 500.

`USER_BLOCKED` uses neutral wording that does not say who blocked whom.

## 4. Rate limits (proposed)

Rate-limit counters live in Redis (`rl:{ip}:{route}` keys with per-route-group TTL).

| Action            | Limit                                                         |
| ----------------- | ------------------------------------------------------------- |
| All requests      | 300 per minute per IP                                         |
| OTP request       | 1 per 60 seconds and 5 per hour per phone; 20 per hour per IP |
| OTP verify        | 5 attempts per code                                           |
| Password login    | 5 per 15 minutes per account                                  |
| Listing submit    | 10 per day per user                                           |
| New conversations | 20 per hour per user                                          |
| Messages          | 30 per minute per user                                        |
| Offers            | 20 per hour per user                                          |
| Reports           | 10 per day per user                                           |
| Phone reveals     | 10 per day per user                                           |

## 5. Integrations

OTP provider (C-7), Cloudinary signed uploads (images only, 5 MB each), email provider, and a WebSocket channel for chat delivery (C-6). Location uses the selected city or PIN plus optional browser coordinates; a geocoding provider is not yet chosen. No payment gateway in Phase 1.

## 6. Required tests

- Users cannot read or change another user's listings, chats or notifications.
- Only allowed listing transitions succeed, including under concurrent requests.
- Non-active listings never appear in public search.
- Blocked users cannot start chats or send offers.
- OTP expiry, attempt and resend limits hold.
- Public responses never include phone, email or exact coordinates.
- Every staff action writes an audit entry.
