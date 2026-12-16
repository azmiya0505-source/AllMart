# AllMart — ARCHITECTURE.md

**Version:** 0.1 (Draft for approval)
**Depends on:** PRD.md (what to build), DESIGN.md (how it looks and behaves)
**Design reference:** https://stitch.google.com/projects/11181724663278965644 (could not be read; login-gated, so nothing here depends on it)

> **How to use this document (for the coding agent)**
>
> - This file defines how the product is built. If it conflicts with PRD.md on behavior, PRD.md wins. If a requirement is missing here, follow the PRD and ask.
> - Tags: **[ASSUMPTION]** = provisional. **[DECISION NEEDED]** = blocked until the owner approves (Section 1).
> - Do not add dependencies, services, or infrastructure not listed here without owner approval.
> - **Launch market: India** (decision A-1, resolved). `PRD.md` is the India PRD; the UAE variant is kept as `PRD_UAE.md` for reference only. Market differences stay isolated in the "market module" (Section 4.3) and the `MARKET` setting (Section 12), so another market could be added later.

---

## 1. Decisions Requiring Owner Approval

| #    | Decision                         | Proposed default                                                                                                                                                                 | Impact if changed                                                                                                      |
| ---- | -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A-1  | **Launch market**                | **India (confirmed by owner).** `MARKET=IN`, INR, GST.                                                                                                                           | Closed.                                                                                                                |
| A-2  | **Stack** (PRD D9)               | **TypeScript, Node.js + Express, MongoDB Atlas, Redis, Next.js (React)**                                                                                                  | MongoDB remains the single source of truth; Redis is temporary and rebuildable.                                                  |
| A-3  | **Frontend framework**           | **Next.js** (server-rendered catalog for SEO, NFR-12)                                                                                                                            | A plain React SPA is simpler to host but weak for product-page SEO and link previews.                                  |
| A-4  | **Hosting**                      | Web: **Vercel**. API: **Render** (one container). Database: **MongoDB Atlas**.                                                                                                   | Any host that runs Node and supports HTTPS works; avoid serverless for the API because of scheduled jobs and webhooks. |
| A-5  | **Image service**                | **Cloudinary** (signed direct uploads, CDN, resizing)                                                                                                                            | Alternative is S3-compatible storage + CDN, which needs more work.                                                     |
| A-6  | **Email provider**               | **Resend**                                                                                                                                                                       | Any transactional email API works behind the same internal interface.                                                  |
| A-7  | **Payment gateway** (PRD D6)     | **Razorpay** (India), hidden behind one internal interface.                                                                                                                      | Changing gateway affects only the payments module.                                                                     |
| A-8  | **Error monitoring**             | **Sentry** (free tier) plus structured logs                                                                                                                                      | Without it, NFR-10 (trace failed orders) relies on logs only.                                                          |
| A-9  | **Database tier for production** | **Paid Atlas tier with backups**                                                                                                                                                 | NFR-7 (daily backups) is not available on the free tier. This is a running cost.                                       |
| A-10 | **Payment mismatch flag**        | Add an internal `needsAttention` marker on orders where money was captured but the order was already cancelled or expired, shown to admins in order detail and the orders filter | Small addition beyond the PRD; without it, mismatches can only be found in gateway dashboards.                         |
| A-11 | **Admin 2FA**                    | **Not in MVP.** Strong passwords + rate limiting only.                                                                                                                           | Admin accounts are high-value; recommend adding 2FA soon after launch.                                                                                                                   |
| A-12 | **Primary database + cache**     | **MongoDB Atlas** (single source of truth for all persistent data) + **Redis** (OTP TTLs, rate limits, session/refresh-token denylist, short-lived caches). **PostgreSQL is not used.** | Team is strong in the MERN stack; flexible per-category listing attributes; Atlas Search built in for typo tolerance, filters, autocomplete. No separate search cluster. |

---

## 2. Architecture Summary

### 2.1 Shape: a modular monolith, two deployables

- **Web app** (Next.js): renders pages, talks only to the API. Has **no database access and no payment secrets**.
- **API** (Express): the single place for business rules, database access, payments, email, and scheduled jobs.
- **Database**: one MongoDB cluster.
- **Cache/temporary state**: Redis for OTPs, rate limits, sessions/refresh-token denylist, and short-lived caches.
- **Search**: MongoDB Atlas Search for listings.
- **Third parties**: payment gateway, image service, email provider, error monitoring.

No microservices, message queues, caches, or search servers in MVP.

### 2.2 Diagram (logical)

```
Browser ──HTTPS──> Web (Next.js)  ──server-to-server──┐
   │                                                   v
   └──── same-origin /api/* (rewritten) ───────>  API (Express)  ──> MongoDB Atlas
                                                      │
                          ┌───────────────┬───────────┼────────────┐
                          v               v           v            v
                   Redis / temporary  Payment gateway   Cloudinary   Email API
                   (+ webhooks back
                    into the API)
```

### 2.3 Principles

1. **The server is the authority** for prices, stock, totals, permissions, and order status. Never trust client values.
2. **Simplest thing that is reliable.** Prefer boring, widely used tools.
3. **One module per business area**, each with the same internal layers.
4. **Same-origin API** (the web app proxies `/api/*` to the API) so cookies are first-party and no CORS is needed.
5. **Stateless API** (no in-memory sessions), so it can scale horizontally later.
6. **Market differences live in configuration and one module**, not scattered through the code.

---

## 3. Recommended Tech Stack

| Layer                 | Choice                                                                                                     | Reasoning                                                                                                      |
| --------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Language              | **TypeScript** everywhere (strict mode)                                                                    | One language across web, API, shared validation; catches errors early.                                         |
| Runtime               | Current Node.js LTS                                                                                        | Stable, matches PRD D9 (MERN).                                                                                 |
| API framework         | **Express**                                                                                                | Mature, minimal, widely understood.                                                                            |
| Database              | **MongoDB Atlas** + **Mongoose**                                                                           | Matches PRD D9; Atlas replica sets give multi-document transactions.                                             |
| Cache / ephemeral state | **Redis**                                                                                              | OTP TTLs, rate limits, session and refresh-token denylist, and rebuildable short-lived caches.                    |
| Search                | **MongoDB Atlas Search**                                                                                   | Typo tolerance, filters, autocomplete, and ranked listing results without a separate search cluster.              |
| Validation            | **Zod** (schemas in a shared package)                                                                      | One definition of each rule used by both web forms and API.                                                    |
| Frontend              | **Next.js (App Router) + React**                                                                           | Server rendering for catalog SEO and speed (NFR-1, NFR-12); client components for cart/checkout interactivity. |
| Styling               | **Tailwind CSS** with DESIGN.md tokens in its theme config                                                 | Enforces token-only styling; no custom CSS sprawl.                                                             |
| Accessible primitives | **Radix UI** (dialog, dropdown, select, tabs, accordion)                                                   | Handles focus trapping, keyboard behavior, and ARIA required by DESIGN.md Sections 8 and 14.                   |
| Icons                 | **lucide-react**                                                                                           | Line icon set matching DESIGN.md Section 6.5.                                                                  |
| Forms                 | **react-hook-form** + Zod resolver                                                                         | Shares Zod schemas with the API; supports the DESIGN.md validation behavior.                                   |
| Client data fetching  | **TanStack Query** for interactive data (cart, orders, admin tables); plain server fetch for catalog pages | Caching, loading and error states with little code.                                                            |
| Auth                  | **JWT access token + rotating refresh token** in httpOnly cookies; password hashing with **argon2id**      | Matches PRD D9; secure against XSS token theft.                                                                |
| Security middleware   | **helmet**, **express-rate-limit**, **cookie-parser**                                                      | Standard, small set.                                                                                           |
| Logging               | **pino** (structured JSON)                                                                                 | Fast, simple, supports request IDs.                                                                            |
| Scheduled jobs        | Built-in timers inside the API process (no job library)                                                    | Only two jobs needed (Section 5.5).                                                                            |
| Testing               | **Vitest**, **Supertest**, **mongodb-memory-server** (replica set mode), **Playwright** + **axe**          | Covers unit, API, and end-to-end plus accessibility checks.                                                    |
| Quality               | **ESLint**, **Prettier**, TypeScript `typecheck`                                                           | Consistency.                                                                                                   |
| Repo                  | **npm workspaces monorepo**                                                                                | Shared types and schemas, one repository, one CI.                                                              |

**Dependencies not to add without approval:** Redux or other global state libraries, GraphQL, additional database drivers or ORMs, queue libraries, CSS-in-JS libraries, component kits with their own visual style, animation libraries.

---

## 4. Application Architecture

### 4.1 Frontend (apps/web)

**Rendering strategy**

| Area                                                       | Strategy                                                                                                            |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Home, listing, search, product detail, static/policy pages | Server-rendered with short revalidation (about 60 seconds). Unique title and meta description per page; clean URLs. |
| Cart, checkout, account, orders                            | Dynamic and client-interactive; never cached; marked non-indexable.                                                 |
| Admin                                                      | Client-rendered behind authentication; non-indexable.                                                               |

**Structure rules**

- Pages are thin. They compose **feature components** and **UI components**.
- **UI components** (`components/ui`): the DESIGN.md Section 8 components (Button, Input, ProductCard, Alert, Toast, Modal, etc.). No data fetching inside them.
- **Feature components** (`features/<area>`): cart, checkout, orders, admin product form, etc. These own data hooks and business-facing behavior.
- **API client** (`lib/api`): one typed wrapper around fetch; handles credentials, CSRF header, error normalization, and refresh-on-401 (once).
- **Design tokens** live only in the Tailwind theme; components reference token names.
- **Route protection:** middleware redirects unauthenticated users away from account, checkout, and admin pages (UX only; the API enforces real security).
- **Loading, empty, error states:** every data view uses shared Skeleton, EmptyState, and ErrorState components per DESIGN.md Section 10. Each route segment has an error boundary and a loading placeholder.
- **Guest cart:** stored in local browser storage; merged into the account cart after login (PRD FR-13).
- **Text:** all user-facing strings come from a messages file (supports PRD localization and DESIGN.md Section 13).

### 4.2 Backend (apps/api)

**Layers (same in every module)**

1. **Route**: URL, method, auth requirement, request validation (Zod).
2. **Controller**: translate HTTP to a service call and the result to a response. No business logic.
3. **Service**: business rules, transactions, permission/ownership checks, calls to external services.
4. **Model/repository**: Mongoose schemas and queries. Only services call them.

**Cross-cutting middleware (in order):** request ID → logging → security headers → rate limiting → cookie parsing → CSRF check on state-changing routes → authentication (where required) → authorization → validation → handler → central error handler.

**Modules:** auth, users (profile), addresses, categories, products, cart, checkout/orders, payments, returns, complaints (India grievance process), settings, admin-dashboard, uploads, notifications (email), invoices, market (Section 4.3).

### 4.3 Market module

A small module that encapsulates everything that differs by market: currency and formatting rules, tax calculation model (VAT-inclusive for UAE; GST-inclusive with CGST/SGST/IGST split for India), phone and address schema, legal/footer fields, payment gateway implementation, and policy page requirements. Everything else is shared. Selected by the `MARKET` setting.

### 4.4 Order State Machine (single source of truth)

Defined once in the shared package and enforced only in the order service. No other code writes order status.

| From             | Allowed to                       |
| ---------------- | -------------------------------- |
| Pending Payment  | Confirmed, Cancelled             |
| Confirmed        | Packed, Cancelled                |
| Packed           | Shipped, Cancelled               |
| Shipped          | Delivered                        |
| Delivered        | Return Requested                 |
| Return Requested | Return Approved, Return Rejected |
| Return Approved  | Refunded                         |

Each transition: validates the current status (guarded update, so concurrent requests cannot double-apply), appends to the status history with a timestamp and actor, and triggers the matching email.

---

## 5. Data Flow

### 5.1 Browsing (public)

Browser requests a page → Next.js server fetches from the API (server-to-server) → API queries MongoDB (published products only) → HTML returned and cached briefly. Stock shown is accurate to within the cache window; **add-to-cart and checkout always re-validate against live data**.

### 5.2 Cart

- Logged in: client calls cart endpoints; server stores one cart per user, validates product existence, published state, and quantity limits (stock, cap of 10).
- Not logged in: cart in browser storage; on login, client sends it to the merge endpoint; the server reconciles quantities against stock and returns the final cart plus any adjustments for display.

### 5.3 Checkout and Online Payment

1. Customer opens checkout; client requests a **quote**. Server recomputes prices, tax, shipping, and stock and returns totals plus any changes (PRD FR-15). Payment is blocked until changes are acknowledged.
2. Customer places the order with an **idempotency key**. In **one database transaction** the server: re-validates stock, decrements stock for each item (conditional on enough stock), creates the order as **Pending Payment** with item and address snapshots and a reservation expiry (15 minutes, PRD FR-20), and records a payment record.
3. Server creates the order at the gateway and returns the data the client needs to open the gateway's payment UI.
4. Customer pays at the gateway. The client then calls the **verify** endpoint with the gateway's signed response.
5. Server verifies the signature and amount **server-side**, then moves the order to **Confirmed**, assigns the invoice number if applicable, and sends the confirmation email.
6. **In parallel and independently**, the gateway sends a **webhook** to the API. The webhook handler verifies its signature and applies the same confirmation logic idempotently. Whichever of verify/webhook arrives first wins; the other is a no-op.
7. If payment fails or the customer abandons, the reservation job (5.5) cancels the order and restores stock.

### 5.4 Cash on Delivery

Same as 5.3 steps 1 to 2, but the order is created directly as **Confirmed** (PRD FR-19), stock is decremented in the same transaction, and no gateway is involved.

### 5.5 Scheduled Jobs (inside the API process)

Both jobs are **idempotent and use guarded updates**, so they are safe if two API instances ever run at once.

1. **Reservation expiry** (every minute): find Pending Payment orders past their expiry; before cancelling, check the gateway for a captured payment; if none, cancel and restore stock atomically; if captured, confirm the order instead.
2. **Payment reconciliation** (every 5 minutes): for orders stuck in Pending Payment with a gateway payment reference, query the gateway and resolve (PRD Section 11 "payment succeeded but verification failed"). If money was captured on an already-cancelled order, set `needsAttention` (A-10) and log at error level.
3. **Email retry** (every 5 minutes): resend emails recorded as failed (max 5 attempts).

### 5.6 Fulfillment

Admin changes status via the transition endpoint (courier name and tracking number required for Shipped). The server validates the transition, records history, and emails the customer.

### 5.7 Cancel and Return

- **Cancel** (customer, allowed statuses only): guarded transition to Cancelled plus stock restoration in one transaction. If already paid online, the order is flagged for manual refund via the gateway dashboard (PRD D10).
- **Return:** customer submits reason within the allowed window; admin approves or rejects; refund is marked manually after processing in the gateway dashboard.

### 5.8 Image Upload (admin)

Admin requests a **signed upload** from the API → browser uploads directly to Cloudinary (the API never handles file bytes) → browser sends the resulting image identifiers with the product form → API validates they belong to the configured account/folder.

---

## 6. Folder Structure

```
allmart/
├─ package.json                 workspace root
├─ tsconfig.base.json
├─ .github/workflows/           CI and deploy pipelines
├─ docs/                        PRD.md, DESIGN.md, ARCHITECTURE.md, runbook.md
├─ packages/
│  └─ shared/
│     └─ src/
│        ├─ schemas/            Zod schemas for every request/response shape
│        ├─ enums/              roles, order statuses, payment statuses
│        ├─ order-state/        the state machine table (Section 4.4)
│        └─ money/              integer-money helpers and formatting rules
├─ apps/
│  ├─ api/
│  │  ├─ src/
│  │  │  ├─ main/               server start, graceful shutdown
│  │  │  ├─ app/                Express setup, middleware wiring
│  │  │  ├─ config/             env loading and validation (fails fast)
│  │  │  ├─ middleware/         auth, roles, csrf, rate-limit, validate, error handler
│  │  │  ├─ modules/
│  │  │  │  ├─ products/
│  │  │  │  ├─ cart/
│  │  │  │  ├─ orders/          includes checkout quote, state transitions
│  │  │  │  ├─ payments/        gateway interface + one implementation per market
│  │  │  │  ├─ returns/
│  │  │  │  ├─ complaints/
│  │  │  │  ├─ settings/
│  │  │  │  ├─ admin/           dashboard queries
│  │  │  │  ├─ uploads/         signed upload endpoint
│  │  │  │  ├─ invoices/        invoice data and numbering
│  │  │  │  └─ market/          tax, currency, address schema per market
│  │  │  ├─ integrations/       email, image service, error monitoring wrappers
│  │  │  ├─ jobs/               scheduler + the three jobs
│  │  │  ├─ emails/             email templates (plain, text + simple HTML)
│  │  │  ├─ db/                 connection, transactions helper, indexes, migrations, seed
│  │  │  └─ lib/                errors, logger, ids, time helpers
│  │  └─ tests/                 unit/, integration/
│  └─ web/
│     ├─ src/
│     │  ├─ app/                routes (App Router)
│     │  │  ├─ (shop)/          home, categories, search, product, cart
│     │  │  ├─ (auth)/          login, register, reset
│     │  │  ├─ checkout/        minimal layout
│     │  │  ├─ account/         profile, addresses, orders
│     │  │  ├─ (static)/        policy and contact pages
│     │  │  └─ admin/           admin layout and pages
│     │  ├─ components/
│     │  │  └─ ui/              DESIGN.md Section 8 components
│     │  ├─ features/           cart, checkout, orders, account, admin-*
│     │  ├─ lib/                api client, auth helpers, formatters
│     │  ├─ messages/           user-facing text
│     │  └─ styles/             Tailwind theme with design tokens
│     └─ tests/                 component tests and e2e/ (Playwright)
└─ README.md                    setup, scripts, environment, deploy
```

**Naming:** files in kebab-case; one module = one folder; modules may call each other's **services**, never each other's models directly.

---

## 7. Database Design and Interaction

### 7.1 Principles

- Money is stored as **integers in the smallest unit** (paise or fils) with the currency defined by configuration.
- Orders store **snapshots** of items (title, price, tax rate, image) and the delivery address, so later edits never change history (PRD Section 9).
- Product removal is **soft** (unpublish/archive); products referenced by orders are never hard-deleted.
- Every document has created and updated timestamps.
- **Only the API connects to the database.** The database accepts connections only from the API's network.

### 7.2 Collections and Key Indexes

| Collection      | Purpose                                                        | Key indexes                                                                                                                  |
| --------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| users           | Accounts, role, password hash                                  | unique email                                                                                                                 |
| refresh_tokens  | Hashed refresh tokens, expiry, rotation family                 | unique token hash; automatic expiry                                                                                          |
| password_resets | Hashed one-time tokens, 30-minute expiry                       | unique token hash; automatic expiry                                                                                          |
| addresses       | Saved addresses (max 5 per user)                               | user                                                                                                                         |
| categories      | Single-level categories                                        | unique slug                                                                                                                  |
| products        | Catalog                                                        | unique slug; text index on title and description (PRD FR-8); category + published + price; published + created date          |
| carts           | One per user                                                   | unique user                                                                                                                  |
| orders          | Orders with snapshots, status history, payment fields          | unique order number; user + created date; status + created date; unique (user, idempotency key); status + reservation expiry |
| payment_records | Gateway references and status (no card data)                   | unique gateway order id; order                                                                                               |
| returns         | Return requests, one per order                                 | unique order                                                                                                                 |
| complaints      | Contact/grievance records (India grievance process)            | status + created date                                                                                                        |
| settings        | Single settings document (shipping, thresholds, legal details) | none                                                                                                                         |
| counters        | Atomic sequences (invoice numbers, per-year)                   | unique name                                                                                                                  |
| email_log       | Email attempts and status                                      | status + created date                                                                                                        |
| webhook_events  | Processed gateway event ids for idempotency                    | unique event id; automatic expiry after 30 days                                                                              |

### 7.3 Transactions and Consistency (NFR-6)

- Wrap in a **database transaction**: order creation (stock decrement + order + payment record), cancellation (status + stock restore), return approval where stock changes (none in MVP), and invoice number assignment with order confirmation.
- Stock decrement is **conditional** ("only if stock is at least the quantity"). If any item fails, the whole transaction aborts and the user gets a stock-conflict response.
- Status changes use **guarded updates** (matching the expected current status), never "read then write".
- Order numbers are random, human-readable codes from an unambiguous alphabet with a unique index and a retry on collision (not guessable, not sequential).
- **Invoice numbers** (if tax invoices are enabled) are gap-free sequences from the counters collection, assigned at confirmation inside the same transaction.

### 7.4 Querying Rules

- Listing endpoints always paginate (default 20, maximum 50).
- Customer queries always include the user id in the filter (ownership is enforced in the query, not afterward).
- Select only the needed fields for list views.
- Search uses the text index (keyword match only; typo tolerance is out of MVP per PRD).

### 7.5 Migrations and Seeding

- Versioned migration scripts (indexes, one-off data changes) run automatically at deploy start and are safe to re-run.
- A seed script creates the first admin from environment variables and default settings (PRD A6). It never runs automatically in production without the explicit command.
- Schema changes must be **backwards compatible** with the previous release for one deploy (add first, remove later).

### 7.6 Backups

Daily backups with point-in-time recovery where the plan allows (A-9); restore procedure tested once before launch and documented in the runbook.

---

## 8. Authentication and Authorization

### 8.1 Authentication

- **Credentials:** email + password. Passwords hashed with argon2id. Minimum length 8 with the rules shown in the UI; check against common-password list **[ASSUMPTION: optional]**.
- **Tokens (all in httpOnly, Secure, SameSite=Lax cookies):**
  - **Access token** (JWT, 15-minute lifetime) carrying user id and role.
  - **Refresh token** (random value, stored **hashed** in the database, 7-day sliding lifetime, cookie scoped to the auth path). **Rotated on every refresh**; reuse of an old token revokes that whole token family.
  - **CSRF token** (readable cookie) sent back in a custom header on all state-changing requests; the server compares them.
- **Session expiry:** after 7 days of inactivity (PRD FR-2). Logout revokes the refresh token server-side.
- **Password reset:** random one-time token, stored hashed, 30-minute expiry, single use, emailed link. The "forgot password" response is identical whether or not the email exists (no account enumeration). A successful reset revokes all refresh tokens for that user.
- **Rate limiting:** strict limits on login, register, forgot-password, and reset, keyed by IP and by email.
- **Admin accounts** are created only by the seed script or by an existing admin (PRD A6). There is no public path to become an admin.

### 8.2 Authorization

- Roles: `customer` and `admin` (PRD Section 8). Default role on registration is customer and cannot be set by the client.
- **Route level:** `requireAuth` for logged-in routes; `requireRole(admin)` on everything under the admin prefix.
- **Resource level:** customer services always scope queries by the authenticated user id; a request for someone else's order, address, or cart returns "not found" (not "forbidden") to avoid leaking existence.
- Admin UI hiding is cosmetic; **every admin endpoint is enforced server-side** (NFR-5).
- Role is read from the verified token and re-checked against the database for sensitive admin actions (status change, settings).

---

## 9. API Architecture

### 9.1 Conventions

- **REST over JSON**, versioned prefix `/api/v1`. Web app reaches it same-origin through a proxy rewrite.
- Resource-style nouns, plural names; actions that are not CRUD use a clear sub-path (e.g. cancel, verify).
- **Validation:** every request body, query, and parameter validated by a shared Zod schema; unknown fields rejected; types strict (objects are rejected where strings are expected, which also blocks NoSQL operator injection).
- **Pagination:** page and page size parameters; response has items, page, page size, and total.
- **Idempotency:** order creation requires an idempotency key header; repeating it returns the original result.
- **Money in responses:** integer minor units plus currency code; the client formats (DESIGN.md Section 13).
- **Status codes:** 200/201 success, 204 no content, 400 validation, 401 unauthenticated, 403 forbidden (role), 404 not found (including not-yours), 409 conflict (stock/price change, invalid transition, duplicate email), 422 business rule failure, 429 rate limited, 500 unexpected.
- **Response envelope:** success returns the resource or list directly; errors follow Section 13.1.
- **Caching:** public catalog GETs may be cached briefly; everything authenticated is never cached.

### 9.2 Endpoint Catalogue (prefix `/api/v1`)

| Area             | Method and path                                                                                                                                                      | Access                              |
| ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Health           | GET `/health`                                                                                                                                                        | Public                              |
| Auth             | POST `/auth/register`, `/auth/login`, `/auth/logout`, `/auth/refresh`, `/auth/forgot-password`, `/auth/reset-password`                                               | Public (logout/refresh need cookie) |
| Account          | GET and PATCH `/me`; POST `/me/password`                                                                                                                             | Customer                            |
| Addresses        | GET and POST `/me/addresses`; PATCH and DELETE `/me/addresses/:id`                                                                                                   | Customer                            |
| Catalog          | GET `/categories`; GET `/products` (search, category, price range, sort, page); GET `/products/:slug`                                                                | Public                              |
| Public settings  | GET `/settings/public` (shipping rules, store legal details)                                                                                                         | Public                              |
| Contact          | POST `/contact` (complaint or enquiry; rate limited)                                                                                                                 | Public                              |
| Cart             | GET `/cart`; PUT `/cart/items/:productId` (set quantity); DELETE `/cart/items/:productId`; POST `/cart/merge`                                                        | Customer                            |
| Checkout         | POST `/checkout/quote`                                                                                                                                               | Customer                            |
| Orders           | POST `/orders`; GET `/orders`; GET `/orders/:id`; POST `/orders/:id/payment/verify`; POST `/orders/:id/cancel`; POST `/orders/:id/return`; GET `/orders/:id/invoice` | Customer (own)                      |
| Webhooks         | POST `/webhooks/payments` (signature-verified, raw body)                                                                                                             | Public, gateway only                |
| Admin dashboard  | GET `/admin/dashboard`                                                                                                                                               | Admin                               |
| Admin products   | GET, POST `/admin/products`; GET, PATCH `/admin/products/:id`; POST `/admin/products/:id/unpublish`                                                                  | Admin                               |
| Admin uploads    | POST `/admin/uploads/sign`                                                                                                                                           | Admin                               |
| Admin categories | GET, POST `/admin/categories`; PATCH, DELETE `/admin/categories/:id` (blocked if products exist)                                                                     | Admin                               |
| Admin orders     | GET `/admin/orders`; GET `/admin/orders/:id`; POST `/admin/orders/:id/transition` (target status; tracking details when shipping)                                    | Admin                               |
| Admin returns    | GET `/admin/returns`; POST `/admin/returns/:id/decision`                                                                                                             | Admin                               |
| Admin complaints | GET `/admin/complaints`; PATCH `/admin/complaints/:id`                                                                                                               | Admin                               |
| Admin settings   | GET and PUT `/admin/settings`                                                                                                                                        | Admin                               |

### 9.3 Payment Provider Interface

One internal interface with three responsibilities: **create a gateway order**, **verify a client payment response**, and **verify and parse a webhook** (plus **look up payment status** for reconciliation). One implementation per supported gateway; only the one for the configured market is loaded. The rest of the codebase never imports a gateway SDK.

---

## 10. External Services

| Service                                     | Used for                                 | Boundary and rules                                                                                                                                                                                |
| ------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Payment gateway** (Razorpay or Stripe)    | Online payments, webhooks, status lookup | Secret keys only in the API environment. Test mode in local and staging; live keys only in production. Card data never touches AllMart. Webhook verified with its secret on the raw request body. |
| **Cloudinary**                              | Image storage, CDN, resizing             | API signs upload requests (admin only); allowed types JPEG, PNG, WebP; maximum 5 MB; fixed folder. Product pages use resized, lazy-loaded delivery URLs.                                          |
| **Resend** (email)                          | Transactional emails (PRD FR-37)         | API key only in the API. Emails are sent after the database commit; failures are logged and retried by the job. Content avoids sensitive data beyond order essentials.                            |
| **Sentry**                                  | Error tracking (web and API)             | Scrub cookies, authorization headers, and personal data before sending.                                                                                                                           |
| **Hosting** (Vercel, Render, MongoDB Atlas) | Run the system                           | HTTPS enforced; database reachable only from the API host's allowed addresses.                                                                                                                    |

**Rule:** each integration is wrapped in a small module in `integrations/` (or `payments/`) with a narrow interface, so it can be mocked in tests and replaced later.

---

## 11. AI Architecture

**Not needed for MVP.** The PRD contains no AI features, so the MVP has no AI services, keys, prompts, or data flows. Do not add any.

**If a feature is later approved** (for example, admin-assisted product descriptions or search assistance):

- Runs **only in the API**, never in the browser; the provider key lives only in API environment variables.
- Behind its own module with a narrow interface; **no customer personal data or order data** sent to a model.
- Output is a **suggestion** that a human reviews before it is saved or shown.
- Rate-limited, logged (without personal data), with a cost cap and a kill switch setting.
- Gets its own PRD section and security review before building.

---

## 12. Environment Configuration

### 12.1 Environments

| Environment | Purpose                                | Data and keys                                                                     |
| ----------- | -------------------------------------- | --------------------------------------------------------------------------------- |
| Local       | Development                            | Local or Atlas dev database; gateway test mode; email to a test inbox or log only |
| Staging     | Pre-release verification, owner review | Separate database; gateway test mode; real email to allowed test addresses only   |
| Production  | Live                                   | Separate database; gateway live keys; real email                                  |

Environments never share databases, secrets, or API keys.

### 12.2 Configuration Rules

- All configuration is read from environment variables, **validated once at startup**; the process refuses to start with a clear message if anything required is missing or malformed.
- No secrets in the repository. A **`.env.example`** lists every variable name with a description and a safe placeholder; real values live in the host's secret store.
- Frontend variables exposed to the browser are limited to non-secret values (public site URL, public gateway key id if required, Sentry public DSN).

### 12.3 Variable Reference (names only)

**API**

| Variable                                                                                           | Purpose                                                     |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `NODE_ENV`, `PORT`                                                                                 | Runtime mode and port                                       |
| `MARKET`                                                                                           | `IN` or `AE`; selects currency, tax model, gateway, schemas |
| `APP_BASE_URL`                                                                                     | Public site URL (used in emails and cookies)                |
| `MONGODB_URI`                                                                                      | Database connection                                         |
| `REDIS_URI`                                                                                        | Cache / ephemeral data store connection                     |
| `JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL_MIN`, `REFRESH_TTL_DAYS`                                      | Token settings                                              |
| `COOKIE_DOMAIN`, `COOKIE_SECURE`                                                                   | Cookie behavior                                             |
| `PAYMENT_GATEWAY_KEY_ID`, `PAYMENT_GATEWAY_KEY_SECRET`, `PAYMENT_WEBHOOK_SECRET`                   | Gateway credentials                                         |
| `RESERVATION_MINUTES`                                                                              | Stock reservation window (default 15)                       |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER` | Image service                                               |
| `EMAIL_API_KEY`, `EMAIL_FROM`                                                                      | Email provider                                              |
| `SENTRY_DSN`                                                                                       | Error monitoring                                            |
| `RATE_LIMIT_*`                                                                                     | Optional overrides for limits                               |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`                                                          | Used only by the seed command                               |

**Web**

| Variable                     | Purpose                                  |
| ---------------------------- | ---------------------------------------- |
| `API_INTERNAL_URL`           | Where the Next.js server reaches the API |
| `NEXT_PUBLIC_SITE_URL`       | Public site URL                          |
| `NEXT_PUBLIC_MARKET`         | Matches the API market for formatting    |
| `NEXT_PUBLIC_PAYMENT_KEY_ID` | Public gateway key (non-secret)          |
| `NEXT_PUBLIC_SENTRY_DSN`     | Public error DSN                         |

---

## 13. Error Handling

### 13.1 API Error Format

Every error response has the same shape: a stable machine-readable **code**, a plain-language **message** safe to show users, optional **field details** for validation errors, and a **request ID**. Stack traces and internal messages are never returned.

Stable codes include: validation failed, unauthenticated, forbidden, not found, conflict, stock changed, price changed, invalid status transition, payment failed, payment pending verification, rate limited, and internal error.

### 13.2 Server Rules

- Errors are **thrown as typed application errors** from services and **converted in one central handler**. Unknown errors become a generic 500 with the request ID; details go only to logs and Sentry.
- Business conflicts (stock, price, state transition) return 409 with data the UI needs (which items changed), mapped to DESIGN.md Section 10.3 states.
- Multi-step operations use transactions so failures leave no half-written state. External calls (gateway, email) happen **outside** database transactions; their failures are recorded and retried or reconciled.
- Webhooks always return success quickly once the event is safely recorded or recognized as a duplicate; processing failures are logged and retried by reconciliation.
- Graceful shutdown: stop accepting requests, finish in-flight work, stop jobs, close the database connection.

### 13.3 Frontend Rules

- The API client converts every failure into a normalized error object; UI maps codes to the DESIGN.md components (inline field error, alert, toast, or page error).
- 401 triggers one silent refresh attempt, then redirects to login while preserving the cart and return path.
- Safe GET requests retry once on network failure. **Order creation and payment actions are never auto-retried** (idempotency key protects deliberate retries).
- Route-level error boundaries show the page-level error state with a Retry action.

### 13.4 Logging and Traceability (NFR-10)

- Structured JSON logs with a **request ID** on every line and response header.
- Order and payment events log: order id, order number, status transition, gateway reference, outcome. This allows tracing any failed order or payment end to end.
- **Never log:** passwords, tokens, full card or payment details, full addresses, reset links.
- Alerts (Sentry/host): error-level payment mismatches, webhook signature failures spikes, repeated job failures, API health check failure.

---

## 14. Security Boundaries

### 14.1 Trust Zones

| Zone                 | Trust            | Holds                                                          |
| -------------------- | ---------------- | -------------------------------------------------------------- |
| Browser              | **Untrusted**    | Cookies (httpOnly), UI only                                    |
| Web server (Next.js) | Semi-trusted     | No database access, no payment secrets, no admin logic         |
| API                  | **Trusted core** | All business rules, all secrets, only DB connection            |
| Database             | Protected        | Reachable only from the API                                    |
| Third parties        | Untrusted inputs | Webhook payloads and gateway responses are verified before use |

### 14.2 Controls

- **Transport:** HTTPS only, HSTS, secure cookies.
- **Headers:** security headers via helmet and a strict Content Security Policy allowing only the app, the image CDN, and the payment gateway's required script and frame sources.
- **CSRF:** SameSite cookies plus the CSRF header check on all state-changing requests.
- **XSS:** React's default escaping; product descriptions are **plain text with line breaks** in MVP (no HTML or markdown rendering), so there is no user-supplied HTML to sanitize.
- **Injection:** schema validation with strict types, rejection of operator-shaped objects, no dynamic query construction from raw input.
- **Rate limiting:** global baseline per IP, tighter on auth, password reset, contact form, and order creation.
- **Authorization:** Section 8; ownership enforced in queries.
- **Server-side pricing:** totals, tax, shipping, and discounts computed only on the server from stored data.
- **Payments:** amount and currency compared against the stored order on verification and webhook; mismatch rejects and flags.
- **Uploads:** signed, type- and size-restricted, admin only; no files stored on the API host.
- **Secrets:** host secret store only; rotated if exposed; separate per environment.
- **Dependencies:** lockfile committed; automated vulnerability scanning in CI; minimal dependency list (Section 3).
- **Privacy:** collect only PRD Section 9 data; data export/deletion handled manually in MVP, with a documented procedure; production data is never copied to non-production.
- **Admin:** separate route prefix and role check; sensitive actions are logged with admin id.

---

## 15. Testing Approach

### 15.1 Layers

| Layer                 | Tools                                                                          | Covers                                                                                                         |
| --------------------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| **Unit**              | Vitest                                                                         | Money and tax calculations, order state machine, shipping rules, validators, token logic                       |
| **Integration (API)** | Vitest + Supertest + in-memory MongoDB with replica set                        | Each module's endpoints against a real database including transactions, auth and ownership rules, error format |
| **Contract/payment**  | Gateway test mode plus simulated webhook payloads                              | Verify, webhook, duplicate events, failed/cancelled payment, expiry job, reconciliation                        |
| **End-to-end**        | Playwright                                                                     | Journeys J1 to J5 from PRD Section 4 on a seeded database                                                      |
| **Accessibility**     | axe checks inside Playwright runs, plus manual keyboard and screen-reader pass | DESIGN.md Section 14                                                                                           |
| **Component**         | Vitest + Testing Library                                                       | UI components' states (loading, empty, error, disabled)                                                        |

### 15.2 Mandatory Tests (launch gates, from PRD Section 12.3)

- Two simultaneous buyers of the last unit result in exactly one order.
- Test payments succeed, fail, and cancel with correct order status and stock afterwards.
- Verify and webhook arriving in either order, or twice, produce one confirmed order and one invoice number.
- Expired reservation restores stock; late captured payment sets the attention flag.
- A customer cannot read or change another customer's data; a customer cannot call any admin endpoint.
- Disallowed order status transitions are rejected.
- Tampered prices, quantities, and totals sent by the client are ignored.

### 15.3 Continuous Integration

On every pull request: lint, typecheck, unit and integration tests, build both apps, Playwright smoke suite, dependency audit. Merging to main requires green checks. Full end-to-end suite runs on staging before each production release.

---

## 16. Deployment and Operations

### 16.1 Pipeline

1. Pull request → CI checks (Section 15.3) → preview build of the web app.
2. Merge to main → **automatic deploy to staging** (API container and web app); migrations run at API start.
3. Owner or QA verifies on staging (gateway in test mode).
4. **Manual approval** promotes the same build to production. Production deploys happen outside peak hours.

### 16.2 Runtime

- **Web:** Vercel project (production and preview).
- **API:** one container instance on Render, with a health check endpoint, automatic restart, and the scheduler inside it. **Run a single instance in MVP** (simplest for jobs; jobs are still safe if more run).
- **Database:** MongoDB Atlas production cluster in the region nearest customers (Mumbai proposed) **[verify availability]**, with backups (A-9) and network access restricted to the API.
- **Cache:** Redis (managed, e.g. Redis Cloud or Atlas-connected Redis) for OTP TTLs, rate limits, session/refresh-token denylist, and short-lived caches. Connection string via `REDIS_URI` env var; network access restricted to the API.
- **Domains:** single public domain; `/api/*` proxied to the API so cookies are same-origin.

### 16.3 Operations

- **Monitoring:** uptime check on the health endpoint, Sentry alerts, host metrics (CPU, memory, restarts).
- **Rollback:** redeploy the previous build; because schema changes are backwards compatible, no database rollback is normally needed.
- **Runbook** (`docs/runbook.md`): how to deploy, roll back, restore a backup, rotate secrets, investigate a failed payment, issue a manual refund, and create an admin.
- **Go-live checklist:** live gateway keys tested with a real low-value transaction and refund, webhook endpoint configured and verified, backup restore tested, email domain authenticated, legal/policy pages populated, admin account created, error alerts reaching the owner.

---

## 17. MVP vs Future Scalability

| Concern                    | MVP (build now)                         | Future (only when a measured need appears)                                                                             |
| -------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Deployables                | Web + one API instance                  | Multiple API instances behind the host's load balancer (the API is already stateless); move jobs to a dedicated worker |
| Jobs and email             | In-process timers, retry table          | A queue library or managed queue when volume grows                                                                     |
| Search                     | Database text index                     | Atlas Search or Meilisearch for typo tolerance, relevance, facets                                                      |
| Caching                    | Redis for OTP TTLs, rate limits, session/refresh-token denylist, short-lived caches (single instance in MVP) | Redis cluster for hot reads and distributed rate limiting across multiple API instances                                 |
| Database                   | Single cluster                          | Read replicas, archiving of old orders                                                                                 |
| Mobile app (PRD D3)        | Not built                               | Reuse the same API; add token-based auth for native clients alongside cookies                                          |
| Couriers                   | Manual tracking entry                   | Courier API integration and automated status updates                                                                   |
| Payments                   | One gateway per market, manual refunds  | Automated refunds, additional gateways, BNPL/EMI                                                                       |
| Multi-vendor               | Not supported                           | Would require new data model (sellers, payouts), a separate PRD                                                        |
| Multiple markets/languages | One market per deployment               | Multi-market runtime configuration, translation management                                                             |
| Admin security             | Passwords + rate limits                 | 2FA, audit log UI, granular staff roles                                                                                |
| Observability              | Logs + Sentry + uptime check            | Metrics dashboards, distributed tracing                                                                                |
| AI                         | None                                    | Section 11 rules                                                                                                       |

**Scale assumption (PRD A1):** under 1,000 products and under 500 daily active users. This architecture comfortably handles that on a single API instance; revisit only when response times (NFR-1) or job latency degrade.

---

## 18. Build Order and Traceability

Follow PRD Section 13 order. Each stage is "done" only when its tests pass and DESIGN.md states are implemented.

| Stage                            | Modules and pages                                                                                     | PRD references                             |
| -------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| 0. Foundation                    | Monorepo, config validation, shared package, CI, logging, error handler, design tokens, UI primitives | NFR-3, NFR-11                              |
| 1. Auth and roles                | auth, users, addresses, seed admin                                                                    | FR-1 to FR-5, NFR-5                        |
| 2. Catalog and admin products    | categories, products, uploads, listing/detail pages, admin product screens                            | FR-6 to FR-11, FR-30, FR-31                |
| 3. Cart                          | cart module, guest merge, cart page                                                                   | FR-12 to FR-16                             |
| 4. Checkout and payment          | quote, orders, payments, webhooks, jobs, confirmation                                                 | FR-17 to FR-22                             |
| 5. Orders and fulfillment        | order lists/details, state machine, admin order screens                                               | FR-23 to FR-25, FR-27, FR-28, FR-32, FR-33 |
| 6. Emails                        | notifications module and templates, retry job                                                         | FR-37                                      |
| 7. Returns, complaints, invoices | returns, complaints, invoice page, market-specific pages and footer                                   | FR-26, FR-34, FR-38 onward                 |
| 8. Dashboard and settings        | admin dashboard and settings                                                                          | FR-35, FR-36                               |
| 9. Hardening                     | accessibility pass, performance, security review, runbook, go-live checklist                          | NFR-1, NFR-7 to NFR-10                     |

---

## 19. Rules for the Coding Agent

1. Do not put business logic in controllers, routes, or React components.
2. Do not trust any price, total, role, or user id sent by the client.
3. Do not write order status anywhere except the order service's transition function.
4. Do not call a gateway SDK, email SDK, or image SDK outside its wrapper module.
5. Do not store secrets, tokens, or card data in code, logs, or the browser.
6. Do not hard-code user-facing text, colors, or spacing values; use messages and tokens.
7. Every endpoint has a validation schema, an authorization decision, and at least one test.
8. Every screen implements its loading, empty, and error states from DESIGN.md.
9. If a task requires something not in this document or the PRD, stop and ask the owner.
