# AllMart — DEPLOYMENT.md (classifieds, Phase 1)

**Version:** 0.1 draft
**Status:** Plan only. Nothing is built, deployed or verified. No code or accounts were available.
**Based on:** ARCHITECTURE.md Sections 12 and 16 (web on Vercel, API on Render, database on MongoDB Atlas), adapted for the classifieds design.

## 1. Decisions needing approval

| #    | Decision            | Proposed default                                                                                                                                                                                                       |
| ---- | ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DP-1 | Hosting             | Web on Vercel, API on one Render instance, MongoDB Atlas (paid tier with backups for production), Redis (managed, for OTP TTLs, rate limits, session denylist, short-lived caches)                                                                                                                                                                                                                                                                      |
| DP-2 | Chat WebSocket path | **Direct to the API on a subdomain** (for example `api.example.com`). Rewrites on the web host usually do not carry WebSocket connections, so the "same-origin proxy" from the old architecture will not work for chat |
| DP-3 | Cookie scope        | Cookies set for the parent domain so both `www` and `api` subdomains receive them; strict origin checks on the API                                                                                                     |
| DP-4 | API instances       | One in Phase 1 (in-memory rate limiter and in-process jobs)                                                                                                                                                            |
| DP-5 | Environments        | Local, staging, production, with separate databases, secrets and provider keys                                                                                                                                         |
| DP-6 | Region              | Mumbai for Atlas and the API if available                                                                                                                                                                              |

## 2. Environments

|              | Staging                           | Production                               |
| ------------ | --------------------------------- | ---------------------------------------- |
| Database     | Own Atlas project                 | Own Atlas project, paid tier, backups on |
| OTP provider | Test or dev stand-in              | Live SMS, DLT approved                   |
| Email        | Allowed test addresses only       | Verified sending domain                  |
| Images       | Own folder                        | Own folder                               |
| Data         | Synthetic and clearly marked demo | Real only                                |

Production never shares a database, secret or API key with another environment, and production data is never copied elsewhere.

## 3. Pre-deployment gates

- [ ] Lint, typecheck, unit and integration tests pass in CI
- [ ] Both apps build with production settings
- [ ] End-to-end suite passes on staging
- [ ] Dependency audit reviewed, no unresolved High or Critical advisories
- [ ] Secrets scan of the repository and history is clean
- [ ] Security review high items fixed (staff 2FA, WebSocket authentication, per-user image folders)
- [ ] Decisions C-1 to C-10 and AU-1 to AU-6 approved
- [ ] Production database user has read/write on the app database only
- [ ] A fresh backup exists before any production migration

## 4. Build and start

| App | Build                       | Start                                          | Health                                                           |
| --- | --------------------------- | ---------------------------------------------- | ---------------------------------------------------------------- |
| API | `npm run build -w apps/api` | Run migrations first, then the compiled server | `GET /api/v1/health` returns 200 only when the database responds |
| Web | `npm run build -w apps/web` | Managed by the host                            | Home page loads and its API calls succeed                        |

Command names follow the foundation's scripts and must be confirmed against the actual `package.json`.

## 5. Environment variables

Names only. Secrets go in the host's secret store, never in the repository or browser.

**API:** `NODE_ENV`, `PORT`, `MARKET`, `APP_BASE_URL`, `ALLOWED_ORIGINS`, `TRUST_PROXY`, `LOG_LEVEL`, `MONGODB_URI` (secret), `REDIS_URI` (secret), `MONGODB_MIGRATION_URI` (secret, deploy step only), `JWT_ACCESS_SECRET` (secret), `JWT_ACCESS_TTL_MIN`, `REFRESH_TTL_DAYS`, `COOKIE_DOMAIN`, `COOKIE_SECURE`, `OTP_HASH_SECRET` (secret), `SMS_PROVIDER`, `SMS_AUTH_KEY` (secret), `SMS_SENDER_ID`, `SMS_OTP_TEMPLATE_ID`, `SMS_DAILY_CAP`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (secret), `CLOUDINARY_UPLOAD_FOLDER`, `EMAIL_API_KEY` (secret), `EMAIL_FROM`, `SENTRY_DSN`, `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` (secrets, seed command only).

**Web:** `API_INTERNAL_URL`, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SENTRY_DSN`. No secret may use the `NEXT_PUBLIC_` prefix.

Production must refuse to start with `SMS_PROVIDER=dev`, a missing secret, or a malformed value.

## 6. Domain, HTTPS, CORS

- One public domain (`www`) for the web app and one API subdomain (DP-2). HTTPS enforced with HSTS; automatic certificates from the hosts.
- CORS: allow only the exact web origin(s) in `ALLOWED_ORIGINS`, with credentials. No wildcard.
- The WebSocket handshake checks the session cookie and the `Origin` header.
- CSP allows only the app, the image CDN and the API origin. Any new external origin needs approval.

## 7. Database and cache

1. Take a backup (or confirm the latest snapshot) before deploying.
2. Run migrations with the migration credential, as a deploy step before the API accepts traffic.
3. Migrations are ordered and idempotent: `001-users-auth` to `006-notifications-settings`.
4. Expand-then-contract only: no destructive change in the same release that stops using data.
5. Confirm the geospatial and text indexes exist after migration 003.
6. Seeds: run the super-admin seed once by explicit command; never run demo data in production.
7. Do not drop or reset any existing data. A rollback means redeploying the previous build, not restoring the database, unless data was damaged.
8. Redis is provisioned separately (managed service); the API connects via `REDIS_URI`. Redis data is ephemeral and rebuildable — no backup or migration needed for Redis itself.

## 8. External services to have ready

- MongoDB Atlas (paid tier, backups, access list limited to the API host)
- Redis (managed instance, access list limited to the API host)
- SMS provider with DLT registration approved (the slowest item; start early)
- Email provider with the sending domain verified (DNS records)
- Cloudinary account and upload folder
- Maps/geocoding provider (not yet chosen)
- Sentry project
- Uptime monitor on the health endpoint

## 9. Verification after deployment

| Check                  | Expected                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------- |
| Health endpoint        | 200, database up; 503 when the database is stopped on staging                       |
| HTTPS and redirects    | HTTP redirects to HTTPS; valid certificate                                          |
| Cookies                | httpOnly, Secure, correct domain                                                    |
| Sign-in by OTP         | Real SMS arrives within seconds on Jio, Airtel and Vi                               |
| Post an ad with photos | Moves to Pending Review; image strips location data                                 |
| Chat                   | Two accounts exchange messages over WebSocket; a third account cannot connect to it |
| Error page             | Unknown route returns the standard error body with no internals                     |
| Logs                   | Request IDs present; no OTP, token or full phone number                             |
| Alerts                 | A forced error reaches Sentry and the owner                                         |

## 10. Rollback

Redeploy the previous API and web builds. Because migrations are backwards compatible, the database normally stays as it is. Restore from backup only for data damage, and reconcile afterwards.

## 11. Manual steps for the owner

1. Create the Vercel, Render, Atlas (production), Sentry, Cloudinary, email and SMS accounts.
2. Complete DLT registration and verify the email domain.
3. Buy the domain and point DNS to the hosts.
4. Enter all secrets in the hosts' secret stores.
5. Approve the production deploy; promotion from staging is manual.
6. Create the first super admin by running the seed command and then remove the seed variables.
7. Publish legal pages: Terms, Privacy, Posting Rules, Safety, grievance officer details.
8. Sign off the go-live checklist.
