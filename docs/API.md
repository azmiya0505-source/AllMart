# AllMart — API.md

**Version:** 0.1 (Draft for approval)
**Depends on:** PRD.md (India variant), ARCHITECTURE.md, DATABASE.md
**Market:** India (INR, GST, Razorpay)

> **How to use this document (for the coding agent)**
>
> - This file defines every internal endpoint and every external integration. Do not add endpoints, parameters, or integrations that are not listed here without owner approval.
> - If this file conflicts with PRD.md on behavior, PRD.md wins. For technology it follows ARCHITECTURE.md; for field names and rules it follows DATABASE.md.
> - Tags: **[ASSUMPTION]** = provisional. **[DECISION NEEDED]** = blocked until the owner approves (Section 1).
> - Request and response field names use camelCase. Shapes are described in tables; the shared Zod schemas in `packages/shared` are the executable definition and must match this document exactly.

---

## 1. Decisions Requiring Owner Approval

| #     | Decision                                                                   | Proposed default                                                                                                                                                 | Impact if changed                                                                                   |
| ----- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| API-1 | **Refund marking for cancelled orders already paid online** (DATABASE D-3) | Add `POST /admin/orders/:id/refund-processed`.                                                                                                                   | Without it, such refunds can't be recorded in the system.                                           |
| API-2 | **Payment capture mode**                                                   | **Automatic capture** configured in the gateway dashboard; a successful payment is captured immediately.                                                         | Manual capture adds an authorize-then-capture step and one more admin action.                       |
| API-3 | **One pending online order per customer**                                  | A customer can have at most one order in Pending Payment. A second attempt returns a conflict that points to the existing order (continue payment or cancel it). | Auto-cancelling the earlier order is friendlier but risks racing with a payment that is completing. |
| API-4 | **Contact form spam protection**                                           | Rate limit plus a hidden honeypot field. No CAPTCHA in MVP.                                                                                                      | Add a CAPTCHA service later if spam appears.                                                        |
| API-5 | **Rate-limit numbers**                                                     | Values in Section 10 **[ASSUMPTION]**.                                                                                                                           | Tuning only.                                                                                        |
| API-6 | **Duplicate-email message on registration**                                | Tell the user the email is already registered (PRD Section 11 requires a clear message). This allows email enumeration, mitigated by rate limits.                | Generic message is more private but conflicts with the PRD.                                         |
| API-7 | **Invoice delivery format**                                                | API returns invoice **data**; the web app renders a printable page (no PDF, per PRD).                                                                            | PDF generation is a post-MVP item.                                                                  |

---

## 2. Internal Communication Overview

| Channel                | Path                                                      | Notes                                                                                             |
| ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Browser → API          | Same-origin `/api/v1/*` (the web host proxies to the API) | Cookies are first-party; no CORS is configured or needed.                                         |
| Web server (SSR) → API | Server-to-server using `API_INTERNAL_URL`                 | For public catalog pages. Forwards the request ID; forwards cookies only for authenticated pages. |
| API → MongoDB          | Driver connection, private network allow-list             | Only the API connects to the database.                                                            |
| API → third parties    | HTTPS with server-held credentials                        | Section 12.                                                                                       |
| Third parties → API    | Payment webhook only                                      | Section 11.                                                                                       |

There are **no other internal services** and no service-to-service APIs in MVP.

---

## 3. Global Conventions

### 3.1 Base and Versioning

- Base path: `/api/v1`. A breaking change creates `/api/v2`; additive changes (new optional fields) stay in v1.
- JSON only (`application/json`, UTF-8). The webhook endpoint reads the raw body but also uses JSON.
- Maximum request body: 100 KB (webhook: 1 MB). Larger requests are rejected with `PAYLOAD_TOO_LARGE`.

### 3.2 Standard Headers

| Header                       | Direction                          | Purpose                                                                                                             |
| ---------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `X-Request-Id`               | Response (and accepted on request) | Correlates logs, errors, and support. Generated if absent.                                                          |
| `X-CSRF-Token`               | Request                            | Required on state-changing requests that carry authentication cookies (Section 4.3).                                |
| `Idempotency-Key`            | Request                            | Required on `POST /orders`: 8 to 64 characters, unique per user and attempt.                                        |
| `Cache-Control`              | Response                           | Authenticated and admin responses: `no-store`. Public catalog reads: short-lived public caching (30 to 60 seconds). |
| `RateLimit-*`, `Retry-After` | Response                           | Rate-limit information (Section 10).                                                                                |

### 3.3 Data Formats

| Topic                  | Rule                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| IDs                    | Strings (the ObjectId text). Orders are also addressable by `orderNumber` in admin search only.                                    |
| Money                  | Integer **paise** with a sibling or implied currency `INR`. The API never returns formatted amounts.                               |
| Dates and times        | ISO 8601 in UTC (for example `2026-12-05T10:15:00Z`). Admin date filters are interpreted as **India Standard Time** calendar days. |
| Optional values        | Absent fields are returned as `null` (never empty strings).                                                                        |
| Booleans and enums     | True booleans; enum values exactly as listed in DATABASE.md Section 5.                                                             |
| Unknown request fields | **Rejected** with a validation error.                                                                                              |

### 3.4 HTTP Methods and Status Codes

| Method | Use                                                                |
| ------ | ------------------------------------------------------------------ |
| GET    | Read; safe and repeatable.                                         |
| POST   | Create or perform an action.                                       |
| PUT    | Replace a whole sub-resource (cart line quantity, admin settings). |
| PATCH  | Partial update of a resource.                                      |
| DELETE | Remove a resource.                                                 |

| Status    | Meaning                                                                       |
| --------- | ----------------------------------------------------------------------------- |
| 200       | Success with body                                                             |
| 201       | Created (body has the new resource)                                           |
| 202       | Accepted but not final (payment verification pending; password reset request) |
| 204       | Success, no body                                                              |
| 400       | Validation or malformed request                                               |
| 401       | Not logged in, or credentials wrong                                           |
| 403       | Logged in but not allowed (wrong role, CSRF failure)                          |
| 404       | Not found, **including resources owned by someone else**                      |
| 409       | State conflict (stock or price changed, invalid transition, duplicate)        |
| 413 / 415 | Body too large / wrong content type                                           |
| 422       | Request is valid but violates a business rule                                 |
| 429       | Rate limited                                                                  |
| 500       | Unexpected server error                                                       |
| 502 / 503 | A dependency failed or the service is unavailable                             |

---

## 4. Authentication and Authorization

### 4.1 Access Levels

| Level             | Meaning                                                                                          |
| ----------------- | ------------------------------------------------------------------------------------------------ |
| **Public**        | No login needed.                                                                                 |
| **Authenticated** | Valid session, any role.                                                                         |
| **Customer**      | Valid session with role `customer`. Admins receive 403 on customer-only actions (PRD Section 8). |
| **Admin**         | Valid session with role `admin`.                                                                 |
| **Gateway**       | Not a user: request must carry a valid payment-gateway signature.                                |

### 4.2 Session Mechanics (from ARCHITECTURE Section 8)

- On login or registration the API sets three cookies: an **access token** (about 15 minutes, httpOnly), a **refresh token** (7-day sliding, httpOnly, scoped to the auth path), and a **CSRF token** (readable by the page, used for the header). All are Secure and SameSite=Lax. Tokens are **never returned in response bodies** and never stored in browser storage.
- When the access token expires the client calls `POST /auth/refresh` once (the API rotates the refresh token), then retries the original request once. If refresh fails, the client redirects to login and keeps the cart.
- Logout revokes the refresh token server-side and clears the cookies.

### 4.3 CSRF

Every `POST`, `PUT`, `PATCH`, and `DELETE` that carries session cookies must send the CSRF header matching the CSRF cookie; otherwise the API returns `CSRF_INVALID` (403). Webhook and anonymous requests (login, register, forgot/reset password, contact) carry no session and are exempt.

### 4.4 Authorization Rules

1. Authentication and role are checked **before** validation and business logic on every non-public route.
2. Customer queries always scope by the authenticated user id. A resource that exists but belongs to someone else returns **404**, not 403.
3. All `/admin/*` routes require the Admin level, checked server-side on every request. Sensitive admin actions (order transition, refund marking, return decision, settings update) re-check the role against the database, not only the token.
4. The client never sends a user id, role, price, total, tax amount, or order status as authority. The server derives them.
5. Admin accounts are not created through the API (seed script only, PRD A6).

---

## 5. Request and Response Formats

### 5.1 Success Responses

- A single resource is returned **directly** (no wrapper).
- Mutations return the updated resource (or 204 where noted).
- Lists use the pagination shape below.

### 5.2 Pagination Shape

| Field        | Type  | Meaning                    |
| ------------ | ----- | -------------------------- |
| `items`      | Array | The page of resources      |
| `page`       | Int   | Current page (starts at 1) |
| `pageSize`   | Int   | Items per page             |
| `total`      | Int   | Total matching items       |
| `totalPages` | Int   | Total pages                |

A page beyond the last returns an empty `items` array (not an error).

### 5.3 Error Shape (every error, every endpoint)

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Please check the highlighted fields.",
    "requestId": "req_8f3a...",
    "fields": [{ "path": "mobile", "message": "Enter a 10-digit mobile number." }],
    "details": null
  }
}
```

- `code`: stable machine-readable string (Section 6.3).
- `message`: plain language, safe to show to the user, never technical.
- `fields`: only for validation errors; `path` uses dot notation (for example `shippingAddress.pinCode`).
- `details`: only where the UI needs data to recover (for example the list of changed cart lines on a stock conflict).
- Stack traces, internal messages, query text, and database errors are **never** included.

---

## 6. Validation and Error Conventions

### 6.1 Validation Rules

- Every request body, query string, and path parameter is validated against a shared schema before the handler runs.
- **Strict types:** a string field never accepts an object or array (blocks NoSQL operator injection); numbers must be integers where specified; unknown fields are rejected.
- **Normalization before validation:** trim strings, lowercase emails, collapse repeated whitespace in names.
- **Field limits** are those in DATABASE.md Section 4 (lengths, ranges, formats).
- Path IDs must be valid ObjectId text; otherwise 404 (not 400) to avoid leaking format rules.
- Validation errors report **all** failing fields at once.

### 6.2 Field Rules Used Across Endpoints

| Field              | Rule                                                                                   |
| ------------------ | -------------------------------------------------------------------------------------- |
| `email`            | Valid format, up to 254 characters, lowercased                                         |
| `password`         | 8 to 128 characters, must not equal the email; rules shown in the UI before submission |
| `name`, `fullName` | 1 to 100 characters                                                                    |
| `mobile`           | 10 digits, starts with 6 to 9                                                          |
| `pinCode`          | 6 digits, not starting with 0                                                          |
| `state`            | Code from the fixed state/UT list                                                      |
| `quantity`         | Integer 1 to 10                                                                        |
| Money              | Integer paise, 0 or greater                                                            |
| Pagination         | `page` 1 or more; `pageSize` 1 to 50 (default 20)                                      |
| `Idempotency-Key`  | 8 to 64 characters, letters, digits, hyphen, underscore                                |

### 6.3 Error Codes

| Code                           | Status | When                                                                                  | UI mapping (DESIGN.md Section 10.3)              |
| ------------------------------ | :----: | ------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `VALIDATION_FAILED`            |  400   | Invalid fields                                                                        | Inline field errors + error summary              |
| `UNAUTHENTICATED`              |  401   | No or expired session                                                                 | Silent refresh, then redirect to login           |
| `INVALID_CREDENTIALS`          |  401   | Wrong email or password (same message for both)                                       | Form alert                                       |
| `FORBIDDEN`                    |  403   | Wrong role                                                                            | 403 page                                         |
| `CSRF_INVALID`                 |  403   | Missing or wrong CSRF header                                                          | Refresh page prompt                              |
| `NOT_FOUND`                    |  404   | Missing, unpublished, or not yours                                                    | 404 state                                        |
| `EMAIL_TAKEN`                  |  409   | Registration with an existing email (API-6)                                           | Inline error with login link                     |
| `STOCK_CHANGED`                |  409   | An item is out of stock or has less stock than requested                              | Cart/checkout alert; `details` lists items       |
| `PRICE_CHANGED`                |  409   | `expectedTotal` differs from the current total                                        | Cart/checkout alert; `details` has the new quote |
| `PENDING_PAYMENT_EXISTS`       |  409   | Customer already has an order in Pending Payment (API-3); `details` has that order id | Prompt to continue or cancel it                  |
| `INVALID_TRANSITION`           |  409   | Order status change not allowed from the current status                               | Admin alert; refresh                             |
| `CATEGORY_NOT_EMPTY`           |  409   | Category still has products                                                           | Admin alert                                      |
| `CANCEL_NOT_ALLOWED`           |  422   | Order is past the cancellable statuses                                                | Order detail alert                               |
| `RETURN_NOT_ALLOWED`           |  422   | Not delivered, window passed, or already requested                                    | Order detail alert                               |
| `PRODUCT_NOT_PUBLISHABLE`      |  422   | Publishing without images                                                             | Admin inline error                               |
| `PAYMENT_VERIFICATION_FAILED`  |  400   | Payment signature or amount check failed                                              | Payment alert; do not retry blindly              |
| `PAYMENT_PROVIDER_UNAVAILABLE` |  503   | Gateway could not create the payment                                                  | Alert offering retry or Cash on Delivery         |
| `STORE_NOT_READY`              |  503   | Store legal/settings not completed (DATABASE 4.11)                                    | Generic unavailable page                         |
| `RATE_LIMITED`                 |  429   | Too many requests                                                                     | "Try again in N seconds" message                 |
| `PAYLOAD_TOO_LARGE`            |  413   | Body over the limit                                                                   | Inline error                                     |
| `UNSUPPORTED_MEDIA_TYPE`       |  415   | Not JSON                                                                              | Not user-facing                                  |
| `SERVICE_UNAVAILABLE`          |  503   | Database or core dependency down                                                      | Page-level error with Retry                      |
| `INTERNAL_ERROR`               |  500   | Anything unexpected                                                                   | Page-level error with Retry and the request ID   |

### 6.4 Idempotency and Retries

- `POST /orders` is idempotent per user and `Idempotency-Key`: repeating the same key returns the original order (and the same payment details) with status 200.
- Payment verify, cancel, and webhook handling are **naturally idempotent** (repeating them never double-applies).
- Clients retry only GET requests automatically (once, on network failure). They never auto-retry POST requests.

---

## 7. Pagination, Filtering, and Sorting

| Endpoint                | Parameters                                                                                                                                                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /products`         | `q` (keyword, up to 100 characters); `category` (category slug); `minPrice`, `maxPrice` (paise); `sort`: `newest` (default without `q`), `price_asc`, `price_desc`, `relevance` (default with `q`); `page`, `pageSize` |
| `GET /orders`           | `page`, `pageSize` (newest first)                                                                                                                                                                                      |
| `GET /admin/products`   | `q` (title keyword), `categoryId`, `isPublished`, `page`, `pageSize`                                                                                                                                                   |
| `GET /admin/orders`     | `status` (one or more, comma-separated), `paymentStatus`, `from`, `to` (dates, IST), `q` (exact order number **or** exact customer email), `needsAttention` (true), `page`, `pageSize`                                 |
| `GET /admin/returns`    | `status` (the return statuses), `page`, `pageSize`                                                                                                                                                                     |
| `GET /admin/complaints` | `status` (`open` or `resolved`), `page`, `pageSize`                                                                                                                                                                    |

Rules: only the listed filters and sort values are accepted; anything else is a validation error. Unpublished products never appear in public results. Out-of-stock products **do** appear (PRD FR-11).

---

## 8. Resource Shapes

### 8.1 Product

**List item:** `id`, `title`, `slug`, `price`, `mrp`, `discountPercent` (derived, null if none), `image` (main image URL or null), `category` (`id`, `name`, `slug`), `stockStatus` (`in_stock`, `low_stock`, `out_of_stock`), `stockLeft` (only when `low_stock`, otherwise null).

**Detail** adds: `description`, `images` (array of URLs, first is main), `maxQuantity` (the lesser of stock and 10), `netQuantity`, `manufacturer`, `countryOfOrigin`. Never exposed publicly: `hsnCode`, `gstRate`, exact `stock`, `isPublished`.

**Admin product** adds: `stock`, `gstRate`, `hsnCode`, `isPublished`, `createdAt`, `updatedAt`, and `images` as `{publicId, url}` items.

### 8.2 Cart

| Field           | Meaning                                                                                                                                                              |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items[]`       | `productId`, `slug`, `title`, `image`, `unitPrice`, `mrp`, `quantity`, `maxQuantity`, `lineTotal`, `issue` (null, `out_of_stock`, `quantity_reduced`, `unavailable`) |
| `itemCount`     | Total quantity                                                                                                                                                       |
| `subtotal`      | Sum of line totals for lines without an issue                                                                                                                        |
| `adjustments[]` | Present on merge: lines reduced or removed, with reason                                                                                                              |

Prices come live from products (the cart stores none).

### 8.3 Quote

`items[]` (same line shape as the cart), `subtotal`, `shippingFee`, `tax` (`total`, `cgst`, `sgst`, `igst`; per DATABASE 4.8), `total`, `canCheckout` (boolean), `changes[]` (`productId`, `type`: `out_of_stock`, `quantity_reduced`, `unavailable`, with the new quantity where relevant), `freeShippingRemaining` (paise, or null).

### 8.4 Address

`id`, `fullName`, `mobile`, `line1`, `line2`, `landmark`, `city`, `state`, `pinCode`, `isDefault`.

### 8.5 Order (customer view)

| Field                                      | Meaning                                                                                           |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| `id`, `orderNumber`, `createdAt`           | Identity                                                                                          |
| `status`, `paymentMethod`, `paymentStatus` | Current state                                                                                     |
| `items[]`                                  | `productId`, `title`, `image`, `unitPrice`, `quantity`, `lineTotal`                               |
| `shippingAddress`                          | Snapshot                                                                                          |
| `subtotal`, `shippingFee`, `tax`, `total`  | Amounts                                                                                           |
| `courierName`, `trackingNumber`            | Null until shipped                                                                                |
| `statusHistory[]`                          | `status`, `at` (no actor ids)                                                                     |
| `reservationExpiresAt`                     | Only while Pending Payment                                                                        |
| `return`                                   | `reason`, `requestedAt`, `adminNote` (visible after a decision), or null                          |
| `invoiceAvailable`                         | Boolean                                                                                           |
| `allowedActions`                           | `canCancel`, `canRequestReturn`, `canRetryPayment` (computed server-side so the UI never guesses) |

**Order list item:** `id`, `orderNumber`, `createdAt`, `status`, `total`, `itemCount`, `thumbnails` (up to 3 image URLs).

### 8.6 Order (admin view)

Customer view plus: `customer` (`id`, `name`, `email`), `statusHistory` with actor role and actor id, `payments[]` (`gateway`, `gatewayOrderId`, `gatewayPaymentId`, `status`, `amount`, `createdAt`), `needsAttention`, `attentionReason`, `allowedTransitions[]` (the next statuses the server will accept).

**Admin list item:** `id`, `orderNumber`, `createdAt`, `customerName`, `customerEmail`, `status`, `paymentMethod`, `paymentStatus`, `total`, `needsAttention`.

### 8.7 Invoice

`number`, `issuedAt`, `seller` (`legalName`, `address`, `gstin`), `buyer` (`name`), `placeOfSupply` (state), `shippingAddress`, `items[]` (`title`, `hsnCode`, `quantity`, `unitPrice`, `taxableValue`, `gstRate`, `taxAmount`, `lineTotal`), `shipping` (`fee`, `taxAmount`), `tax` (`cgst`, `sgst`, `igst`, `total`), `total`, `paymentMethod`. Returned only for orders that have an invoice; otherwise `NOT_FOUND`.

### 8.8 Public Settings

`shippingFee`, `freeShippingThreshold`, `store` (`legalName`, `registeredAddress`, `websiteName`, `customerCareEmail`, `customerCarePhone`, `gstin`), `grievanceOfficer` (`name`, `email`, `phone`).

---

## 9. Endpoint Reference (prefix `/api/v1`)

**Legend:** CSRF applies to all state-changing requests with session cookies (Section 4.3). All lists use Section 5.2. All errors use Section 5.3. "Rate" refers to Section 10 groups.

### 9.1 Health

| Endpoint      | Access | Purpose and response                                                                                                                                                                                     |
| ------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /health` | Public | Returns `status: ok` and whether the database responds. Returns 503 with `status: unavailable` if the database is down. Contains no version, configuration, or error details. Used by uptime monitoring. |

### 9.2 Auth

| Endpoint                     | Access         | Request                     | Success                                                                               | Notable errors                                                                                          |
| ---------------------------- | -------------- | --------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `POST /auth/register`        | Public         | `name`, `email`, `password` | 201: user (`id`, `name`, `email`, `role`); sets session cookies                       | `EMAIL_TAKEN`, `VALIDATION_FAILED`, `RATE_LIMITED`                                                      |
| `POST /auth/login`           | Public         | `email`, `password`         | 200: user; sets cookies                                                               | `INVALID_CREDENTIALS`, `RATE_LIMITED`                                                                   |
| `POST /auth/logout`          | Authenticated  | none                        | 204; revokes refresh token; clears cookies                                            | none                                                                                                    |
| `POST /auth/refresh`         | Refresh cookie | none                        | 204; rotates and sets new cookies                                                     | `UNAUTHENTICATED` (revoked, expired, or reused token; reuse revokes the whole token family)             |
| `POST /auth/forgot-password` | Public         | `email`                     | **202 always**, same body whether or not the account exists; emails a link if it does | `RATE_LIMITED`                                                                                          |
| `POST /auth/reset-password`  | Public         | `token`, `newPassword`      | 204; revokes all the user's refresh tokens                                            | `VALIDATION_FAILED` (invalid, expired, or used token returns a generic "link expired" validation error) |

Login for an anonymized account (`deletedAt` set) fails like wrong credentials.

### 9.3 Account and Addresses

| Endpoint                   | Access        | Request                          | Success                                        | Notes                                                             |
| -------------------------- | ------------- | -------------------------------- | ---------------------------------------------- | ----------------------------------------------------------------- |
| `GET /me`                  | Authenticated | none                             | 200: `id`, `name`, `email`, `role`             | Used by the web app to restore state                              |
| `PATCH /me`                | Authenticated | `name`                           | 200: user                                      | Email is not editable (PRD FR-4)                                  |
| `POST /me/password`        | Authenticated | `currentPassword`, `newPassword` | 204; revokes other refresh tokens              | `INVALID_CREDENTIALS` if current is wrong                         |
| `GET /me/addresses`        | Customer      | none                             | 200: array of addresses (max 5, no pagination) |                                                                   |
| `POST /me/addresses`       | Customer      | address fields, `isDefault`      | 201: address                                   | `VALIDATION_FAILED`; **422** `ADDRESS_LIMIT_REACHED` when 5 exist |
| `PATCH /me/addresses/:id`  | Customer      | any address fields               | 200: address                                   | Setting `isDefault` unsets the old default in one transaction     |
| `DELETE /me/addresses/:id` | Customer      | none                             | 204                                            | Orders keep their own address copy                                |

### 9.4 Catalog (public)

| Endpoint               | Access | Request                      | Success                                                    |
| ---------------------- | ------ | ---------------------------- | ---------------------------------------------------------- |
| `GET /categories`      | Public | none                         | 200: array of `id`, `name`, `slug`                         |
| `GET /products`        | Public | filters and sort (Section 7) | 200: paginated product list items (published only)         |
| `GET /products/:slug`  | Public | none                         | 200: product detail; `NOT_FOUND` if unpublished or missing |
| `GET /settings/public` | Public | none                         | 200: public settings (Section 8.8)                         |

### 9.5 Contact and Complaints

| Endpoint        | Access | Request                                                                                   | Success                            | Notes                                                                                                                                                                                                                                        |
| --------------- | ------ | ----------------------------------------------------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /contact` | Public | `name`, `email`, `orderNumber` (optional), `message`, `website` (honeypot; must be empty) | 201: `{ reference: complaint id }` | Stores the complaint, sends the acknowledgement email to the customer (with a copy of the recorded complaint) and a notice to the grievance officer. If the honeypot is filled, return 201 but store and send nothing. Rate group `contact`. |

### 9.6 Cart

| Endpoint                        | Access   | Request                                                       | Success                        | Notable errors                                                                                                                                           |
| ------------------------------- | -------- | ------------------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /cart`                     | Customer | none                                                          | 200: cart (Section 8.2)        |                                                                                                                                                          |
| `PUT /cart/items/:productId`    | Customer | `quantity` (1 to 10)                                          | 200: cart                      | `NOT_FOUND` (unknown/unpublished product), `STOCK_CHANGED` (quantity above stock; `details` has `maxQuantity`), 422 `CART_LIMIT_REACHED` (over 50 lines) |
| `DELETE /cart/items/:productId` | Customer | none                                                          | 200: cart                      |                                                                                                                                                          |
| `POST /cart/merge`              | Customer | `items[]` of `productId`, `quantity` (the guest cart; max 50) | 200: cart with `adjustments[]` | Adds quantities to the existing lines, capped by stock and 10; unavailable products are dropped and reported                                             |

### 9.7 Checkout and Orders

| Endpoint                          | Access   | Request                                                                                  | Success                                                                                                                                                                                                                            | Notable errors                                                                                                                  |
| --------------------------------- | -------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `POST /checkout/quote`            | Customer | `addressId` (optional; needed for the CGST/SGST vs IGST split)                           | 200: quote (Section 8.3)                                                                                                                                                                                                           | `NOT_FOUND` (address), `STORE_NOT_READY`                                                                                        |
| `POST /orders`                    | Customer | `addressId`, `paymentMethod` (`online`/`cod`), `expectedTotal`; header `Idempotency-Key` | **201** new order (**200** if the key was repeated). Response: order (8.5) plus, for `online`, a `payment` object: `gateway`, `keyId` (public key), `gatewayOrderId`, `amount`, `currency`, `prefill` (`name`, `email`, `contact`) | `STOCK_CHANGED`, `PRICE_CHANGED`, `PENDING_PAYMENT_EXISTS`, `PAYMENT_PROVIDER_UNAVAILABLE`, `STORE_NOT_READY`, 422 `CART_EMPTY` |
| `POST /orders/:id/payment/retry`  | Customer | none                                                                                     | 200: order plus a new `payment` object                                                                                                                                                                                             | Only for online orders in Pending Payment with an unexpired reservation; otherwise 422 `RETRY_NOT_ALLOWED`                      |
| `POST /orders/:id/payment/verify` | Customer | `gatewayOrderId`, `gatewayPaymentId`, `signature` (from the gateway checkout result)     | **200** order (now Confirmed) **or 202** order with `paymentStatus: pending` if verification is not yet conclusive                                                                                                                 | `PAYMENT_VERIFICATION_FAILED`                                                                                                   |
| `GET /orders`                     | Customer | `page`, `pageSize`                                                                       | 200: paginated order list items                                                                                                                                                                                                    |                                                                                                                                 |
| `GET /orders/:id`                 | Customer | none                                                                                     | 200: order (8.5)                                                                                                                                                                                                                   | `NOT_FOUND`                                                                                                                     |
| `POST /orders/:id/cancel`         | Customer | none                                                                                     | 200: order (repeating on an already-cancelled order returns 200)                                                                                                                                                                   | `CANCEL_NOT_ALLOWED`                                                                                                            |
| `POST /orders/:id/return`         | Customer | `reason` (1 to 500)                                                                      | 200: order with `return` set and status Return Requested                                                                                                                                                                           | `RETURN_NOT_ALLOWED`                                                                                                            |
| `GET /orders/:id/invoice`         | Customer | none                                                                                     | 200: invoice (8.7)                                                                                                                                                                                                                 | `NOT_FOUND`                                                                                                                     |

**Order creation rules (server side)**

1. The order is built **from the server-side cart**, never from client-supplied items or prices.
2. Totals, tax, and shipping are recomputed; if the result differs from `expectedTotal`, the API returns `PRICE_CHANGED` with the new quote in `details` and creates nothing.
3. One database transaction decrements stock and creates the order and, for online orders, the payment record (DATABASE Section 10). External gateway calls happen **after** the transaction.
4. If the gateway call fails after the order exists, the order is **cancelled immediately and stock restored**, and the API returns `PAYMENT_PROVIDER_UNAVAILABLE` (the user may retry or choose Cash on Delivery).
5. **The cart is cleared only when the order becomes Confirmed** (at creation for Cash on Delivery; on verification or webhook for online orders), so a failed payment leaves the cart intact (PRD FR-21).
6. Cancelling an online order that was already paid sets `paymentStatus` to `refund_due`.

### 9.8 Admin: Dashboard and Settings

| Endpoint               | Access | Request                                                                                                                | Success                                                                                                                                                     |
| ---------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/dashboard` | Admin  | none                                                                                                                   | 200: `ordersToday`, `revenueToday` (paise), `pendingOrders`, `lowStockProducts[]` (`id`, `title`, `stock`; up to 20), using the definitions in DATABASE D-6 |
| `GET /admin/settings`  | Admin  | none                                                                                                                   | 200: all settings                                                                                                                                           |
| `PUT /admin/settings`  | Admin  | `shippingFee`, `freeShippingThreshold`, `shippingGstRate`, `lowStockThreshold`, `store` and `grievanceOfficer` objects | 200: settings. GSTIN format and state code are validated                                                                                                    |

### 9.9 Admin: Catalog

| Endpoint                       | Access | Request                                                                                                      | Success                                                                                                  | Notes                                                                                                                                                                                                                                   |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/categories`        | Admin  | none                                                                                                         | 200: categories with `productCount`                                                                      |                                                                                                                                                                                                                                         |
| `POST /admin/categories`       | Admin  | `name`, optional `slug` (generated if absent)                                                                | 201                                                                                                      | Slug must be unique                                                                                                                                                                                                                     |
| `PATCH /admin/categories/:id`  | Admin  | `name`, `slug`                                                                                               | 200                                                                                                      |                                                                                                                                                                                                                                         |
| `DELETE /admin/categories/:id` | Admin  | none                                                                                                         | 204                                                                                                      | `CATEGORY_NOT_EMPTY` if products exist                                                                                                                                                                                                  |
| `GET /admin/products`          | Admin  | filters (Section 7)                                                                                          | 200: paginated admin products                                                                            |                                                                                                                                                                                                                                         |
| `POST /admin/products`         | Admin  | all product fields (DATABASE 4.6), `images` as an ordered array of image identifiers, optional `isPublished` | 201                                                                                                      | Image identifiers must start with the configured upload folder; max 5                                                                                                                                                                   |
| `GET /admin/products/:id`      | Admin  | none                                                                                                         | 200: admin product                                                                                       |                                                                                                                                                                                                                                         |
| `PATCH /admin/products/:id`    | Admin  | any product fields, including `isPublished`; **`stockDelta`** (signed integer) instead of an absolute stock  | 200                                                                                                      | `stockDelta` is an atomic adjustment so it can't overwrite concurrent order decrements; resulting stock below 0 is rejected. `PRODUCT_NOT_PUBLISHABLE` if publishing with no images. No delete endpoint (products are only unpublished) |
| `POST /admin/uploads/sign`     | Admin  | none                                                                                                         | 200: `cloudName`, `apiKey` (public), `timestamp`, `folder`, `signature`, `allowedFormats`, `maxFileSize` | Rate group `uploads`                                                                                                                                                                                                                    |

### 9.10 Admin: Orders, Returns, Complaints

| Endpoint                                  | Access | Request                                                                                    | Success                                                                                      | Notes                                                                                                                                                |
| ----------------------------------------- | ------ | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /admin/orders`                       | Admin  | filters (Section 7)                                                                        | 200: paginated admin list items                                                              |                                                                                                                                                      |
| `GET /admin/orders/:id`                   | Admin  | none                                                                                       | 200: admin order (8.6)                                                                       |                                                                                                                                                      |
| `POST /admin/orders/:id/transition`       | Admin  | `to` (target status), `courierName` and `trackingNumber` (required when `to` is `shipped`) | 200: admin order                                                                             | `INVALID_TRANSITION`. Uses a guarded update. Triggers the matching email. Moving a COD order to Delivered sets payment status to paid (DATABASE D-7) |
| `GET /admin/returns`                      | Admin  | `status`, `page`, `pageSize`                                                               | 200: paginated: order `id`, `orderNumber`, `customerName`, `reason`, `requestedAt`, `status` | Reads orders in the return statuses                                                                                                                  |
| `POST /admin/returns/:orderId/decision`   | Admin  | `decision` (`approve`/`reject`), `adminNote` (optional, up to 500)                         | 200: admin order (status Return Approved or Return Rejected)                                 | `INVALID_TRANSITION`. Sends the decision email                                                                                                       |
| `POST /admin/orders/:id/refund-processed` | Admin  | none                                                                                       | 200: admin order                                                                             | **Pending API-1.** Allowed only when `paymentStatus` is `refund_due`; sets it to `refunded`                                                          |
| `GET /admin/complaints`                   | Admin  | `status`, paging                                                                           | 200: paginated complaints                                                                    |                                                                                                                                                      |
| `PATCH /admin/complaints/:id`             | Admin  | `status` (`open`/`resolved`)                                                               | 200                                                                                          | Sets or clears `resolvedAt`                                                                                                                          |

Moving an order to Refunded after a return approval uses `POST /admin/orders/:id/transition` with `to: refunded`, which also sets `paymentStatus` to `refunded`.

---

## 10. Rate Limiting

### 10.1 Approach

- Rate-limit counters live in **Redis** (`rl:{ip}:{route}` keys with per-route-group TTL), so limits are shared across API instances and survive restarts.
- The API must trust only the hosting proxy's forwarded address when determining the client IP (configured by `TRUST_PROXY`); otherwise limits can be bypassed or all users appear as one IP.
- Responses include standard `RateLimit-*` headers; exceeding a limit returns **429** `RATE_LIMITED` with `Retry-After`.
- Limits are checked **before** expensive work (hashing, database).
- Rate-limit events are logged without personal data (IP is truncated or hashed in logs).

### 10.2 Limits **[ASSUMPTION, API-5]**

| Group      | Applies to                   | Limit                                                                                               |
| ---------- | ---------------------------- | --------------------------------------------------------------------------------------------------- |
| `global`   | All requests                 | 300 per minute per IP                                                                               |
| `login`    | `POST /auth/login`           | 10 per 15 minutes per IP **and** 5 per 15 minutes per email                                         |
| `register` | `POST /auth/register`        | 5 per hour per IP                                                                                   |
| `forgot`   | `POST /auth/forgot-password` | 5 per hour per IP **and** 3 per hour per email                                                      |
| `reset`    | `POST /auth/reset-password`  | 10 per hour per IP                                                                                  |
| `refresh`  | `POST /auth/refresh`         | 30 per minute per IP                                                                                |
| `contact`  | `POST /contact`              | 5 per hour per IP                                                                                   |
| `cart`     | Cart writes                  | 120 per minute per user                                                                             |
| `orders`   | `POST /orders`               | 10 per hour per user                                                                                |
| `payment`  | Verify and retry             | 30 per hour per user                                                                                |
| `uploads`  | `POST /admin/uploads/sign`   | 60 per minute per admin                                                                             |
| `admin`    | All other `/admin/*`         | 600 per minute per admin                                                                            |
| `webhooks` | `POST /webhooks/payments`    | Not limited by IP (gateway addresses vary); protected by signature verification and body-size limit |

The email-keyed limits count attempts whether or not the account exists, so they don't reveal which emails are registered.

---

## 11. Webhooks and Verification

### 11.1 Payment Webhook

| Item              | Value                                                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint          | `POST /webhooks/payments` (Access: Gateway)                                                                                                                    |
| Subscribed events | `order.paid` and `payment.captured` (success), `payment.failed` (failure). Other events are acknowledged and ignored (refunds are manual in MVP).              |
| Signature         | Header `X-Razorpay-Signature`: an HMAC-SHA256 hex digest of the **raw request body** using the **webhook secret** (a different secret from the API key secret) |
| Event id          | Header `x-razorpay-event-id`, unique per event, used for duplicate detection                                                                                   |
| Delivery behavior | At-least-once; events can arrive duplicated or out of order                                                                                                    |

### 11.2 Processing Steps

1. **Capture the raw body** before any JSON parsing (the route is excluded from the JSON body parser). Reject non-JSON content types and oversized bodies.
2. **Verify the signature** with a constant-time comparison against the raw bytes. On failure return **400**, log a security warning (no body), and process nothing.
3. **Deduplicate:** insert the event id into `webhook_events`. If it already exists, return **200** immediately (duplicate).
4. Parse the payload and find the `payment_records` entry by `gatewayOrderId`. If none exists, log at error level and return **200** (retrying would not help); this also feeds the reconciliation job.
5. **Check the amount and currency** in the event against the stored payment record and order; on mismatch, do not confirm, set the order's `needsAttention` with a reason, log at error level, and return 200.
6. **Apply the event with forward-only state changes:**
   - Success event: run the same confirmation routine as `payment/verify` (guarded Pending Payment → Confirmed, invoice assignment, cart clear, email). If the order is already Confirmed, do nothing. If the order was already **Cancelled or expired**, set `needsAttention` (money captured on a closed order) and log at error level.
   - Failure event: mark the payment record `failed`; the order **stays Pending Payment** so the customer can retry until the reservation expires.
   - Never move a paid order back to a failed or pending state, regardless of arrival order.
7. Set `processedAt` on the event record and return **200** quickly. Slow follow-ups (emails) happen after acknowledgement.
8. If processing fails because of a transient error (for example the database is down), **return a 5xx and remove the event record** so the gateway's retry is processed.

### 11.3 Gateway Retry and Recovery

- The gateway retries failed deliveries for a limited period and may **disable the webhook after persistent failures**. Therefore: alert on any run of webhook errors, and rely on the **reconciliation job** (ARCHITECTURE Section 5.5) which queries the gateway for payments on stale Pending Payment orders. The webhook is the fast path; reconciliation is the safety net.
- The client callback (`payment/verify`) and the webhook are interchangeable triggers for confirmation; whichever arrives first wins.

### 11.4 Client Payment Verification (not a webhook)

`POST /orders/:id/payment/verify` verifies the gateway's checkout result: the signature is an HMAC-SHA256 of `gatewayOrderId|gatewayPaymentId` using the **API key secret** (a different secret from the webhook secret), compared in constant time. The API also checks that `gatewayOrderId` belongs to this order and the amount matches the stored record. A valid signature confirms the order. Any mismatch returns `PAYMENT_VERIFICATION_FAILED` and changes nothing (the webhook or reconciliation decides).

### 11.5 Webhook Hygiene

- Do not log webhook bodies (they contain customer contact details); log event id, type, order number, and outcome.
- Keep the webhook secret only in the API environment; rotate it by updating the gateway setting and the environment variable together during a quiet period.
- Test mode webhooks point to staging; live webhooks point to production only.

---

## 12. External Integrations

### 12.1 Summary

| Service           | Direction                                       | Purpose                                                                  | Credentials                                 | Timeout                                         | Retry                                                                         |
| ----------------- | ----------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------------------------- |
| **Razorpay**      | API → gateway; gateway → API (webhook)          | Create gateway orders; fetch payments for reconciliation; webhook events | Key id (public), key secret, webhook secret | 10 s                                            | Create order: 1 retry on network error or 5xx; fetch: handled by job schedule |
| **Cloudinary**    | Browser → Cloudinary (direct upload); API signs | Product image upload and delivery                                        | Cloud name and API key (public), API secret | Signing is local; no outbound call              | None                                                                          |
| **Resend**        | API → email provider                            | Transactional email                                                      | API key                                     | 10 s                                            | Via `email_log` retries (up to 5 attempts, about 5 minutes apart)             |
| **Sentry**        | API and web → Sentry                            | Error tracking                                                           | DSNs                                        | Non-blocking                                    | None                                                                          |
| **MongoDB Atlas** | API → database                                  | Data                                                                     | Connection string                           | Server selection and operation timeouts of 10 s | Driver-level retry for transient errors                                       |
| **Redis**         | API → cache                                     | OTP TTLs, rate-limit counters, refresh-token denylist, short-lived caches | Connection string (`REDIS_URI`)             | 5 s                                             | None (caches are rebuildable; rate limits reset on TTL)                       |

All outbound calls go through the wrapper modules in ARCHITECTURE Section 10 so they can be mocked in tests. No integration is called from the browser except the gateway's checkout script and the direct image upload.

### 12.2 Razorpay Operations

| Operation                          | When                                                                   | Details                                                                                                                                    |
| ---------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Create gateway order               | After the order transaction commits (order creation and payment retry) | Amount in paise, currency `INR`, receipt set to the order number, notes holding the internal order id. Result stored in `payment_records`. |
| Verify checkout result             | `payment/verify`                                                       | Local signature check (Section 11.4); no outbound call                                                                                     |
| Fetch payments for a gateway order | Reconciliation job                                                     | Used to resolve stale Pending Payment orders and to check for captured payments before expiring a reservation                              |
| Receive webhooks                   | Section 11                                                             |                                                                                                                                            |

- The public **key id** is returned to the browser in the order response so the checkout widget can open; the **key secret and webhook secret are never sent to the browser**.
- Capture mode is automatic (API-2).
- Card, UPI, and bank details are entered inside the gateway's widget and **never reach AllMart's servers or database**.

### 12.3 Cloudinary Flow

1. Admin form asks `POST /admin/uploads/sign`.
2. The API returns a time-limited signature for a fixed folder, permitted formats (JPEG, PNG, WebP), and maximum size (5 MB). The **API secret never leaves the server**.
3. The browser uploads directly to Cloudinary and receives an image identifier.
4. On product save, the API accepts only identifiers that start with the configured folder and rejects others.
5. Unused or replaced images remain in storage (no cleanup in MVP). Image delivery URLs are built server-side from the cloud name and identifier.

### 12.4 Email (Resend)

- Sent **after** the database change commits and never inside a transaction.
- Types and triggers follow DATABASE.md Section 5 (confirmed, shipped with tracking, delivered, cancelled, return decision, welcome, password reset, complaint acknowledgement and notice).
- Each send creates an `email_log` entry; a failed send is retried by the scheduled job and never blocks or fails the user's request.
- Where the provider supports an idempotency key, use the `email_log` id so a retry cannot create a duplicate email.
- Content is limited to order essentials (order number, items, total, delivery city and state, tracking details). Password reset emails contain only a single-use link and are never logged.

### 12.5 Sentry

Errors only; no performance tracing in MVP. Before sending, strip cookies, authorization headers, request bodies, query strings with tokens, and personal data; attach the request ID and user id (not email).

---

## 13. Data Privacy

| Topic                           | Rule                                                                                                                                                                                                                                                     |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Data shared with Razorpay**   | Amount, currency, order number as receipt, internal order id as a note, and optional checkout prefill (customer name, email, mobile) so the widget can pre-fill. The Privacy Policy must name the gateway. Prefill can be disabled if the owner prefers. |
| **Data shared with Cloudinary** | Product images only; no customer data.                                                                                                                                                                                                                   |
| **Data shared with Resend**     | Recipient email and the email content described in Section 12.4.                                                                                                                                                                                         |
| **Data shared with Sentry**     | Scrubbed error metadata only.                                                                                                                                                                                                                            |
| **Responses**                   | Return only fields listed in Section 8. Never return `passwordHash`, token hashes, `needsAttention` or actor ids to customers, or any secret to any client.                                                                                              |
| **Account existence**           | Forgot-password never reveals whether an email is registered. Login uses one generic failure message. Registration reveals duplicates by PRD requirement (API-6) and is rate limited.                                                                    |
| **Caching**                     | Authenticated and admin responses are `no-store`; no personal data in public cache.                                                                                                                                                                      |
| **Logging**                     | Log request ID, route, status, duration, user id, and order identifiers. Never log passwords, tokens, cookies, reset links, request bodies, full addresses, webhook bodies, or gateway secrets.                                                          |
| **URLs**                        | No personal data or tokens in query strings, except the single-use reset token in the emailed link, which the web page immediately exchanges through `POST /auth/reset-password` and removes from the address bar.                                       |
| **Retention and deletion**      | Follows DATABASE.md Sections 9.3 and 9.4.                                                                                                                                                                                                                |

---

## 14. Failure Handling

### 14.1 General Rules

- Every external call has a timeout (Section 12.1), a bounded retry policy, and a defined user-facing outcome.
- External calls are **never made inside database transactions**; the order of operations is always: commit data → call external service → record the result → compensate if needed.
- The system must remain correct when an external service is slow, down, or sends duplicates: state changes are guarded, forward-only, and idempotent.
- No raw provider errors reach users; they are mapped to error codes (Section 6.3). Provider error details go to logs and Sentry only.
- Graceful shutdown: stop accepting requests, finish in-flight ones, stop jobs, close connections.

### 14.2 Failure Matrix

| Failure                                       | Behavior                                                 | User sees                                       | Recovery                                                                           |
| --------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| **Database unavailable**                      | API returns 503; health check reports unavailable        | Page-level "temporarily unavailable" with Retry | Automatic when the database returns; alert owner                                   |
| **Gateway create-order fails**                | Order cancelled and stock restored immediately           | Alert offering retry or Cash on Delivery        | Customer retries or switches to COD                                                |
| **Gateway slow (timeout)**                    | Treated as failure after 10 s with one retry             | Same as above                                   | Same                                                                               |
| **Customer pays but closes the browser**      | Webhook confirms the order                               | Confirmation email arrives                      | Webhook, else reconciliation job                                                   |
| **Verify call fails or returns inconclusive** | Returns 202 with payment pending                         | "We're confirming your payment"                 | Webhook or reconciliation resolves, email sent                                     |
| **Webhook missed or delayed**                 | Order stays Pending Payment up to the reservation window | Pending state shown                             | Reconciliation job checks the gateway before expiring the reservation              |
| **Webhook duplicate or out of order**         | Ignored or forward-only (Section 11.2)                   | Nothing                                         | None needed                                                                        |
| **Payment captured after the order expired**  | `needsAttention` set; error logged                       | Order shows cancelled; owner is alerted         | Owner refunds manually; marks refund processed                                     |
| **Webhook endpoint down for a long time**     | Gateway may disable it                                   | None directly                                   | Alert on errors; reconciliation covers the gap; re-enable in the gateway dashboard |
| **Email provider down**                       | Request succeeds; email marked failed                    | Delayed email                                   | Retry job (5 attempts); owner alerted after repeated failure                       |
| **Image service down**                        | Upload fails in the browser; API unaffected              | Admin sees an upload error with retry           | Retry later                                                                        |
| **Sentry down**                               | Ignored                                                  | Nothing                                         | None                                                                               |
| **Rate-limit store reset (restart)**          | Counters reset                                           | Nothing                                         | Acceptable in MVP                                                                  |
| **Unexpected exception**                      | 500 with request ID                                      | Generic error with Retry                        | Investigate via request ID                                                         |

### 14.3 Client-Side Behavior

- The API client maps error codes to the DESIGN.md states; it retries a failed GET once, refreshes the session once on 401, and **never** auto-retries POST requests.
- After `PAYMENT_PROVIDER_UNAVAILABLE`, the UI offers retry and Cash on Delivery.
- After `PENDING_PAYMENT_EXISTS`, the UI offers to continue payment or cancel the pending order, then start again.
- After `STOCK_CHANGED` or `PRICE_CHANGED`, the UI shows what changed and requires the customer to review the cart before trying again.

---

## 15. Environment Variables

All values are read and validated at startup; the process refuses to start if a required variable is missing or malformed. **Secrets exist only in the API host's secret store**, never in the repository, the web bundle, logs, or error reports. `.env.example` lists every name with a placeholder.

### 15.1 API

| Variable                                  |            Secret            |     Required      | Purpose                                                |
| ----------------------------------------- | :--------------------------: | :---------------: | ------------------------------------------------------ |
| `NODE_ENV`, `PORT`                        |              No              |        ✅         | Runtime mode and port                                  |
| `MARKET`                                  |              No              |        ✅         | `IN` for this deployment                               |
| `APP_BASE_URL`                            |              No              |        ✅         | Public site URL (email links, cookie settings)         |
| `TRUST_PROXY`                             |              No              |        ✅         | How many proxy hops to trust for the client IP         |
| `LOG_LEVEL`                               |              No              |         —         | Logging detail                                         |
| `MONGODB_URI`                             |           **Yes**            |        ✅         | Database connection (runtime credential)               |
| `REDIS_URI`                               |           **Yes**            |        ✅         | Redis cache / ephemeral data connection                |
| `MONGODB_MIGRATION_URI`                   |           **Yes**            |    Deploy only    | Migration credential; not present on the running API   |
| `JWT_ACCESS_SECRET`                       |           **Yes**            |        ✅         | Signs access tokens                                    |
| `JWT_ACCESS_TTL_MIN`, `REFRESH_TTL_DAYS`  |              No              |        ✅         | Token lifetimes (15 and 7 by default)                  |
| `COOKIE_DOMAIN`, `COOKIE_SECURE`          |              No              |        ✅         | Cookie behavior                                        |
| `PAYMENT_GATEWAY_KEY_ID`                  |         No (public)          |        ✅         | Gateway key id returned to the browser                 |
| `PAYMENT_GATEWAY_KEY_SECRET`              |           **Yes**            |        ✅         | Creating gateway orders; verifying checkout signatures |
| `PAYMENT_WEBHOOK_SECRET`                  |           **Yes**            |        ✅         | Verifying webhook signatures                           |
| `RESERVATION_MINUTES`                     |              No              |        ✅         | Stock reservation window (default 15)                  |
| `EXTERNAL_TIMEOUT_MS`                     |              No              |         —         | Outbound call timeout (default 10000)                  |
| `CLOUDINARY_CLOUD_NAME`                   |              No              |        ✅         | Image delivery URLs                                    |
| `CLOUDINARY_API_KEY`                      |         No (public)          |        ✅         | Included in signed upload parameters                   |
| `CLOUDINARY_API_SECRET`                   |           **Yes**            |        ✅         | Signing uploads                                        |
| `CLOUDINARY_UPLOAD_FOLDER`                |              No              |        ✅         | Allowed folder for product images                      |
| `EMAIL_API_KEY`                           |           **Yes**            |        ✅         | Sending email                                          |
| `EMAIL_FROM`                              |              No              |        ✅         | Verified sender address                                |
| `SENTRY_DSN`                              | No (treated as semi-private) |         —         | Error reporting                                        |
| `RATE_LIMIT_*`                            |              No              |         —         | Optional overrides for Section 10 values               |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` |           **Yes**            | Seed command only | First admin; remove after use                          |

### 15.2 Web

| Variable                 |        Secret         | Required | Purpose                               |
| ------------------------ | :-------------------: | :------: | ------------------------------------- |
| `API_INTERNAL_URL`       |          No           |    ✅    | Server-to-server API address          |
| `NEXT_PUBLIC_SITE_URL`   |          No           |    ✅    | Public site URL                       |
| `NEXT_PUBLIC_MARKET`     |          No           |    ✅    | Formatting rules (must match the API) |
| `NEXT_PUBLIC_SENTRY_DSN` | No (public by design) |    —     | Browser error reporting               |

Rules: only variables with the `NEXT_PUBLIC_` prefix reach the browser, and none of them may be a secret. The gateway key id reaches the browser through the order response rather than a build variable. Local, staging, and production use different values for every variable; staging and local use the gateway's **test** credentials.

---

## 16. Testing the API Contract

- Every endpoint has at least: a success test, an authorization test (wrong role and another user's resource), and a validation test.
- Error shape and codes are tested against Section 6.3.
- Webhook tests: valid signature, invalid signature, duplicate event id, out-of-order events, amount mismatch, and unknown order.
- Payment tests: verify before webhook, webhook before verify, both, and neither (reconciliation).
- Failure tests: gateway timeout on order creation, email provider failure, database outage response.
- Rate-limit tests for the login, forgot-password, and order groups.
- Contract rule: any change to a request or response shape updates the shared schema and this document in the same pull request.

---

## 17. Impact on Other Documents (edits needed if approved)

| Document                    | Edit                                                                                                                                                                                                                                                                               |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ARCHITECTURE.md Section 9.2 | Replace `POST /admin/products/:id/unpublish` with `PATCH /admin/products/:id`; add `POST /orders/:id/payment/retry`, `POST /admin/returns/:orderId/decision`, `POST /admin/orders/:id/refund-processed`, `GET /admin/categories`; rename `GET/PUT /admin/settings` as listed here. |
| ARCHITECTURE.md Section 5.3 | Add the "cart cleared only on confirmation" rule and the one-pending-order rule (API-3).                                                                                                                                                                                           |
| DATABASE.md                 | No change required.                                                                                                                                                                                                                                                                |
| PRD.md                      | Optionally add the refund marking action and the pending-order rule.                                                                                                                                                                                                               |

---

## 18. Rules for the Coding Agent

1. Implement exactly the endpoints in Section 9; no extra routes, parameters, or response fields.
2. Validate every input with the shared schema; reject unknown fields.
3. Enforce authentication, role, CSRF, and ownership on the server for every request; never rely on the UI.
4. Never trust client-supplied prices, totals, tax, user ids, roles, or statuses.
5. Never return or log secrets, tokens, passwords, raw webhook bodies, or payment details.
6. Verify the webhook signature on the raw body before doing anything else; process every event idempotently and forward-only.
7. Never call an external service inside a database transaction.
8. Every external call has a timeout, a bounded retry, and a defined failure outcome from Section 14.
9. Use the error shape and codes in Section 6 for every failure.
10. If a task needs an endpoint or integration not defined here, stop and ask the owner.
