# AllMart — SECURITY-REVIEW.md (design review, classifieds Phase 1)

**Version:** 0.1 draft
**Type:** Review of documents only: PRD.md v1.0, DATABASE-classifieds.md, API-classifieds.md, AUTH-classifieds.md, INTEGRATION-sms-otp.md, MCP-SETUP.md.
**Not done:** no code audit, no scanning, no penetration testing, no dependency audit. No code or documents were changed. Findings are risks to design in, not confirmed vulnerabilities.

## 1. Findings by severity

### High

| ID  | Finding                                                                                                                                                                                                                  | Recommended fix                                                                                                                                                    |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| H-1 | **Staff accounts have no two-factor authentication** (AU-5). Moderators and admins can read reported chats, ban users and change settings. One stolen password exposes private data                                      | Make 2FA mandatory for moderator, admin and super_admin before launch, not "soon after"                                                                            |
| H-2 | **Chat over WebSocket has no defined authentication** (C-6). Without a checked login and `Origin` on the connection, another website could open a chat connection as the signed-in user (cross-site WebSocket hijacking) | Authenticate the handshake with the session cookie, reject unexpected origins, re-check participant membership on every message, close the socket on logout or ban |
| H-3 | **Image identifiers are not tied to the uploader.** If any user can attach any Cloudinary identifier to a listing, they can reuse or reference other people's images                                                     | Sign uploads into a per-user folder (for example `uploads/<userId>/`) and accept only identifiers under that folder                                                |

### Medium

| ID   | Finding                                                                                                                              | Recommended fix                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-1  | **Photo location leak.** Phone photos often carry GPS metadata. PRD FR-039 asks for stripping but the API draft does not specify how | Strip metadata on delivery or upload; verify with a test image that contains GPS data                                                                                                     |
| M-2  | **Seller location could be triangulated** by repeating radius or distance searches from different points                             | Round the stored point at write time (about 1 km), offer only coarse radius options, never return coordinates, rate-limit search                                                          |
| M-3  | **Dynamic filter keys** (`attr.<key>`) come from the user. Unchecked keys could carry database operators or probe internal fields    | Accept only keys defined as filterable for the chosen category; reject keys starting with `$` or containing `.` beyond the prefix; cap the number of filters and the length of `q`        |
| M-11 | **NoSQL operator injection.** Query parameters passed unsanitized into MongoDB filters could inject operators like `$ne`, `$gt`, `$regex` and bypass intended filters | Validate every query parameter against a strict schema; reject operator-shaped objects (`$`-prefixed keys); cast numeric and string types before building filters; never interpolate raw input into query objects |
| M-12 | **Atlas IP allowlist and least-privilege DB users.** If the Atlas cluster allows broad IP ranges or uses a single admin user for all access, a compromised API host or leaked credential exposes all data | Restrict Atlas network access to the API host's IP only; create separate least-privilege database users (app user with read/write on the app database only, migration user for deploy steps only) |
| M-4  | **Open redirect after sign-in** ("return to the page you came from")                                                                 | Accept only relative paths on the same site; reject full URLs and `//` prefixes                                                                                                           |
| M-5  | **SMS pumping and OTP abuse.** Per-phone and per-IP limits help, but attackers rotate numbers and IPs                                | Keep the daily cap, add alerts on spikes, consider a bot check (CAPTCHA) on OTP request if abuse appears, accept `+91` only                                                               |
| M-6  | **Stored script injection in text fields** (listing titles and descriptions, chat messages, report details, display names)           | Treat all of it as plain text: no HTML rendering, escape on output, test with script payloads; make links non-clickable or open with `rel="noopener noreferrer nofollow"` after a warning |
| M-7  | **Scam and phishing links in chat** (PRD FR-110)                                                                                     | Flag messages containing links, show a safety warning, rate-limit new conversations, let users report a message in one tap                                                                |
| M-8  | **Rate limiter is in memory**, and a wrong proxy setting makes every user share one IP or lets attackers fake theirs                 | Trust only the hosting proxy's address (`TRUST_PROXY`), test with spoofed `X-Forwarded-For`, move to a shared store before running more than one API instance                             |
| M-9  | **OTP guessing across many codes.** 5 attempts per code, but a fresh code can be requested                                           | Add a per-phone verification lockout across codes (for example 10 failed attempts per hour)                                                                                               |
| M-10 | **Account and phone enumeration** through registration or OTP responses                                                              | Keep identical OTP responses for known and unknown numbers; apply the same rule to email registration or rate-limit it hard                                                               |

### Low

| ID  | Finding                                                                                   | Recommended fix                                                                       |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| L-1 | Moderators see more personal data than their task needs                                   | Show masked contact details by default; log each unmasking                            |
| L-2 | Phone reveal can be scraped at scale                                                      | Keep the 10 per day limit, require a verified account, alert on unusual reveal volume |
| L-3 | Seed super-admin password remains in the environment after use                            | Remove the variables after seeding; force a password change on first login            |
| L-4 | Real data in development reachable through an MCP connection                              | Dev cluster with synthetic data only, read-only user (see MCP-SETUP.md)               |
| L-5 | Dependencies unchecked (Express 5, Next.js 16, pinned Vitest 3.2.7 from the setup report) | Run the audit in CI, review advisories before launch, do not ignore them silently     |
| L-6 | Staff reading chats is audited but not time-limited                                       | Require a linked report, expire access after resolution                               |

## 2. What the documents already get right

- Passwords as argon2id hashes; OTPs and tokens stored only hashed.
- httpOnly cookies, refresh rotation with reuse detection, CSRF header.
- Ownership checks in every query, with 404 for other people's resources.
- Neutral wording for blocked users; no phone, email or exact location in public responses.
- No secrets in the repository or browser; startup validation of environment variables.
- Audit logs for staff actions; no OTP or full phone number in logs.

## 3. Checks that need the real code

Secrets scan of the repository and history; dependency audit; authorization test against every route and role; CSP and security headers; cookie flags in a browser; upload tests (wrong type, oversized, GPS metadata); injection tests on search and filters (including NoSQL operators like `$ne`, `$gt`, `$regex` in query params); rate-limit tests including spoofed headers; WebSocket handshake tests; error responses and logs for leaks.

## 4. Suggested document edits (owner approval needed)

1. AUTH AU-5: make staff 2FA a launch requirement.
2. API: define WebSocket authentication and origin rules.
3. API `/uploads/sign`: per-user folder and identifier check.
4. API `/listings`: allowlist for `attr.<key>`, maximum filters, maximum `q` length.
5. AUTH: add the redirect rule and the cross-code OTP lockout.
6. DATABASE: state that location rounding happens when the listing is saved.
