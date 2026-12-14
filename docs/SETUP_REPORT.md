# AllMart — Setup Report

**Commit:** `1f0c343` · `chore: initialize monorepo foundation`
**Archive:** `allmart-foundation.tar.gz` (no `node_modules`, no real `.env` files)

## Status

The foundation runs. Lint, typecheck, 30 tests and the production build all pass. The API and web app start, and the health check works directly and through the web proxy. No marketplace features are built yet.

## What was created

| Area     | Contents                                                                                                                                                                                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo | npm workspaces: `apps/api`, `apps/web`, `packages/shared`                                                                                                                                                           |
| Shared   | Error codes and standard error body, pagination, money in paise, INR formatting with Indian digit grouping, market config (`IN`)                                                                                    |
| API      | Express 5, request IDs, redacted pino logs, helmet headers, JSON body limit, central error handler, `GET /api/v1/health`, startup config validation                                                                 |
| Web      | Next.js 16 App Router, Tailwind 4 with DESIGN.md tokens, Noto Sans, base UI (Button, Input, Alert, Skeleton, EmptyState), header, footer, skip link, root loading/error/404 pages, typed API client, `/api/*` proxy |
| Tooling  | ESLint (typescript-eslint strict, Next rules), Prettier, strict TypeScript, Vitest, GitHub Actions CI with dependency audit, PR template                                                                            |
| Docs     | `docs/` holds the project documents; `AGENTS.md` at the root; `README.md`                                                                                                                                           |

## Commands

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm run dev:api     # http://localhost:4000/api/v1/health
npm run dev:web     # http://localhost:3000
npm run check       # format, lint, typecheck, test, build
```

## Verified

- `npm run check` passes.
- `GET /api/v1/health` returns `{"status":"ok"}` directly and through the web proxy.
- An unknown route returns the standard `NOT_FOUND` body.
- The API started with no environment variables exits with a message naming the variables, with no values echoed.
- A scan for secret-like literals found none.

## Deviations from the documents

| Item       | Document says        | Used      | Reason                                                                                                           |
| ---------- | -------------------- | --------- | ---------------------------------------------------------------------------------------------------------------- |
| Vitest     | Current 4.x          | 3.2.7     | Vitest 4 install failed with an npm resolution error in this environment                                         |
| TypeScript | Not pinned           | 5.9.x     | `typescript-eslint` supports TypeScript below 6.1                                                                |
| Docs       | Single-store product | Unchanged | DESIGN, ARCHITECTURE, DATABASE, API, AGENTS and IMPLEMENTATION_PLAN must be regenerated from the marketplace PRD |

## Decisions needed

1. **Payment model:** Razorpay Route for split payments to sellers, which needs seller KYC and marketplace approval from Razorpay. Not yet confirmed.
2. **Vitest version:** keep 3.x, or retry 4.x.
3. **Marketplace PRD defaults:** approve or change M-1 to M-14 in `PRD.md` Section 1, especially the commission percentage (M-5) and the single-seller cart (M-2).

## Next step

After the PRD is approved, regenerate the other documents in this order: DESIGN, ARCHITECTURE, DATABASE, API, AGENTS, IMPLEMENTATION_PLAN.
