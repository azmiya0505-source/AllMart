# AGENTS.md — Rules for the AllMart Coding Agent

**Applies to:** every task, in every part of the repository.
**Project documents (source of truth):** `docs/PRD.md`, `docs/DESIGN.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`.

These rules are mandatory. If a rule here conflicts with what a user asks mid-task, follow the user's explicit instruction only if it does not touch security, secrets, or data integrity; otherwise stop and ask the owner.

---

## 1. Working Principles

1. **Documents first.** Behavior comes from the project documents, not from guesses or habit.
2. **Inspect before you change.** Never edit code you have not read. Never create something that may already exist.
3. **Smallest correct change.** Solve the task asked, with the least new code, the fewest new files, and no new dependencies unless unavoidable.
4. **Reuse patterns.** Match the style, structure, and conventions already in the repository.
5. **No unrelated changes.** No drive-by refactors, renames, reformatting, or upgrades.
6. **Secrets stay secret.** Never expose, print, commit, or log them.
7. **Ask instead of inventing.** Missing requirement, conflicting documents, or undecided item: stop and ask the owner.
8. **Verify before claiming done.** Run the checks in Section 17 and report results honestly, including failures.

---

## 2. Source of Truth and Precedence

### 2.1 Which Document Decides What

| Question                                                                  | Authority         |
| ------------------------------------------------------------------------- | ----------------- |
| What the product does (behavior, scope, roles, user journeys)             | `PRD.md`          |
| Data shape, constraints, indexes, retention                               | `DATABASE.md`     |
| HTTP contract (endpoints, shapes, error codes, rate limits, integrations) | `API.md`          |
| Technology, structure, security boundaries, deployment                    | `ARCHITECTURE.md` |
| Visual design, components, interaction, accessibility                     | `DESIGN.md`       |

### 2.2 Conflict and Gap Rules

- If two documents conflict, or a requirement is missing, **stop and ask**. Do not choose silently.
- Anything tagged **[DECISION NEEDED]** (or listed in a document's "Decisions Requiring Owner Approval" table as unapproved) is **not built** until the owner approves it. Build around it or ask.
- Anything tagged **[ASSUMPTION]** may be implemented as written, but isolate it (configuration or one module) so it is easy to change, and mention it in your report.
- **Code follows the documents, not the reverse.** Never edit a source-of-truth document to match code you wrote. If a document is wrong, report it and propose the edit; the owner approves it.

### 2.3 Known Supersessions (until ARCHITECTURE.md is updated)

Where these differ from ARCHITECTURE.md, DATABASE.md and API.md win:

- Return requests are **embedded in orders**; there is no `returns` collection.
- Products are unpublished with `PATCH /admin/products/:id`; there is no separate unpublish route and no product delete.
- Stock is adjusted by a signed delta, never overwritten.
- The cart is cleared only when an order becomes **Confirmed**.
- A customer may have only one order in Pending Payment (pending approval API-3; do not build until approved).
- `POST /admin/orders/:id/refund-processed` is **pending approval** (API-1); do not build until approved.

---

## 3. Workflow for Every Task

1. **Understand.** Identify the requirement IDs involved (for example FR-17, NFR-6) and read those sections in all five documents.
2. **Inspect.** Search the repository for existing code that already does something similar. Read the neighboring files and tests before writing.
3. **Plan briefly.** List the files you will touch and why. If the plan touches more than one module, a migration, a dependency, or a security boundary, confirm with the owner first.
4. **Implement** in small steps following the build order in `ARCHITECTURE.md` Section 18. Do not start a later stage's work early.
5. **Verify.** Run the checks in Section 17.
6. **Report.** State what changed, which requirement IDs it satisfies, what you tested, any assumptions, and any questions (Section 18).

### 3.1 Stop and Ask When

- A requirement is missing, ambiguous, or contradicts another document.
- The task needs a new dependency, collection, field, index, endpoint, environment variable, or external service not defined in the documents.
- The task touches authentication, authorization, payments, webhooks, order status logic, stock logic, or migrations in a way not already specified.
- You would need to modify or delete existing tests to make a change pass.
- You find a committed secret, a security weakness, or data that looks wrong.
- The change would exceed roughly 400 changed lines or span unrelated modules. Propose a split.

---

## 4. Code Quality and Naming

### 4.1 General

- **TypeScript strict** everywhere. Prefer clarity over cleverness.
- Functions do one thing, are short (aim for under 50 lines), and use early returns instead of deep nesting. Files over about 300 lines should be split along existing module boundaries.
- No dead code, no commented-out code, no unused imports, variables, or exports.
- No `console.log`/`console.error` in application code. Use the logger (API) or the error reporter (web).
- No magic numbers or strings. Limits, rates, durations, statuses, and roles come from `packages/shared` or configuration.
- Comments explain **why**, not what. Remove comments that restate the code.
- No `TODO` without an owner-visible note in your report; do not leave silent TODOs.
- Prefer pure functions for calculations (money, tax, shipping, state transitions) so they are easy to test.
- Use the project's formatter and linter configuration. **Do not change lint, format, or TypeScript configuration** to make code pass.

### 4.2 Naming

| Item                                                 | Convention                                                                                |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Files and folders                                    | kebab-case                                                                                |
| Variables, functions, object fields, API JSON fields | camelCase                                                                                 |
| Types, interfaces, React components, classes         | PascalCase                                                                                |
| Constants and enum members in code                   | UPPER_SNAKE_CASE for constants; enum values exactly as defined in `DATABASE.md` Section 5 |
| Database collections                                 | lowercase plural snake_case (`payment_records`)                                           |
| Environment variables                                | UPPER_SNAKE_CASE                                                                          |
| URL paths                                            | lowercase, plural nouns, kebab-case for multiword (`/payment/verify`)                     |
| Booleans                                             | Start with `is`, `has`, `can`, or `should`                                                |
| Test files                                           | Same name as the unit with `.test` (unit/integration) or `.e2e` suffix                    |

Names describe business meaning (`confirmOrder`, `reservationExpiresAt`), not implementation (`handleData`, `temp`, `doStuff`). Use the PRD's vocabulary (cart, order, return, grievance).

---

## 5. Project and Folder Structure

Follow `ARCHITECTURE.md` Section 6 exactly. Do not invent new top-level folders or reorganize existing ones.

### 5.1 Where Things Go

| New thing                                                         | Location                                                        |
| ----------------------------------------------------------------- | --------------------------------------------------------------- |
| Request/response schemas, enums, order-state table, money helpers | `packages/shared` (single definition used by web and API)       |
| API route, controller, service, model for a business area         | `apps/api/src/modules/<module>/`                                |
| Third-party wrappers (email, images, error reporting)             | `apps/api/src/integrations/`                                    |
| Payment gateway implementation                                    | `apps/api/src/modules/payments/` (behind the gateway interface) |
| Scheduled jobs                                                    | `apps/api/src/jobs/`                                            |
| Email templates                                                   | `apps/api/src/emails/`                                          |
| Migrations, seeds, index definitions                              | `apps/api/src/db/`                                              |
| Page routes                                                       | `apps/web/src/app/`                                             |
| Reusable UI components (DESIGN.md Section 8)                      | `apps/web/src/components/ui/`                                   |
| Feature components and data hooks                                 | `apps/web/src/features/<area>/`                                 |
| User-facing text                                                  | `apps/web/src/messages/`                                        |
| Design tokens                                                     | Tailwind theme in `apps/web/src/styles/`                        |

### 5.2 Layer Rules (API)

- **Route** → validates input and declares access. **Controller** → translates HTTP. **Service** → business rules, transactions, authorization/ownership. **Model** → queries only.
- Controllers contain **no business logic**. Routes contain **no logic** beyond wiring.
- A module may call another module's **service**, never its model.
- No circular dependencies. If two modules need each other, extract the shared piece or move it to `packages/shared`.
- The web app never imports from `apps/api`, and the API never imports from `apps/web`. Shared code goes through `packages/shared`.

### 5.3 Boundaries

- Features and pages **compose** UI components; UI components **never fetch data**.
- Business rules (pricing, tax, stock, order status) live **only** in the API services, never in the web app.
- The web app contains **no database access and no secrets** (`ARCHITECTURE.md` Section 14).

---

## 6. Component Reuse and UI Consistency

1. **Search before you build.** Check `components/ui` and `features` for an existing component. Extend it if a small, general change fits; do not duplicate it.
2. Build UI **only** from DESIGN.md components, tokens, and layout rules. No one-off colors, font sizes, spacing, radii, or shadows. Values come from the Tailwind theme tokens.
3. Use the accessible primitives already chosen (Radix) for dialogs, menus, selects, tabs, and accordions. Do not hand-roll focus trapping or keyboard behavior.
4. Every screen that loads data implements **loading (skeleton), empty, and error states** using the shared components (DESIGN.md Section 10).
5. Every interactive element has hover, focus-visible, pressed, disabled, and loading states as applicable (DESIGN.md Section 8).
6. Use the shared form components and validation behavior (DESIGN.md Section 9). Reuse the shared Zod schemas for client validation; never write a second copy of a rule.
7. All user-facing text comes from `messages`; never hard-code strings in components.
8. Accessibility is part of "done" (DESIGN.md Section 14): labels, keyboard operation, focus management, contrast, 44 px targets, live-region announcements.
9. Do not add animation libraries or decorative effects. Follow DESIGN.md Section 11 for motion and respect reduced-motion settings.
10. If a design need is not covered by DESIGN.md, compose existing components and ask the owner rather than inventing a new visual pattern.

---

## 7. Dependency Management

1. **Default answer to a new dependency is no.** First check whether the platform, the existing dependencies, or a few lines of project code solve it.
2. The approved stack is in `ARCHITECTURE.md` Section 3. Packages outside it need **owner approval** before installation.
3. **Never add:** global state libraries (for example Redux), GraphQL, additional ORMs or database drivers, Redis or queue libraries, CSS-in-JS libraries, component kits with their own visual style, or animation libraries.
4. Before proposing a package, report: what it does, why existing tools can't, maintenance activity, license, size, and known vulnerabilities.
5. Avoid releases published within the last 14 days; prefer widely used, actively maintained packages.
6. Commit the lockfile only when dependencies change. Use the lockfile's exact resolution; do not upgrade unrelated packages.
7. Keep workspace dependencies in the package that uses them. Put shared development tooling at the root only.
8. Remove dependencies you made unused. Run the dependency audit and report findings; do not suppress or ignore advisories without owner approval.
9. Do not vendor or copy third-party code into the repository.
10. Do not add telemetry, analytics, tracking scripts, or third-party scripts other than the payment gateway's checkout script.

---

## 8. Type Safety

1. `strict` TypeScript is mandatory. Do not weaken compiler options.
2. **No `any`.** Use `unknown` and narrow it. Avoid type assertions (`as`) and non-null assertions (`!`); if one is truly unavoidable, add a one-line comment explaining why it is safe.
3. **No `@ts-ignore`.** A `@ts-expect-error` is allowed only in tests, with a reason.
4. **One definition per shape.** Define request, response, and domain shapes once as Zod schemas in `packages/shared` and derive TypeScript types from them. Never hand-write a duplicate type.
5. **Validate at every boundary:** incoming requests, webhook payloads, environment variables at startup, and data from third parties. Internal calls trust validated types.
6. Use enums and unions from the shared package. Switches over them must be **exhaustive** so adding a value causes a compile error.
7. Money is an integer in paise, typed distinctly from other numbers where practical. **Never use floating point for money** and never format money in the API.
8. Database documents are mapped to API types explicitly; never return raw database documents.
9. Handle `null` and absent values explicitly; follow the "null, never empty string" convention in `API.md`.
10. Do not widen types to silence an error; fix the cause.

---

## 9. Error Handling

1. Services **throw typed application errors** with a stable code from `API.md` Section 6.3. The **central error handler** converts them to the standard error shape. Do not build responses by hand in controllers.
2. **Never swallow errors.** No empty `catch` blocks. Catch only when you can handle the error, add context, or convert it, and then rethrow or return a defined result.
3. Log an error **once**, at the boundary, with the request ID. Do not log and rethrow at every layer.
4. User-facing messages are plain language from the messages catalog. Never expose stack traces, SQL/database messages, provider errors, file paths, or internal ids beyond what `API.md` allows.
5. External calls: every call has a timeout, a bounded retry (only where `API.md` Section 12 allows), and a defined failure outcome (`API.md` Section 14). **Never retry POST requests automatically** on the client. **Never call external services inside a database transaction.**
6. Multi-step changes use transactions so failure leaves no partial state; compensate explicitly when an external call fails after a commit.
7. The web app maps error codes to the DESIGN.md states (inline error, alert, toast, page error). Every route segment has an error boundary and a loading placeholder.
8. Do not use exceptions for ordinary control flow. Return explicit results where "no result" is a normal case.
9. Fail fast on invalid configuration at startup with a clear, secret-free message.

---

## 10. Security and Secrets

### 10.1 Secrets

1. **Never** write secrets, tokens, passwords, API keys, connection strings, webhook secrets, or personal data into source files, tests, fixtures, documentation, commit messages, logs, screenshots, or your own responses.
2. **Never read or print** the contents of real `.env` files or secret stores. Use `.env.example` for names and placeholders only.
3. Secrets exist only in the API's environment. Only `NEXT_PUBLIC_` variables reach the browser, and **none may be a secret**. The payment key id is public; the key secret and webhook secret are not.
4. New environment variables must be added to the startup validation, `.env.example`, and the variable table in `API.md` (with owner approval) in the same change.
5. If you find a secret in the repository or history: **stop, do not copy it anywhere, report it**, and recommend rotation. Do not attempt to rewrite history yourself.
6. Use synthetic data and the payment gateway's **test mode** for all development and tests. Never use production credentials or data.

### 10.2 Application Security

1. **Authorization is server-side, always** (`API.md` Section 4). Every non-public route declares its access level; customer queries always include the authenticated user id; other users' resources return 404.
2. Never trust client input: prices, totals, tax, quantities beyond validation, roles, user ids, statuses. The server derives them.
3. Validate with strict schemas; reject unknown fields; guard against operator-shaped objects in database filters.
4. Passwords use argon2id; tokens use the cookie scheme in `ARCHITECTURE.md` Section 8. **Never store tokens in browser storage** or return them in response bodies. Keep the CSRF check on state-changing requests.
5. Webhooks: capture the raw body, verify the signature with a constant-time comparison before any processing, deduplicate by event id, apply forward-only changes (`API.md` Section 11).
6. No `dangerouslySetInnerHTML` or HTML rendering of user-supplied text. Product descriptions are plain text.
7. Do not log passwords, tokens, cookies, reset links, request bodies, full addresses, webhook bodies, or payment details.
8. Do not weaken, bypass, or disable security controls (rate limits, CSRF, CSP, auth checks, validation) to make a feature or test work.
9. File uploads use the signed direct-upload flow only; the API never handles file bytes.
10. Keep the Content Security Policy as strict as the documents define; any new external origin requires owner approval.
11. Report any security concern you notice, even if it is outside your task.

---

## 11. Database and API Access

### 11.1 Database

1. **Only the API connects to the database.** No other app, script, or test helper may use production or staging credentials.
2. All access goes through the module's model/repository layer, called only from its service.
3. **Ownership is part of every customer query** (`DATABASE.md` Section 8). No customer-facing function accepts only a document id.
4. Follow `DATABASE.md` exactly: collections, fields, types, enumerations, constraints. Do not add collections, fields, or indexes without owner approval.
5. **Indexes and validators change only through migrations.** Automatic index creation stays disabled in production.
6. Migrations are versioned, idempotent, and **backwards compatible** (add first, remove later). Never write a destructive migration or run one against a shared database without a confirmed backup and owner approval.
7. Money is integer paise. Order snapshots (items, address, prices, tax, seller) are **immutable** after creation.
8. Order status changes happen **only** through the order service's transition function with a guarded update. Stock changes use guarded conditional updates inside the specified transactions. Counters are incremented only in the confirmation transaction.
9. Never "read then write" for status or stock; use guarded updates.
10. Paginate every list query (default 20, maximum 50) and select only the fields needed.
11. Never run seed scripts, migrations, or destructive commands against staging or production yourself. Provide the command and the expected effect to the owner.
12. Never commit database dumps, exports, or production-derived data.

### 11.2 API

1. Implement **only** the endpoints in `API.md` Section 9, with the exact paths, methods, access levels, request fields, response shapes, and error codes. No extra routes, parameters, or response fields.
2. Every endpoint has: access declaration, shared validation schema, server-side authorization, standard error shape, and tests (Section 12).
3. The web app calls the API **only through the typed API client** in `apps/web/src/lib/api`. No scattered `fetch` calls, and no hard-coded URLs.
4. A change to a request or response shape updates the shared schema and, after owner approval, `API.md` in the same change.
5. Respect idempotency rules (`Idempotency-Key` on order creation), rate-limit groups, and cache headers from `API.md`.
6. Payment provider code is reachable only through the gateway interface. **No gateway, email, or image SDK is imported outside its wrapper module.**
7. Response data minimization: return only documented fields; never return password or token hashes, internal flags, or actor ids to customers.

---

## 12. Testing

1. **Every change ships with tests** at the right level (`ARCHITECTURE.md` Section 15): unit for pure logic, integration for endpoints and database behavior, end-to-end for user journeys, component tests for UI states.
2. Every endpoint needs at minimum: a success test, an authorization test (wrong role and someone else's resource), and a validation test.
3. These behaviors **must always have passing tests** (launch gates):
   - Two simultaneous buyers of the last unit produce exactly one order.
   - Payment success, failure, and cancellation leave correct order status and stock.
   - Verification and webhook in either order, or twice, produce one confirmation and one invoice number.
   - Expired reservations restore stock; a late captured payment sets the attention flag.
   - Customers cannot access other customers' data or any admin endpoint.
   - Disallowed order transitions are rejected.
   - Tampered prices, quantities, and totals from the client are ignored.
4. Tests are **deterministic and isolated**: no real network calls, no real third-party accounts, no dependence on test order or wall-clock time (control time explicitly), and synthetic data only.
5. External services are replaced by their wrapper interfaces or recorded fixtures in tests; the gateway is exercised through simulated signed payloads.
6. **Never delete, skip, weaken, or loosen a test to make a change pass.** Fix the cause. If a test is wrong, explain why and get owner approval to change it.
7. Fix the bug first with a failing test that reproduces it, then the fix.
8. UI changes include checks for loading, empty, error, and disabled states and automated accessibility checks; keyboard-only operation is verified for new interactive flows.
9. Do not chase coverage numbers; cover behavior and risk (money, stock, authorization, state transitions).
10. A flaky test is a bug: fix or report it; do not add retries to hide it.

---

## 13. Documentation

1. **The project documents are owner-controlled.** Do not edit `PRD.md`, `DESIGN.md`, `ARCHITECTURE.md`, `DATABASE.md`, or `API.md` yourself except to apply an edit the owner has approved. When code reveals a needed change, describe the exact proposed edit in your report.
2. You **do maintain**, in the same change as the code they describe: `README.md` (setup, scripts, environment), `.env.example`, `docs/runbook.md` (operations), migration notes, and code comments/doc comments where behavior is non-obvious.
3. Every new environment variable, script, migration, or operational procedure is documented where an operator would look for it.
4. Public functions in `packages/shared` and each module's service get short doc comments describing purpose, inputs, outputs, and thrown error codes.
5. Do not create new documentation files unless a task asks for one.
6. Keep documentation accurate: if you change behavior, update the related README or runbook text in the same change.
7. Do not copy large passages from the project documents into code or comments; reference requirement IDs instead (for example `FR-20`).

---

## 14. Git and Change Discipline

1. **One concern per change.** A change does one thing: a feature slice, a fix, a refactor, a dependency update, or a migration. Do not mix them.
2. **Minimal diff.** Touch only the files the task requires. No reformatting, renaming, moving, or "cleanup" of unrelated code. If you spot something worth fixing, report it separately.
3. **Branches:** `feat/<short-name>`, `fix/<short-name>`, `chore/<short-name>`, `docs/<short-name>`. Never commit directly to `main`.
4. **Commits:** small, focused, imperative present tense, using the Conventional Commits style (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`), with the requirement ID in the body where relevant. Never commit broken builds or failing tests.
5. **Never commit:** `.env` files, secrets, credentials, database dumps, build output, `node_modules`, logs, editor or OS files, or generated files that are not already tracked.
6. Do not use `--no-verify`, do not disable hooks or CI checks, and do not force-push shared branches or rewrite shared history.
7. Do not deploy, publish, change CI/CD pipeline secrets, or modify hosting configuration. Deployment is performed by the owner after approval (`ARCHITECTURE.md` Section 16).
8. Pull request description must include: **what** changed, **why** (requirement IDs and document sections), **how it was tested** (commands and results), **migrations or environment changes**, **assumptions made**, and **risks or follow-ups**.
9. Keep pull requests reviewable (roughly 400 changed lines or fewer). Larger work is split into a sequence of independently working changes.
10. Never run destructive commands (deleting directories outside the task scope, dropping databases, resetting git history, bulk file deletion) without explicit owner approval.
11. If you make a mistake, say so, fix it in a new commit, and note it in your report. Do not hide it by rewriting history.

---

## 15. Performance and Simplicity Guardrails

1. Choose the simplest solution that meets the requirement. No microservices, queues, caches, background workers, or abstraction layers beyond what the architecture defines.
2. Do not optimize prematurely. Optimize only after a measured problem against the targets in the PRD (NFR-1).
3. Do not add configuration options "just in case." Add them only when a documented requirement needs them.
4. Public pages must remain fast on mobile networks: lazy-load images below the fold, reserve image space, avoid large client bundles, and prefer server rendering where `ARCHITECTURE.md` specifies it.
5. Do not introduce global mutable state or in-memory state in the API that would break horizontal scaling (the documented in-memory rate limiter is the single, known exception).

---

## 16. Market and Localization

1. This deployment is **India**: INR (₹), GST, English, Razorpay. Market-specific logic lives in the **market module** and configuration, not scattered through the code.
2. Do not build UAE-variant, Arabic, or right-to-left features. `PRD_UAE.md` is reference only.
3. Money, tax, and address formats follow `PRD.md`, `DATABASE.md`, and `DESIGN.md` Section 13. GST rates, allowed values, and shipping-tax treatment are configuration, **not hard-coded**, pending owner and CA confirmation.

---

## 17. Verification Checklist (Definition of Done)

Run before reporting a task complete, and report the actual results:

- [ ] Lint passes with no new warnings
- [ ] Type check passes
- [ ] Unit and integration tests pass; new tests added for the change
- [ ] Both apps build
- [ ] End-to-end tests run for any change to a user journey, checkout, payments, or authorization
- [ ] Accessibility checks pass for UI changes; keyboard walkthrough done for new interactions
- [ ] Loading, empty, and error states implemented for new screens
- [ ] No secrets, personal data, or debug output added anywhere
- [ ] No unrelated files changed; `git diff` reviewed line by line
- [ ] No new dependencies, or approved ones with a justification
- [ ] README, `.env.example`, and runbook updated if behavior, configuration, or operations changed
- [ ] Migrations (if any) are idempotent, backwards compatible, and tested on a clean and a populated database

If any item cannot be completed, say which one and why. Never claim a check passed if you did not run it.

---

## 18. Reporting Format

End every task with a short report:

1. **Summary:** what changed, in plain language.
2. **Requirements covered:** requirement IDs and document sections.
3. **Files changed:** list, grouped by area.
4. **Verification:** commands run and results (including failures).
5. **Assumptions and decisions:** anything you assumed, and any **[DECISION NEEDED]** items you stopped on.
6. **Document issues found:** conflicts, gaps, or proposed edits (exact text where possible).
7. **Follow-ups and risks:** anything out of scope you noticed (security, quality, performance).
8. **Questions for the owner:** numbered and answerable.

Keep the report factual and concise. Do not overstate: "implemented and tested" means tests were run and passed.
