# AllMart — TEST-STRATEGY.md (classifieds, Phase 1)

**Version:** 0.1 draft
**Status:** Strategy only. No tests have been written or run, because no implementation has been provided.
**Based on:** PRD.md v1.0 (Sections 4, 11, 16), DATABASE-classifieds.md, API-classifieds.md, AUTH-classifieds.md, INTEGRATION-sms-otp.md.

## 1. Principles

1. Test business-critical behaviour first: authorization, listing lifecycle, search visibility, chat privacy, moderation.
2. Do not change production behaviour to make a test pass. Investigate and report failures.
3. Tests are deterministic: synthetic data, controlled time, no real SMS, email or network calls.
4. Every endpoint has a success test, an authorization test and a validation test.
5. Bugs are reported with severity: **Critical** (data exposure, security bypass), **High** (broken core journey), **Medium** (wrong behaviour with a workaround), **Low** (cosmetic).

## 2. Test layers

| Layer                | Tool (from approved stack)                           | Covers                                                                                                         |
| -------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Unit                 | Vitest                                               | Listing status transitions, OTP logic, validators, price and PIN rules, search query builder, rate-limit logic |
| API integration      | Vitest + Supertest + in-memory MongoDB (replica set) + Redis test instance (or fakeredis) | Each endpoint with a real database, transactions, auth, error shape; OTP TTLs, rate-limit counters, denylist checks |
| Integration wrappers | Mocked provider interfaces                           | OTP sender, image signing, email                                                                               |
| End to end           | Playwright                                           | Journeys J1 to J6 from the PRD                                                                                 |
| Accessibility        | axe inside Playwright, plus manual keyboard pass     | WCAG 2.1 AA basics                                                                                             |
| Responsive           | Playwright at 360, 390, 768, 1024, 1440 px           | No horizontal scroll, usable controls                                                                          |

## 3. Critical journeys (end to end)

| ID  | Journey                                           | Key checks                                                                   |
| --- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| J1  | Guest browses, searches, filters, opens a listing | No sign-in needed; hidden listings never appear                              |
| J2  | Register by OTP, contact a seller                 | Chat opens; sign-in prompt for guests                                        |
| J3  | Post an ad                                        | Category fields, images, preview, policy tick, status becomes Pending Review |
| J4  | Manage ads                                        | Edit, pause, resume, mark sold, renew, delete/archive                        |
| J5  | Negotiate                                         | Offer, accept, reject, counter; history visible to both                      |
| J6  | Report and block                                  | Report enters the queue; blocked user cannot start chats                     |
| J8  | Moderator reviews                                 | Approve, reject with reason, request changes; audit entry written            |

## 4. Priority test cases

### Authentication and permissions

- OTP expires after 5 minutes; 5 wrong attempts kill the code; 60-second resend cooldown.
- Same response for known and unknown phone numbers.
- Refresh rotation; reuse of an old refresh token revokes the family.
- CSRF header required on every state-changing request.
- Suspended or banned user is blocked immediately, even with a valid access token.
- A user cannot read or change another user's listings, chats, favourites or notifications (404).
- User cannot call moderator or admin routes (403); moderator cannot call admin routes.
- A client cannot set its own role.
- Unverified phone: 403 `PHONE_NOT_VERIFIED` on post, chat, offer and reveal.

### Listings

- Every allowed status transition works; every disallowed pair is rejected.
- Two concurrent transitions: only one succeeds (version check).
- Material edit sends an active listing back to review; a price-only edit does not.
- Title, description, price, image count and category-field validation, including boundary values.
- Duplicate and prohibited content routed to moderation.
- Exact coordinates never appear in any public response.
- Expired listings leave public search and cannot be reactivated by editing.

### Search and discovery

- Only active, unexpired listings from accounts in good standing appear.
- Filters: category, price range, condition, attributes, radius. Sorting: relevance, newest, price, distance.
- Distance sort combined with a keyword returns a clear validation error (decision C-5).
- Pagination limits; no full-marketplace load; shareable URL keeps filters.
- No-results and empty-area states.

### Chat and offers

- Only the two participants can read or send; others get 404.
- A seller cannot message themselves; one conversation per listing and buyer.
- Blocked users cannot start chats or offers; wording does not say who blocked whom.
- One pending offer per conversation; accept, reject and counter update both views.
- Duplicate message submission (same `clientMessageId`) saves one message.
- A failed send keeps the draft for retry.

### Moderation and safety

- Rejection and removal require a reason.
- Every staff action writes an audit entry; staff reading a conversation requires a linked report.
- Report evidence upload accepts only allowed file types and sizes.

### Failure handling

- Database down: 503 with the standard error body, no internals.
- OTP provider timeout or error: user sees a generic message, challenge removed, no second SMS.
- Image upload failure: failed image shown with retry or remove.
- Network failure on the client: friendly error and retry for GET; no automatic retry of POST.

### Privacy

- No public or other-user response contains phone, email, exact coordinates, moderation notes, password or token hashes.
- No OTP, token or full phone number in any log line.

## 5. UI states

Every data screen is checked for loading (skeleton), empty, error and success states: home, search, listing detail, My Ads, favourites, chat list, conversation, notifications, moderation queue. Forms show errors on blur and submit with an error summary.

## 6. Responsive and accessibility

- Layout checks at 360, 390, 768, 1024 and 1440 px: no horizontal page scroll, touch targets at least 44 px.
- Keyboard-only run of sign-in, post ad and chat.
- Focus order, focus ring, labels, contrast and alt text via axe plus manual review.

## 7. Seed and test data

- Synthetic users (user, moderator, admin), categories with attributes, listings in each status, and conversations with offers.
- Clearly marked demo data, blocked from production.

## 8. Entry and exit criteria

**Start when:** the foundation code is available, dependencies install, and the test database and Redis test instance run.
**Done when:** every critical journey passes in CI; every authorization, privacy and transition test passes; no open Critical or High bugs; flaky tests are fixed, not retried.

## 9. Reporting format

For each run: tests created, passed, failed, skipped; each bug with ID, severity, steps to reproduce, expected and actual result, and a recommended fix; remaining risks.

## 10. Current blockers

- No implementation or repository has been provided.
- Package installs are disabled for the account.
- Decisions C-1 to C-10 and AU-1 to AU-6 are not yet approved.
