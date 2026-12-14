# AllMart — LAUNCH-READINESS.md (classifieds, Phase 1)

**Date:** 13 December 2026
**Verdict: NOT READY**

**Basis:** Document review only. No application code was available, nothing is deployed, and no test was run by me. The foundation described in the setup report (lint, typecheck, 30 tests and a build passing) was not seen or verified. By that report it contains only the health check, error handling and base UI.

## 1. Blockers

| #   | Blocker                                                                                                                                                  | Why it blocks launch                        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| B-1 | No application features exist: no sign-in, listings, search, chat, offers, moderation or admin                                                           | None of the PRD launch journeys can work    |
| B-2 | Documents conflict: PRD and the classifieds drafts describe classifieds; DESIGN, ARCHITECTURE, AGENTS and the implementation plan still describe a store | The team could build the wrong product      |
| B-3 | Unapproved decisions: C-1 to C-10, AU-1 to AU-6, SMS-1 to SMS-4, DP-1 to DP-6                                                                            | Work is gated on them                       |
| B-4 | SMS delivery not ready: no DLT registration, provider or sender ID                                                                                       | Phone OTP is the primary login              |
| B-5 | No deployment, production database, domain or HTTPS; WebSocket and cookie setup undecided                                                                | Nothing is live                             |
| B-6 | No monitoring, no backups, no restore test                                                                                                               | Failures could not be detected or recovered |

## 2. High-risk design issues (from SECURITY-REVIEW-classifieds.md)

| ID  | Issue                                                       |
| --- | ----------------------------------------------------------- |
| H-1 | Staff accounts have no two-factor authentication            |
| H-2 | Chat WebSocket authentication and origin checks not defined |
| H-3 | Image identifiers not tied to the uploading user            |

Medium risks still open: photo GPS metadata, seller location triangulation, unchecked filter keys, open redirect after sign-in, SMS pumping, stored script injection in text, scam links in chat, rate limiter and proxy setup, OTP guessing across codes, account enumeration.

## 3. Status by area

| Area                                         | Status                                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Critical journeys (J1 to J8)                 | Not built                                                                                                       |
| UI/UX consistency, responsive, accessibility | Not verified; no classifieds screens exist                                                                      |
| Loading, empty and error states              | Not built beyond base components                                                                                |
| Authentication and authorization             | Specified only (AUTH-classifieds.md)                                                                            |
| Database integrity                           | Specified only; no migrations                                                                                   |
| API                                          | Specified only (API-classifieds.md)                                                                             |
| Integrations: SMS, images, email, maps       | Specified only; maps provider not chosen                                                                        |
| Security                                     | Design review done; no code audit                                                                               |
| Tests                                        | Strategy written (TEST-STRATEGY-classifieds.md); 30 foundation tests reported but unverified; none for features |
| Performance                                  | Unmeasured                                                                                                      |
| Deployment and configuration                 | Plan only (DEPLOYMENT-classifieds.md)                                                                           |
| Monitoring, backups, recovery                | Plan only (MONITORING-classifieds.md); backups not configured                                                   |

## 4. Required fixes before READY

1. Choose one product and update DESIGN, ARCHITECTURE, AGENTS and the implementation plan to match.
2. Approve the open decisions; start DLT registration and email domain verification now.
3. Build and test Phase 1: sign-in, listings, search, chat and offers, moderation and admin.
4. Fix the high security items, then run a real code audit with tests of every route and role.
5. Deploy staging; run the end-to-end suite, an accessibility pass and a mobile performance check.
6. Set up monitoring, enable backups and complete one restore drill.
7. Publish legal and safety pages (Terms, Privacy, Posting Rules, Safety, grievance officer).
8. Owner signs off the go-live checklist.

## 5. Tests performed

None by this audit.

## 6. Manual checks required before launch

- Real SMS arrives on Jio, Airtel and Vi
- Two real accounts exchange chat messages; a third cannot read them
- Posted photos have no location metadata
- Key screens work at 360 px and 1440 px; keyboard-only run passes
- Backup restore works; an alert actually reaches the owner
- Production environment has no development credentials or demo data

## 7. Re-audit

Rerun after the code is available: attach the repository or `allmart-foundation.tar.gz`, allow package installs, and attach the classifieds documents. The first review will be of what exists, and each later phase should be reviewed as it is built.
