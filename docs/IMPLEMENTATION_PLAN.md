# AllMart — IMPLEMENTATION_PLAN.md

**Version:** 0.1 (Draft for approval)
**Based on:** PRD.md (India), DESIGN.md, ARCHITECTURE.md, DATABASE.md, API.md, AGENTS.md
**Scope:** MVP only. No code in this document. No features or technologies beyond the project documents.

> **How to use this plan**
>
> - Work phases in order. Within a phase, work tasks in order unless marked independent.
> - One task = one branch/PR (AGENTS.md Section 14). Each task is small enough to implement and verify on its own.
> - A task is done only when its tests pass and the AGENTS.md Section 17 checklist is satisfied.
> - Size: **S** (under half a day), **M** (about a day), **L** (1 to 2 days). Anything larger is split.
> - Requirement IDs (FR, NFR, US) refer to PRD.md.

---

## 1. Plan-Level Decisions and Prerequisites

### 1.1 Sequencing Choices Needing Owner Approval

| #    | Choice                                                                                                                          | Why                                                                                                                                                                                               | Difference from documents                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PL-1 | **Migrations are ordered per domain** (001 auth, 002 email log, 003 addresses, and so on) instead of one initial migration      | Each phase stays independently testable                                                                                                                                                           | DATABASE.md 11.1 says one initial migration creates all collections. Final schema is identical.                                                                             |
| PL-2 | **Email sending wrapper is built in Phase 3** (welcome and password-reset only); order emails and the retry job come in Phase 8 | Password reset needs email before orders exist                                                                                                                                                    | ARCHITECTURE.md Section 18 lists emails as a later stage.                                                                                                                   |
| PL-3 | **Settings collection and public settings endpoint are built in Phase 4**                                                       | Footer legal details (FR-40) and shipping rules are needed by the catalog and checkout phases                                                                                                     | Admin settings screen stays in Phase 10.                                                                                                                                    |
| PL-4 | **A staging "walking skeleton" is deployed at the end of Phase 2**                                                              | Catches hosting, proxy, cookie, and environment problems early                                                                                                                                    | Not listed in the documents; no new technology.                                                                                                                             |
| PL-5 | **Password-reset and welcome emails are not auto-retried, even in Phase 8**                                                     | `email_log` never stores bodies or links, and reset tokens are stored hashed, so a reset email cannot be rebuilt later (and its link expires in 30 minutes). The user simply requests a new link. | DATABASE.md 4.13 and API.md 12.4 say failed sends are retried; the retry would apply only to email types that can be rebuilt from stored data (order and complaint emails). |

### 1.2 Pending Document Decisions That Gate Work

| Decision                                                   | Blocks                         | Fallback until decided                                          |
| ---------------------------------------------------------- | ------------------------------ | --------------------------------------------------------------- |
| API-1 / DATABASE D-3: "mark refund processed" admin action | Task 9.5                       | Skip; build the rest of Phase 9                                 |
| API-3: one pending online order per customer               | Part of Task 6.9               | Build without the rule; add when approved                       |
| ARCHITECTURE A-10: `needsAttention` flag                   | Task 6.12                      | Required for the launch-gate test; get approval before Phase 6  |
| DATABASE D-4 / D-5: GST on shipping, allowed GST rates     | Final values in Tasks 4.6, 6.1 | Keep both **configurable**; owner and CA confirm before go-live |
| DATABASE D-6: dashboard definitions                        | Task 10.1                      | Use proposed definitions                                        |
| DATABASE D-8: retention periods                            | Runbook text in Task 11.5      | Use proposed values                                             |
| ARCHITECTURE A-9: paid database tier with backups          | Task 11.5 (restore drill)      | Staging may use a smaller tier                                  |
| API-5: rate-limit numbers                                  | Task 3.4 and later             | Use proposed values; adjust in configuration                    |

### 1.3 Owner-Provided Prerequisites (start early; some have lead time)

| Item                                                                     | Needed by            | Note                                                                            |
| ------------------------------------------------------------------------ | -------------------- | ------------------------------------------------------------------------------- |
| Source repository with branch protection, CI enabled, secret scanning on | Phase 0              |                                                                                 |
| MongoDB Atlas project (staging; production later)                        | Phase 1              | Replica set is required for transactions                                        |
| Vercel and Render accounts, domain name                                  | Phase 2              |                                                                                 |
| Sentry project                                                           | Phase 1              | Free tier is enough                                                             |
| Resend account and **sending domain verified (DNS records)**             | Phase 3              | Domain verification can take time                                               |
| Cloudinary account and upload folder                                     | Phase 4              |                                                                                 |
| **Razorpay account in test mode**                                        | Phase 6              | **Live activation (business verification) can take days or weeks: start early** |
| Legal text for Terms, Privacy, Returns and Refund, Delivery Information  | Phase 9              | Placeholder text until supplied                                                 |
| Store legal details, GSTIN (if registered), grievance officer            | Phase 10 and go-live |                                                                                 |

---

## 2. Phase Overview

| Phase | Name                                  | Outcome                                                            |
| ----- | ------------------------------------- | ------------------------------------------------------------------ |
| 0     | Project foundation                    | Monorepo, tooling, CI, configuration validation                    |
| 1     | API core and database foundation      | Server skeleton, errors, validation, logging, migrations, health   |
| 2     | Web foundation and design system      | Tokens, UI components, layout shells, API client, staging skeleton |
| 3     | Authentication, accounts, addresses   | Register, login, sessions, account pages, admin seed               |
| 4     | Catalog and admin catalog management  | Browse and search; admin manages products and categories           |
| 5     | Cart                                  | Guest and account carts                                            |
| 6     | Checkout, orders, and payments        | Quote, COD, Razorpay, webhooks, reservation jobs                   |
| 7     | Order management and fulfillment      | Customer orders, cancel, admin fulfillment, invoices               |
| 8     | Email notifications                   | Order emails and retry job                                         |
| 9     | Returns, grievances, and policy pages | Returns, contact and grievance process, static pages               |
| 10    | Admin dashboard and settings          | Dashboard, store settings                                          |
| 11    | Hardening and launch readiness        | Security, accessibility, performance, operations, go-live          |

---

## Phase 0 — Project Foundation

**Goal:** A working monorepo with quality gates and no product features.

**Tasks**

| ID  | Task                                                                                                                                                                                    | Size | Req.   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------ |
| 0.1 | Create the npm workspace monorepo (`apps/api`, `apps/web`, `packages/shared`), strict base TypeScript config, `docs/` with the five documents, `AGENTS.md` at the root, README skeleton |  S   | NFR-11 |
| 0.2 | Add ESLint, Prettier, typecheck, and root scripts (`dev`, `build`, `lint`, `typecheck`, `test`, `test:e2e`, `migrate`, `seed`)                                                          |  S   | NFR-11 |
| 0.3 | Add test tooling: Vitest in each workspace, Supertest and an in-memory MongoDB (replica-set mode) test helper in the API, Playwright and axe skeleton in the web app                    |  M   | NFR-11 |
| 0.4 | Create CI pipeline: lint, typecheck, unit and integration tests, build both apps, dependency audit                                                                                      |  M   | NFR-11 |
| 0.5 | Environment configuration: `.env.example` listing every variable in API.md Section 15, startup validation in API and web that fails fast with a secret-free message                     |  M   | NFR-11 |
| 0.6 | Repository hygiene: `.gitignore`, enable platform secret scanning, PR template based on AGENTS.md Section 14                                                                            |  S   | NFR-3  |

**Files/modules:** root `package.json`, `tsconfig.base.json`, `.github/workflows/`, `apps/*/package.json`, `apps/api/src/config`, `apps/web` config, `.env.example`, `README.md`.
**Dependencies:** repository exists (owner prerequisite).
**Database/API changes:** none.
**Tests:** configuration validation unit tests (missing, malformed, and secret-free messages); one placeholder test per workspace proving the runners work.
**Completion criteria:** A fresh clone installs and passes lint, typecheck, tests, and build locally and in CI; each app refuses to start with an invalid environment; no secrets in the repository.

---

## Phase 1 — API Core and Database Foundation

**Goal:** An API server skeleton with all cross-cutting behavior in place, so every later endpoint inherits it.

**Tasks**

| ID  | Task                                                                                                                                                                                                                     | Size | Req.          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--: | ------------- |
| 1.1 | Shared package base: enumerations (DATABASE Section 5), error codes (API Section 6.3), pagination schema, id schema, money helpers (integer paise), order status transition table (ARCHITECTURE 4.4), state/UT code list |  M   | NFR-6         |
| 1.2 | Express app: request ID, structured logging with redaction, security headers, JSON body limits and content-type check, cookie parser, trusted-proxy setting, raw-body hook reserved for the webhook route                |  M   | NFR-3, NFR-10 |
| 1.3 | Typed application errors, central error handler producing the standard error shape, 404 handler, validation middleware (strict schemas, unknown fields rejected, all field errors reported)                              |  M   | NFR-3         |
| 1.4 | Rate-limit middleware infrastructure with named groups, standard headers, 429 shape; apply only the `global` group now                                                                                                   |  S   | NFR-3         |
| 1.5 | Database connection, timeouts, transaction helper, graceful shutdown, `GET /health` (503 when the database is down)                                                                                                      |  M   | NFR-7         |
| 1.6 | Migration runner: bookkeeping collection, run lock, idempotency, separate migration credential, automatic index building disabled                                                                                        |  M   | NFR-11        |
| 1.7 | Error reporting wrapper (Sentry) with scrubbing of cookies, headers, bodies, and personal data                                                                                                                           |  S   | NFR-10        |
| 1.8 | Scheduler skeleton: timer-based jobs with overlap guard, start/stop with the server lifecycle, error logging (no jobs yet)                                                                                               |  S   | NFR-6         |

**Files/modules:** `packages/shared/src/{enums,schemas,money,order-state}`, `apps/api/src/{main,app,config,middleware,lib,db,jobs,integrations}`.
**Dependencies:** Phase 0; MongoDB Atlas staging (or the in-memory replica set for tests).
**Database/API changes:** `migrations` bookkeeping collection; `GET /health`.
**Tests:**

- Unit: error handler mapping, validation (unknown fields rejected, operator-shaped objects rejected), money helpers, transition table completeness.
- Integration: health up and down; request ID header present; 404 and 500 shapes contain no internals; 429 shape and headers; migration runner applied twice is a no-op; lock prevents concurrent runs; transaction helper rolls back on failure; logs never contain redacted fields.
  **Completion criteria:** The API starts, logs structured output with request IDs, returns the standard error shape for every failure type, reports health honestly, and runs migrations safely twice.

---

## Phase 2 — Web Foundation and Design System

**Goal:** A Next.js app that implements DESIGN.md tokens, shared components, and layout shells, plus an early staging deployment.

**Tasks**

| ID  | Task                                                                                                                                                                                                                                                                              | Size | Req.         |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------------ |
| 2.1 | Next.js app (App Router, strict TypeScript), Tailwind theme containing all DESIGN.md tokens (colors, type scale, spacing, radius, elevation, z-layers, motion), Noto Sans with fallback stack                                                                                     |  M   | NFR-2, NFR-8 |
| 2.2 | Messages catalog structure and helper (English only)                                                                                                                                                                                                                              |  S   | NFR-13       |
| 2.3 | Typed API client: same-origin calls, credentials, CSRF header from cookie, error normalization to the shared codes, single retry for GET on network failure, single refresh-and-retry on 401, request ID; web-host proxy rewrite of `/api/*` to the API                           |  M   | NFR-3        |
| 2.4 | Form and feedback components: Button (all variants and loading), Input (text, password toggle, phone), Textarea, Select, Checkbox, Radio, Badge, Alert, Toast with live region, Skeleton, EmptyState, ErrorState, progress bar                                                    |  L   | NFR-8        |
| 2.5 | Overlay and navigation components on Radix: Modal, Drawer, Bottom sheet, Menu, Tabs, Accordion, Pagination, Breadcrumb, Filter chips, Quantity stepper                                                                                                                            |  L   | NFR-8        |
| 2.6 | Layout shells: customer header (search, account, cart badge placeholder), mobile menu drawer, bottom tab bar (hidden on product, checkout, auth), footer frame, checkout layout, admin layout (sidebar and drawer), skip link, route-level loading and error boundaries, 404 page |  L   | NFR-2, NFR-8 |
| 2.7 | Accessibility baseline: focus-ring token applied globally, axe checks and keyboard tests for dialog, drawer, menu                                                                                                                                                                 |  M   | NFR-8        |
| 2.8 | **Staging walking skeleton:** deploy API (Render) and web (Vercel) against Atlas staging; health reachable through the same-origin proxy; staging environment variables; deploy on merge; error reporting connected                                                               |  M   | NFR-7        |

**Files/modules:** `apps/web/src/{app,components/ui,features,lib/api,messages,styles}`, deployment configuration, CI deploy step.
**Dependencies:** Phase 0; Phase 1 health endpoint (for 2.8); owner accounts for Vercel, Render, domain.
**Database/API changes:** none.
**Tests:**

- Component tests for every state (default, hover where testable, focus, disabled, loading, error) and axe checks.
- API client unit tests: error normalization, retry rules (GET once, never POST), 401 refresh-once.
- Playwright smoke: shell renders at 360 px and 1440 px; tab bar hidden on routes where DESIGN.md says so; health reachable through the proxy.
  **Completion criteria:** All DESIGN.md Section 8 base components exist and are token-styled; shells render correctly at 360 and 1440 px; axe reports no violations; staging serves the web app and the API health through one domain.

---

## Phase 3 — Authentication, Accounts, Addresses

**Goal:** Customers can register, log in, manage their account and addresses; the first admin exists.

**Tasks**

| ID   | Task                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Size | Req.          |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--: | ------------- |
| 3.1  | Migration 001: `users`, `refresh_tokens`, `password_resets` with validators, unique and TTL indexes; models                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |  S   | FR-1          |
| 3.2  | Password hashing (argon2id) and token utilities (access token, random refresh and reset tokens, hashing)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |  S   | NFR-3         |
| 3.3  | Auth middleware: authenticate, role guards (customer, admin), CSRF check, cookie settings, ownership helper convention; temporary protected test routes used only by tests                                                                                                                                                                                                                                                                                                                                                                                                                                                     |  M   | NFR-5         |
| 3.4  | Endpoints: register, login, `GET /me`, with rate-limit groups (login, register); generic invalid-credentials behavior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |  M   | FR-1, FR-2    |
| 3.5  | Endpoints: refresh (rotation, reuse detection revokes the family) and logout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |  M   | FR-2          |
| 3.6  | Email wrapper (Resend) with timeouts, plus Migration 002 `email_log`; welcome and password-reset templates; send-after-commit helper that **always records the outcome in `email_log`**: a row is created as `pending` before sending, then updated to `sent` or `failed` (attempt count, timestamps, short error summary with no personal data); provider errors, timeouts, and non-success responses all count as `failed`; a failure is logged at error level (email type and request ID, no address) and reported to error monitoring, and **never fails the user's request**; no automatic retry until Phase 8 (see PL-5) |  M   | FR-37, NFR-10 |
| 3.7  | Forgot and reset password (uniform 202, hashed single-use 30-minute token, revoke sessions), `POST /me/password`, `PATCH /me`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |  M   | FR-3, FR-4    |
| 3.8  | Admin seed command (idempotent, production guard)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |  S   | PRD A6        |
| 3.9  | Migration 003 `addresses` (one-default partial index); address endpoints (list, create, patch, delete; 5-address limit; field validation)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |  M   | FR-5          |
| 3.10 | Web: login, register, forgot, reset pages using the shared form pattern (validation on blur and submit, error summary, focus handling); auth state provider based on `/me`; route protection; return-to-page after login; session-expired handling                                                                                                                                                                                                                                                                                                                                                                             |  L   | US-6, US-12   |
| 3.11 | Web: account area (profile, change password, address book with add, edit, delete, default) and empty states                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |  M   | US-7          |

**Files/modules:** `apps/api/src/modules/{auth,users,addresses}`, `apps/api/src/integrations/email`, `apps/api/src/db/migrations`, shared auth and address schemas, `apps/web/src/{app/(auth),app/account,features/auth,features/account}`.
**Dependencies:** Phases 1 and 2; Resend account and verified domain (can be stubbed in development).
**Database/API changes:** collections `users`, `refresh_tokens`, `password_resets`, `email_log`, `addresses`; endpoints in API.md 9.2 and 9.3.
**Tests:**

- Unit: hashing, token rotation logic.
- Integration for each endpoint: success, validation, authorization (wrong role, another user's address returns 404); CSRF enforced on state-changing requests; refresh reuse revokes the family; forgot-password returns identical responses for existing and unknown emails; login rate limit; address limit and single default; password reset revokes sessions; no password or token hashes in any response.
- Email logging: provider success writes `sent`; provider error, timeout, and non-success response each write `failed` with an attempt count and a safe error summary; a log row exists for every attempt; forgot-password still returns the identical 202 when sending fails; no body, link, or token in `email_log`; the failure appears as an error-level log entry without the recipient address.
- E2E: register, add address, log out, log in; reset-password flow with the email stub; axe on all forms; keyboard-only form completion.
  **Completion criteria:** FR-1 to FR-5 and US-6, US-7, US-12 work end to end; an admin can log in; NFR-3 and NFR-5 tests pass; no secrets or tokens reach the browser's storage; every email attempt, successful or failed, has a matching `email_log` row so undelivered emails can be found.

---

## Phase 4 — Catalog and Admin Catalog Management

**Goal:** Shoppers can browse, filter, and search products; the admin can manage categories, products, images, and stock.

**Tasks**

| ID   | Task                                                                                                                                                                        | Size | Req.                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------------------- |
| 4.1  | Migration 004 `categories` and `products` (validators, unique slugs, text index, category index); models                                                                    |  S   | FR-6                |
| 4.2  | Settings: Migration 005 `settings`, seed of the default document, `GET /settings/public`, `STORE_NOT_READY` helper (PL-3)                                                   |  S   | FR-40               |
| 4.3  | Public catalog endpoints: categories, product list (search, category, price filter, sort, pagination), product detail; stock status derivation; image URL builder           |  M   | FR-6 to FR-11       |
| 4.4  | Cloudinary wrapper and `POST /admin/uploads/sign` (admin only, folder, formats, size)                                                                                       |  S   | FR-30               |
| 4.5  | Admin categories endpoints (list with product count, create, update, delete with `CATEGORY_NOT_EMPTY`)                                                                      |  S   | FR-31               |
| 4.6  | Admin products: create, list, get, and patch (fields per DATABASE 4.6, publish rule requiring an image, image identifier folder check); GST rate list kept in configuration |  M   | FR-30               |
| 4.7  | Admin stock adjustment through `stockDelta` (atomic, never below 0)                                                                                                         |  S   | FR-15               |
| 4.8  | Web: Home page (category tiles, new arrivals), with server rendering and metadata                                                                                           |  M   | US-1                |
| 4.9  | Web: listing and search page (filters in sidebar or bottom sheet, sort, chips, pagination, empty and error states)                                                          |  L   | US-2, US-3          |
| 4.10 | Web: product page (gallery, price block, stock indicator, declarations, quantity control, SEO metadata); Add to cart wired in Phase 5                                       |  L   | US-4, FR-41, NFR-12 |
| 4.11 | Web: footer showing store legal details from public settings                                                                                                                |  S   | FR-40               |
| 4.12 | Web admin: guard by role, categories screen, products list, product form with direct image upload (progress, reorder, main image), stock adjustment                         |  L   | US-13 to US-15      |
| 4.13 | Development and staging sample catalog seed (blocked in production)                                                                                                         |  S   | n/a                 |

**Files/modules:** `apps/api/src/modules/{categories,products,settings,uploads}`, `integrations/images`, `apps/web/src/app/(shop)`, `apps/web/src/features/{catalog,admin-catalog}`, shared catalog schemas.
**Dependencies:** Phases 1 to 3 (admin role); Cloudinary account.
**Database/API changes:** collections `categories`, `products`, `settings`; endpoints in API.md 9.4 and 9.9 (and `GET /settings/public`).
**Tests:**

- Integration: only published products are public; unpublished returns 404; slug uniqueness; text search and filters; sort; stock status values; admin-only access (guest 401, customer 403); concurrent `stockDelta` calls stay consistent and never go below 0; category deletion rule; image identifiers outside the configured folder rejected; publish without images rejected; upload signing admin-only and rate limited.
- Component and e2e: admin creates a product (upload stubbed) and a shopper finds and opens it; loading, empty, and error states; axe on listing and product pages; metadata present.
  **Completion criteria:** FR-6 to FR-11, FR-30, FR-31, FR-40, FR-41 work; the admin can build a catalog without developer help; public catalog pages meet the loading and SEO requirements.

---

## Phase 5 — Cart

**Goal:** Guest and logged-in carts behave as in the PRD, including merging.

**Tasks**

| ID  | Task                                                                                                           | Size | Req.         |
| --- | -------------------------------------------------------------------------------------------------------------- | :--: | ------------ |
| 5.1 | Migration 006 `carts`; cart service (live prices, quantity limit by stock and 10, 50-line cap, line issues)    |  M   | FR-12, FR-16 |
| 5.2 | Cart endpoints: get, set item quantity, remove item, merge guest cart with adjustments; `cart` rate group      |  M   | FR-12, FR-13 |
| 5.3 | Web: guest cart storage and a single cart provider that serves both guest and account carts                    |  M   | FR-13        |
| 5.4 | Web: Add to cart interaction (button states, toast, badge update), mobile sticky bar on the product page       |  M   | US-5         |
| 5.5 | Web: cart page (line items, stepper, remove with undo, issue alerts, summary, checkout button), merge on login |  L   | FR-14, FR-15 |

**Files/modules:** `apps/api/src/modules/cart`, `apps/web/src/features/cart`, product page and header updates.
**Dependencies:** Phases 3 and 4.
**Database/API changes:** collection `carts`; endpoints in API.md 9.6.
**Tests:**

- Integration: ownership (another user's cart is unreachable), limits, stock cap, unavailable and unpublished products flagged, merge adjustments, customer-only access (admin forbidden), no stored prices.
- Unit: line issue derivation.
- Component and e2e: stepper limits and messages; guest adds items, logs in, cart merges; remove and undo; cart badge accessibility announcement.
  **Completion criteria:** FR-12 to FR-16 work; cart totals come from live data; guest-to-account merge verified.

---

## Phase 6 — Checkout, Orders, and Payments

**Goal:** A customer can place an order by Cash on Delivery or online payment, and the system stays correct under failures. This is the highest-risk phase; its tasks are small on purpose.

**Tasks**

| ID   | Task                                                                                                                                                                                                            | Size | Req.                |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------------------- |
| 6.1  | Market module (pure logic): GST extraction from inclusive prices, CGST+SGST vs IGST split by delivery state, shipping fee and free-shipping rule, rounding rules, financial-year helper; configurable GST rates |  M   | FR-38               |
| 6.2  | `POST /checkout/quote`: validates the cart, reports changes, returns totals, tax, and `canCheckout`                                                                                                             |  M   | FR-15               |
| 6.3  | Migration 007: `orders`, `payment_records`, `counters`, `webhook_events` with validators and indexes; models; order number generator                                                                            |  M   | NFR-6               |
| 6.4  | Order creation service for **Cash on Delivery**: one transaction with guarded stock decrement, snapshots, totals check, history; `STOCK_CHANGED` and `PRICE_CHANGED`; idempotency key                           |  L   | FR-17, FR-19, FR-20 |
| 6.5  | Order confirmation routine: guarded Pending Payment to Confirmed, `confirmedAt`, invoice number from counters (when GST-registered), payment status rules, cart clear                                           |  M   | FR-22, FR-39        |
| 6.6  | Payment gateway interface and Razorpay implementation: create gateway order (timeout, one retry), signature verification helpers, fetch payments                                                                |  M   | FR-18               |
| 6.7  | Online order creation path: order in Pending Payment with reservation expiry, payment record, gateway order, compensation (cancel and restore stock) if the gateway fails                                       |  L   | FR-18, FR-20, FR-21 |
| 6.8  | `POST /orders/:id/payment/verify` (200, 202, or error) and `POST /orders/:id/payment/retry`                                                                                                                     |  M   | FR-18, FR-21        |
| 6.9  | One-pending-order rule (`PENDING_PAYMENT_EXISTS`) **only if API-3 is approved**                                                                                                                                 |  S   | API-3               |
| 6.10 | Payment webhook endpoint: raw body, signature check, event deduplication, amount check, forward-only handling                                                                                                   |  L   | NFR-4               |
| 6.11 | Job: reservation expiry (checks the gateway for a captured payment first, then cancels and restores stock)                                                                                                      |  M   | FR-20               |
| 6.12 | Job: payment reconciliation, and the `needsAttention` flag for late captured payments (requires A-10)                                                                                                           |  M   | NFR-6, NFR-10       |
| 6.13 | Web checkout part 1: checkout layout, step indicator, address selection and add, review step with quote, tax lines, change alerts                                                                               |  L   | FR-17               |
| 6.14 | Web checkout part 2: payment method step, gateway widget loading, place-order button with total, confirming-payment state, failure and retry options, switch to Cash on Delivery                                |  L   | FR-18, FR-21        |
| 6.15 | Web: order confirmation page and pending-verification state                                                                                                                                                     |  M   | FR-22               |

**Files/modules:** `apps/api/src/modules/{market,orders,payments}`, `apps/api/src/jobs`, `packages/shared` order and payment schemas, `apps/web/src/app/checkout`, `apps/web/src/features/checkout`.
**Dependencies:** Phases 4 and 5; Razorpay test-mode account (from 6.6); owner decisions D-4, D-5, A-10 (and API-3 for 6.9).
**Database/API changes:** collections `orders`, `payment_records`, `counters`, `webhook_events`; endpoints `POST /checkout/quote`, `POST /orders`, `payment/verify`, `payment/retry`, `POST /webhooks/payments`.
**Tests (launch gates, AGENTS.md Section 12):**

- Unit: tax extraction and split, rounding, shipping rules, financial-year numbering.
- Integration: two simultaneous buyers of the last unit produce one order; idempotent replay returns the original order; tampered prices, totals, and quantities ignored; `PRICE_CHANGED` and `STOCK_CHANGED` details; transaction rollback leaves stock intact; gateway timeout compensates and restores stock; invalid signature rejected; amount mismatch not confirmed; verify and webhook in either order and twice yield one confirmation and one invoice number; webhook duplicate event ignored; expired reservation restores stock; late captured payment sets `needsAttention`; cart cleared only on confirmation; ownership and role checks (admin cannot place orders).
- E2E: COD journey; online journey with a simulated gateway result and a signed simulated webhook; failed payment keeps the cart and offers retry or COD.
  **Completion criteria:** FR-17 to FR-22 and FR-38 work; all launch-gate payment and stock tests pass in CI; no card data anywhere; the staging environment completes a test-mode payment end to end.

---

## Phase 7 — Order Management and Fulfillment

**Goal:** Customers can follow and cancel orders; admins can fulfill them and customers can see invoices.

**Tasks**

| ID  | Task                                                                                                                                                                                     | Size | Req.                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------------------- |
| 7.1 | Customer order endpoints: list, detail with computed `allowedActions`, sanitized status history                                                                                          |  M   | FR-23, FR-24        |
| 7.2 | Cancel endpoint: guarded transition, stock restore in one transaction, `refund_due` when paid online, idempotent repeat                                                                  |  M   | FR-25               |
| 7.3 | Order transition service (single place that writes status) and `POST /admin/orders/:id/transition` with courier and tracking validation, COD paid on delivery, history and `deliveredAt` |  L   | FR-27, FR-28, FR-33 |
| 7.4 | Admin order endpoints: list (filters, search by number or exact email, attention filter) and detail with payments and allowed transitions                                                |  M   | FR-32               |
| 7.5 | Invoice endpoint and data builder; printable invoice page                                                                                                                                |  M   | FR-39               |
| 7.6 | Web customer: My Orders list, order detail (timeline, tracking with copy, cancel modal), links from confirmation                                                                         |  L   | US-9, US-10         |
| 7.7 | Web admin: orders list with filters, order detail with status control, tracking entry, payment records, attention badge                                                                  |  L   | US-16, US-17        |

**Files/modules:** `apps/api/src/modules/{orders,invoices}`, `apps/web/src/features/{orders,admin-orders}`, `apps/web/src/app/account/orders`, `apps/web/src/app/admin/orders`.
**Dependencies:** Phase 6.
**Database/API changes:** no new collections; endpoints in API.md 9.7 (read, cancel, invoice) and 9.10 (orders).
**Tests:**

- Unit: exhaustive transition matrix (every allowed and disallowed pair).
- Integration: concurrent transitions by two admins (only one applies); ownership (another customer's order is 404); admin-only routes; cancel restores stock and sets `refund_due`; shipped requires courier and tracking; COD becomes paid on delivery; history entries written; invoice only for orders that have one and only for the owner; customer responses never contain actor ids or internal flags.
- E2E: journeys J3 and J5 (customer tracks and cancels; admin ships and delivers).
  **Completion criteria:** FR-23 to FR-25, FR-27, FR-28, FR-32, FR-33 work; order status can only change through the transition service; invoices render correctly for same-state and other-state deliveries.

---

## Phase 8 — Email Notifications

**Goal:** All order lifecycle emails are sent reliably and never block requests.

**Tasks**

| ID  | Task                                                                                                                                                                                                                                 | Size | Req.          |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--: | ------------- |
| 8.1 | Templates: order confirmed, shipped (with tracking), delivered, cancelled; content limited to order essentials                                                                                                                       |  M   | FR-37         |
| 8.2 | Notification service wired to confirmation, transitions, and cancellation; sent after commit; `email_log` entries                                                                                                                    |  M   | FR-37         |
| 8.3 | Email retry job (up to 5 attempts, about 5 minutes apart) **for order and complaint emails only** (password-reset and welcome stay `failed`, PL-5); also resolves rows left `pending` by a crash; error alert after repeated failure |  S   | FR-37, NFR-10 |

**Files/modules:** `apps/api/src/{emails,modules/notifications,jobs}`.
**Dependencies:** Phases 3 (email wrapper) and 7.
**Database/API changes:** none.
**Tests:** emails sent only after the database commit; provider failure never fails the user request; retries increment attempts and stop at the limit; no sensitive data beyond the allowed content; no email bodies or links in `email_log`; duplicate prevention on retry; e2e check using the email stub.
**Completion criteria:** Each lifecycle event produces exactly one email in normal operation; failures are retried and visible.

---

## Phase 9 — Returns, Grievances, and Policy Pages

**Goal:** Complete the post-purchase and compliance features in the PRD.

**Tasks**

| ID  | Task                                                                                                                                                                                              | Size | Req.         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--: | ------------ |
| 9.1 | Return request endpoint (7 days from delivery, once per order) with embedded return data                                                                                                          |  M   | FR-26        |
| 9.2 | Admin returns: list and decision endpoint (approve or reject with note), decision email; Refunded transition                                                                                      |  M   | FR-34        |
| 9.3 | Web: return request form on order detail; admin returns screen                                                                                                                                    |  L   | US-11, US-18 |
| 9.4 | Complaints: Migration for `complaints`; `POST /contact` (honeypot, rate limit), acknowledgement email with a copy of the complaint, notice to the grievance officer; admin list and status update |  L   | FR-42, FR-43 |
| 9.5 | "Mark refund processed" admin action **only if API-1 is approved**                                                                                                                                |  S   | API-1        |
| 9.6 | Web: Contact & Grievances page and admin complaints screen                                                                                                                                        |  M   | FR-42, FR-43 |
| 9.7 | Static pages: About, Privacy, Terms and Conditions, Returns and Refund Policy, Delivery Information (owner-supplied text; placeholders flagged)                                                   |  M   | FR-40        |

**Files/modules:** `apps/api/src/modules/{orders,complaints}`, emails, `apps/web/src/app/(static)`, `apps/web/src/features/{returns,complaints,admin-returns,admin-complaints}`.
**Dependencies:** Phases 7 and 8; owner policy text.
**Database/API changes:** collection `complaints`; endpoints `POST /orders/:id/return`, `/admin/returns`, `/admin/returns/:orderId/decision`, `POST /contact`, `/admin/complaints`, optionally `/admin/orders/:id/refund-processed`.
**Tests:** return window and once-only rules; return state transitions; ownership; admin-only access; honeypot behavior; rate limit; acknowledgement email contains the recorded complaint; no personal data in logs; refund action allowed only when `refund_due`; axe on forms and static pages; e2e for return and grievance journeys.
**Completion criteria:** FR-26, FR-34, FR-42, FR-43 work; all footer-linked pages exist; the grievance process is complete end to end.

---

## Phase 10 — Admin Dashboard and Settings

**Goal:** Give the owner operational visibility and control of store settings.

**Tasks**

| ID   | Task                                                                                                                | Size | Req.  |
| ---- | ------------------------------------------------------------------------------------------------------------------- | :--: | ----- |
| 10.1 | Dashboard endpoint (orders today, revenue today, pending orders, low-stock list) using DATABASE D-6 definitions     |  M   | FR-35 |
| 10.2 | Admin settings endpoints with GSTIN format and state validation; `STORE_NOT_READY` clears when details are complete |  M   | FR-36 |
| 10.3 | Web admin: dashboard (tiles linking to filtered lists, recent orders, low stock, empty states)                      |  M   | US-19 |
| 10.4 | Web admin: settings page (shipping, thresholds, shipping GST rate, store and grievance details)                     |  M   | FR-36 |

**Files/modules:** `apps/api/src/modules/{admin,settings}`, `apps/web/src/app/admin/{dashboard,settings}`.
**Dependencies:** Phases 6 and 7; owner decisions D-6 and store details.
**Database/API changes:** no new collections; endpoints in API.md 9.8.
**Tests:** dashboard figures against known seeded orders (including cancelled orders excluded); admin-only access; settings validation; shipping and free-shipping changes affect quotes; footer and invoices reflect updated legal details (existing invoices unchanged).
**Completion criteria:** FR-35 and FR-36 work; store can be fully configured without developer help.

---

## Phase 11 — Hardening and Launch Readiness

**Goal:** Meet the PRD launch-readiness criteria and operate safely.

**Tasks**

| ID   | Task                                                                                                                                                                                                                                                                                                   | Size | Req.                 |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :--: | -------------------- |
| 11.1 | Security review: security headers and CSP verified, every rate-limit group applied (compare to API.md Section 10), CSRF, cookies, secret scan, dependency audit, authorization matrix test covering every route and role                                                                               |  M   | NFR-3 to NFR-5       |
| 11.2 | Accessibility pass: keyboard-only and screen-reader walkthrough of J1 to J5; fix findings                                                                                                                                                                                                              |  M   | NFR-8                |
| 11.3 | Performance check against NFR-1 on throttled mobile conditions; image sizes, bundle size, and caching headers                                                                                                                                                                                          |  M   | NFR-1                |
| 11.4 | Full end-to-end suite on staging in gateway test mode (J1 to J5), including simulated failures                                                                                                                                                                                                         |  M   | PRD 12.3             |
| 11.5 | Operations: error alerts, uptime monitor, request-ID tracing of a failed order, backups on the production tier, **restore drill**, integrity check script (DATABASE 6.3), account-deletion procedure, runbook (deploy, rollback, restore, rotate secrets, failed payment, manual refund, create admin) |  L   | NFR-7, NFR-9, NFR-10 |
| 11.6 | Production environment setup and go-live checklist (ARCHITECTURE 16.3): live gateway keys with a real low-value transaction and refund, webhook configured and verified, email domain authenticated, legal pages populated, settings complete, admin created, owner sign-off                           |  M   | PRD 12.3             |

**Files/modules:** cross-cutting; `docs/runbook.md`, CI, environment configuration, test suites.
**Dependencies:** all earlier phases; Razorpay live activation; paid database tier; owner-supplied legal content.
**Database/API changes:** none expected.
**Tests:** the complete test pyramid green in CI; staging end-to-end green; restore drill result recorded.
**Completion criteria:** Every item under PRD Section 12.3 "Launch-readiness" passes; the go-live checklist is signed off by the owner.

---

## 3. Requirement Coverage Map

| PRD area                                         | Phase                                                              |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| FR-1 to FR-5 (auth, account, addresses)          | 3                                                                  |
| FR-6 to FR-11 (catalog)                          | 4                                                                  |
| FR-12 to FR-16 (cart)                            | 5                                                                  |
| FR-17 to FR-22 (checkout, payment)               | 6                                                                  |
| FR-23 to FR-25, FR-27, FR-28 (orders, lifecycle) | 7                                                                  |
| FR-26 (returns)                                  | 9                                                                  |
| FR-29 to FR-34 (admin)                           | 3 (login), 4, 7, 9                                                 |
| FR-35, FR-36 (dashboard, settings)               | 10 (settings data in 4)                                            |
| FR-37 (email)                                    | 3 (partial), 8                                                     |
| FR-38 to FR-43 (India-specific)                  | 4 (footer, declarations), 6 (GST), 7 (invoice view), 9 (grievance) |
| NFR-1 to NFR-13                                  | Built throughout; verified in Phase 11                             |

---

## 4. Out of Scope Guard

Do not build in any phase: multi-vendor, mobile apps, reviews, wishlist, coupons, variants, social or OTP login, courier API, automated refunds, PDF invoices, BNPL or EMI, WhatsApp or SMS, search servers, caches, queues, AI features, admin two-factor authentication, languages other than English, UAE or RTL features.

---

## 5. Recommended First Task

**Task 0.1: Create the monorepo foundation.**

Scope:

1. Create the workspace layout from ARCHITECTURE.md Section 6 with empty `apps/api`, `apps/web`, and `packages/shared`, each with its own package manifest.
2. Add the strict base TypeScript configuration shared by all three.
3. Place the five project documents in `docs/` and `AGENTS.md` at the repository root.
4. Write a README skeleton listing prerequisites, repository layout, and the scripts that Task 0.2 will add.

Why first: every other task depends on the repository layout and the rules in AGENTS.md being in place, and it needs no external accounts or owner decisions.

Verification: a fresh clone installs cleanly; the TypeScript check runs successfully across all three workspaces; no application code, dependencies beyond the TypeScript tooling, or secrets are added.

**In parallel (owner, no code):** create the Atlas, Vercel, Render, Sentry, Resend (with domain verification), Cloudinary, and **Razorpay test-mode** accounts, and start Razorpay's business verification for live payments, since that has the longest lead time.
