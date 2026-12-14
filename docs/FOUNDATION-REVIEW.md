# AllMart — FOUNDATION-REVIEW.md

**Date:** 13 December 2026
**Reviewed:** `allmart-foundation.tar.gz`, commit `1f0c343` ("chore: initialize monorepo foundation")
**Method:** reading every source file, plus the offline checks listed in Section 2. **No code was changed.**

## 1. Summary

The foundation is a clean, small, well-structured base: strict TypeScript, a standard error contract, request IDs, redacted logging, env validation that never echoes values, and a token-based design system. It has **no features** yet (only a health check). I found no security problem in what exists and no secrets.

**Lint, typecheck, tests and the build were NOT run.** The repo has no `node_modules` and package installs are disabled for your account, so the "30 tests pass" claim in the setup report is unverified by me.

The biggest issue is not in the code: **the repo contains a third product definition** (Section 3). It must be settled before any feature work.

## 2. What I verified, and how

| Check                                                                                   | Result                                                                                                                                                | How                                               |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Secret-like strings (keys, connection strings, private keys, passwords) outside `docs/` | None found                                                                                                                                            | Pattern scan of all files                         |
| Dependency sources                                                                      | Clean: 633 packages, all from `registry.npmjs.org`, every one with an integrity hash; no git, http or file sources                                    | Parsed `package-lock.json`                        |
| Formatting                                                                              | Passes for `apps/`, `packages/shared/src`, `README.md`, `package.json`                                                                                | Prettier with the repo's own config               |
| INR formatting tests                                                                    | Expected strings (`₹1,23,456.00`, `₹499`) match this Node's output                                                                                    | Ran the same `Intl` calls                         |
| Build output in git                                                                     | Not tracked (the archive just includes ignored `dist/` and a `tsbuildinfo` file)                                                                      | `git ls-files`                                    |
| Design token contrast (WCAG AA)                                                         | 20 of 21 pairs pass; 1 fails (finding L-1)                                                                                                            | Computed ratios for every pair the components use |
| Bundled docs vs the ones you sent                                                       | `ARCHITECTURE`, `DATABASE`, `API`, `AGENTS` identical; `DESIGN` and `IMPLEMENTATION_PLAN` are **newer in the repo**; `PRD.md` is a different document | File comparison                                   |

**Not verified:** ESLint, TypeScript typecheck, Vitest, `next build`, `npm audit`, running the servers, and how any screen renders. All need installed packages or network access.

## 3. Blocker: three different products in one repo

|     | PRD                                    | What it describes                                                                                                                          |
| --- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| A   | The PRD you attached (OLX-style)       | **Classifieds:** listings, chat, offers, moderation. No cart or in-app item payment                                                        |
| B   | `docs/PRD.md` in the repo (v1.0 draft) | **Marketplace with in-app payment:** Razorpay Route split payments, commission, one-seller cart, seller KYC. **Explicitly no chat** (M-11) |
| C   | `docs/PRD_SINGLE_STORE.md`             | **Single store:** admin-only products, cart, checkout, GST invoices                                                                        |

`DESIGN`, `ARCHITECTURE`, `DATABASE`, `API`, `AGENTS` and the implementation plan are all written for **C**. The setup report (7 December) says they must be regenerated from **B**. My earlier classifieds drafts (`DATABASE-classifieds.md`, `API-classifieds.md`, `AUTH`, `SECURITY-REVIEW`, and so on) are for **A**.

A and B conflict directly: A requires chat, B forbids it. File dates suggest B may be the newer direction, but I can't tell from the files, so my earlier "Both, classifieds first" assumption is now on weaker ground.

**Good news:** the foundation code is product-neutral. Whichever product you choose, the health check, error contract, money and pagination helpers, env validation and UI primitives are reusable. Only the domain error codes and the documents change.

## 4. Findings

### Medium

| ID  | Finding                                                                                                                                                                                                                                                                                                                                                                                                                                | Proposed fix                                                                                                                                          |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| M-1 | **Some client errors become 500s.** `error-handler.ts` recognises only two body-parser errors (too large, bad JSON). Others it can raise, such as unsupported charset or encoding (415) and an aborted request (400), fall into the generic branch: reported as `INTERNAL_ERROR` and logged at error level, which would also trigger server-error alerts. _(From reading the code and body-parser's documented error types; not run.)_ | Map other 4xx parser errors to `UNSUPPORTED_MEDIA_TYPE` (that code exists but is never used) or `VALIDATION_FAILED`, log at warn level, and add tests |
| M-2 | **Disabled buttons may render wrongly.** `cn()` only joins strings and does not resolve Tailwind conflicts. A disabled primary button carries both `bg-primary text-on-primary` and `bg-subtle text-disabled`; which wins depends on generated CSS order, not on class order. White text on the light disabled background would be unreadable. _(Unverified: I couldn't render it.)_                                                   | Render a disabled primary button once. If wrong, apply colour classes per state instead of stacking them, and add a component test                    |

### Low

| ID   | Finding                                                                                                                                                                                                                                  | Proposed fix                                                                                                                                  |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| L-1  | **Design token fails contrast:** `deal` (#b45309) on `deal-subtle` (#fdf0e1) is **4.48:1**; AA needs 4.5:1. It affects the future discount badge                                                                                         | Darken `deal` to about #ae5008 (4.74:1 on the subtle background, 5.32:1 on white). DESIGN.md is owner-controlled, so this needs your approval |
| L-2  | **`api-client`:** a 200 response with a non-JSON body throws a raw `SyntaxError` instead of an `ApiError`, so the UI can't map it. `undefined as T` and `response.json() as T` have no explanatory comment, which AGENTS.md 8.2 requires | Wrap the parse, return `UNKNOWN_ERROR`, add a test, add the comments                                                                          |
| L-3  | **Pagination schema** uses `z.object` (silently drops unknown fields) although the API rule is to reject them; `page` has no upper bound, so a huge page number becomes a huge database skip                                             | Use `z.strictObject` for request schemas; cap `page`                                                                                          |
| L-4  | **Env URLs:** `z.url()` accepts non-http schemes for `APP_BASE_URL` and the web URLs                                                                                                                                                     | Restrict to http and https, and require https in production                                                                                   |
| L-5  | **Log redaction** lists `req.headers.*` paths, but the request logger logs flat fields, so those rules protect nothing yet, and `*.token` only matches one level deep. No test covers redaction                                          | Add a redaction test once real objects are logged                                                                                             |
| L-6  | **Process safety:** no handlers for `unhandledRejection` and `uncaughtException`, and aborted requests are never logged (the logger listens for `finish` only)                                                                           | Log and exit cleanly; also listen for `close`                                                                                                 |
| L-7  | **Headings:** the 404, error and empty states use an `h2` or no heading at all, but DESIGN.md requires one `h1` per page                                                                                                                 | Let those pages render an `h1`                                                                                                                |
| L-8  | **Web security headers** are only `nosniff`, referrer policy and frame deny. CSP, HSTS and Permissions-Policy are missing. They're planned, but CSP with Next.js needs a nonce setup                                                     | Decide the CSP approach early, not in the last phase                                                                                          |
| L-9  | **CI:** actions are pinned to tags, not commit SHAs; no job timeout or concurrency cancel. Secret scanning is a repo setting I can't see                                                                                                 | Pin by SHA; add a timeout; confirm secret scanning is on                                                                                      |
| L-10 | **Proxy rewrite** breaks on a trailing slash in `API_INTERNAL_URL`                                                                                                                                                                       | Normalise the URL                                                                                                                             |
| L-11 | **Stale-build risk:** API and web tests load `@allmart/shared` from its built `dist/`. Running one workspace's tests alone after editing shared source tests old code                                                                    | Document it, or alias to source in test config                                                                                                |
| L-12 | **Health is liveness only** (always "ok"), while the deployment and monitoring plans assume it reflects database state                                                                                                                   | Expected until plan task 1.5; keep the docs consistent                                                                                        |

## 5. Test coverage today

Present: error contract, money, pagination, env validation (API and web), API client behaviour (retry rules, error mapping), health endpoint, error handler (including operator-shaped input rejection).

Missing, with their planned phase: helmet headers, redaction, rate limits (1.4), database and migrations (1.5, 1.6), any component test (2.4), accessibility checks (2.7), CSRF and sessions (Phase 3).

## 6. Recommended next steps

1. **Decide the product** (Section 3). Everything else depends on it.
2. **Allow package installs** and start a new chat with this repo, so lint, typecheck, tests and the build can actually run.
3. Apply M-1, M-2, L-2 to L-4 and L-6 as one small, tested change (all fit within AGENTS.md's size limits). L-1 and L-8 need your approval first because they touch the design and security documents.
4. Regenerate the documents for the chosen product, starting from the repo's newer `DESIGN` and `IMPLEMENTATION_PLAN`, not from older copies.
5. Then start the planned Phase 1: database connection, migration runner, rate limits and a health check that reports the database.
