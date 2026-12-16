# AllMart — AUTH.md (classifieds, Phase 1)

**Version:** 0.1 draft for owner approval
**Depends on:** PRD.md v1.0 (FR-001 to FR-012, NFR-004, NFR-005, NFR-014), DATABASE-classifieds.md, API-classifieds.md.
**Status:** Specification only. No code written.

## 1. Decisions needing approval

| #    | Decision             | Proposed default                                                                                                                         |
| ---- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| AU-1 | OTP provider         | Not chosen (C-7). Development uses a local stand-in that is refused when `NODE_ENV=production`                                           |
| AU-2 | Session lengths      | Access 15 minutes; refresh 30 days sliding; re-login after 30 days idle                                                                  |
| AU-3 | Password rules       | 8 to 128 characters; must not equal email or phone                                                                                       |
| AU-4 | Suspension behaviour | Suspended or banned users keep read access to their own data but cannot post, chat, offer or reveal numbers; banned users cannot sign in |
| AU-5 | Admin 2FA            | Not in Phase 1; strong passwords plus rate limits. Recommended soon after launch                                                         |
| AU-6 | Staff role changes   | By server command only in Phase 1, not through the API                                                                                   |

## 2. Sign-in methods

1. **Phone OTP** (primary, FR-001): request code, verify code. New phone numbers create an account on first successful verification.
2. **Email and password** (FR-002), with forgot and reset (FR-003).
3. **Google sign-in** (FR-005): not in Phase 1.

A phone must be verified before a user can post, chat, make offers or reveal numbers (FR-004).

## 3. OTP rules (FR-007)

- 6 digits, from a cryptographic random source.
- Stored only as a keyed hash in **Redis** (`otp:{mobile}` key with 5-minute TTL). Never logged, never returned by the API.
- Expires in 5 minutes (Redis TTL). A new request invalidates the previous code.
- Maximum 5 wrong attempts per code, tracked in Redis (`otp-attempts:{mobile}`), then the code is dead.
- Resend cooldown 60 seconds. Limits: 5 per hour per phone, 20 per hour per IP (rate-limit counters in Redis).
- The response to a request is the same whether or not the number already has an account.
- Comparison is constant-time.

## 4. Passwords

- Hashed with argon2id. The hash is never selected by default and never returned.
- Forgot-password always returns 202, whether or not the account exists.
- Reset token: random, stored hashed, 30 minutes, single use. A successful reset revokes all refresh tokens.
- Changing a password revokes the user's other sessions.
- Login failure uses one generic message for wrong email or wrong password.

## 5. Sessions and tokens

| Item            | Rule                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------- |
| Access token    | JWT, 15 minutes, in an httpOnly, Secure, SameSite=Lax cookie. Carries user id and role                     |
| Refresh token   | Random value, stored hashed, httpOnly cookie scoped to the auth path, rotated on every use                 |
| Reuse detection | A used or revoked refresh token presented again revokes its whole token family                             |
| CSRF            | Readable cookie plus a required `X-CSRF-Token` header on every state-changing request that carries cookies |
| Logout          | Revokes the current refresh token and clears cookies. `logout-all` revokes every session                   |
| Storage         | Tokens never go in response bodies, URLs, local storage or logs                                            |

Web behaviour: on a 401 the client refreshes once and retries the original GET once. If refresh fails it goes to sign-in, remembers the page, and returns there afterwards. POST requests are never retried automatically.

## 6. Roles and account states

**Roles:** `user`, `moderator`, `admin`, `super_admin`. The role comes from the verified token and is re-read from the database for sensitive staff actions. Clients can never set a role.

| Role        | Can do                                                                             |
| ----------- | ---------------------------------------------------------------------------------- |
| user        | Browse, post, chat, offer, manage own data                                         |
| moderator   | Review listings and reports; cannot manage users or settings                       |
| admin       | Everything a moderator can, plus users, categories, settings, dashboard, audit log |
| super_admin | Everything an admin can; staff roles via server command                            |

**Account states:** `active`, `restricted`, `suspended` (optionally until a date), `banned`, `deactivated`. Checked on every request, so a ban takes effect before the access token expires.

## 7. Authorization rules

1. Public routes need nothing. Every other route declares its level: User, Verified, Staff or Admin.
2. Order of checks: authentication, account state, role, ownership, validation, then business logic.
3. Every user-facing query includes the owner or participant id. A resource that exists but belongs to someone else returns **404**, not 403.
4. Chat access is limited to the two participants. Staff may read a conversation only through a linked report, and each read writes an audit entry.
5. Blocked users cannot start chats or send offers. The error wording never says who blocked whom.
6. The UI hiding a button is cosmetic. Every endpoint enforces its own rule.
7. Staff actions are audit-logged with actor, action, target, time and reason.

## 8. Status codes

| Situation                         | Response                              |
| --------------------------------- | ------------------------------------- |
| Not signed in, or session expired | 401 `UNAUTHENTICATED`                 |
| Wrong credentials                 | 401 `INVALID_CREDENTIALS`             |
| Wrong or expired OTP              | 400 `OTP_INVALID` or `OTP_EXPIRED`    |
| Phone not verified                | 403 `PHONE_NOT_VERIFIED`              |
| Suspended or banned               | 403 `ACCOUNT_RESTRICTED`              |
| Wrong role                        | 403 `FORBIDDEN`                       |
| CSRF header missing or wrong      | 403 `CSRF_INVALID`                    |
| Someone else's resource           | 404 `NOT_FOUND`                       |
| Too many attempts                 | 429 `RATE_LIMITED` with `Retry-After` |

## 9. Web behaviour

- Route guards redirect signed-out visitors to sign-in and return them afterwards. This is a convenience only.
- Sign-in screens show loading, error and success states, a resend countdown for OTP, and remaining attempts after a wrong code.
- A 403 shows an access-denied page that reveals no private data.
- Forms follow DESIGN.md: errors on blur and submit, an error summary, keyboard access and visible focus.

## 10. Logging

Never log OTPs, passwords, tokens, cookies, reset links or full phone numbers. Log request id, route, status and user id. Security events (reuse detection, repeated failures, staff actions) are recorded without personal data.

## 11. Environment variables

Names only; values live in the host's secret store, never in the repository.

`JWT_ACCESS_SECRET`, `JWT_ACCESS_TTL_MIN`, `REFRESH_TTL_DAYS`, `REDIS_URI`, `OTP_HASH_SECRET`, `OTP_PROVIDER` and its credentials, `COOKIE_DOMAIN`, `COOKIE_SECURE`, `TRUST_PROXY`, `SEED_SUPER_ADMIN_EMAIL`, `SEED_SUPER_ADMIN_PASSWORD` (seed command only).

## 12. Required tests

- OTP: expiry, 5-attempt lockout, resend cooldown, same response for new and existing numbers, no OTP in logs or responses.
- Sessions: refresh rotation, reuse revokes the family, logout and logout-all, access token expiry.
- CSRF is required on every state-changing route.
- A suspended or banned user is blocked immediately, even with a valid access token.
- A user cannot read or change another user's listings, chats, favourites or notifications.
- A user cannot call staff or admin routes; a moderator cannot call admin routes.
- A client cannot set its own role.
- No response contains a password hash, token hash, OTP or exact location.
- Forgot-password responses are identical for known and unknown emails.
- Password reset and password change revoke other sessions.

## 13. Out of scope in Phase 1

Google sign-in, admin two-factor authentication, role changes through the API, push notifications.
