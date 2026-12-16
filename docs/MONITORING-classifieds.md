# AllMart — MONITORING.md (classifieds, Phase 1)

**Version:** 0.1 draft
**Status:** Plan only. Nothing is deployed or configured. No monitor, alert or backup exists yet.
**Scale assumption:** one API instance, one database cluster, a small team. Keep it simple; add tools only when a measured need appears.

## 1. Principles

1. Alert only on things a person must act on. Everything else goes to a dashboard or a daily summary.
2. Never collect secrets, OTPs, tokens, passwords, full phone numbers or message bodies.
3. Every alert names what broke, how bad it is and the first thing to check (see the runbook).
4. Prefer the free tiers of the already chosen services: Sentry, the hosts' metrics, Atlas monitoring, one uptime checker.

## 2. What is tracked

| Area                  | Source                                                                            | What is recorded                                                                                                 |
| --------------------- | --------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Errors and exceptions | Sentry (API and web)                                                              | Error, route, request ID, user ID. Cookies, headers, bodies and personal data are scrubbed before sending        |
| API logs              | Structured JSON logs on the host                                                  | Request ID, route, status, duration, user ID. No bodies, tokens, OTPs or full phone numbers (last 2 digits only) |
| Uptime                | External uptime check on `/api/v1/health` and the home page, every 1 to 5 minutes | Up or down, response time                                                                                        |
| Database health       | Atlas monitoring                                                                  | Connections, operation time, disk, replication state, slow queries                                               |
| Redis health          | Redis monitoring (host or Redis Cloud)                                            | Connections, memory usage, eviction rate, key count, command latency                                             |
| Performance           | Logs plus host metrics                                                            | Slow request counts and p95 response time per route group                                                        |
| Resources             | Host metrics                                                                      | CPU, memory, restarts of the API process                                                                         |
| Background jobs       | Job runner log lines                                                              | Job name, started, finished, items processed, failures                                                           |
| Integrations          | Wrapper modules                                                                   | Calls, failures and timeouts for SMS, email, image signing and maps, by provider; never payloads                 |
| Business events       | Aggregate counters                                                                | See Section 4                                                                                                    |

## 3. Alerts

Two levels. **Page** = notify the owner immediately. **Ticket** = review next working day.

| Condition                                                              | Level  |
| ---------------------------------------------------------------------- | ------ |
| Health check fails for 3 consecutive checks                            | Page   |
| Database unreachable or replication unhealthy                          | Page   |
| Redis unreachable or memory above 80%                                  | Page   |
| API process restarting repeatedly (3 restarts in 15 minutes)           | Page   |
| Error rate above 5% of requests for 10 minutes                         | Page   |
| OTP send failures above 20% for 10 minutes, or provider balance low    | Page   |
| Daily OTP cap reached                                                  | Page   |
| Suspected OTP abuse: send rate several times the normal level          | Page   |
| Staff action outside normal pattern (many bans or removals in an hour) | Page   |
| Webhook or WebSocket server errors continuing for 10 minutes           | Page   |
| Backup missing or failed                                               | Page   |
| p95 response time above 1 second for 30 minutes                        | Ticket |
| Disk above 80% or connections above 80% of limit                       | Ticket |
| Email failures after 5 retries                                         | Ticket |
| Background job missed twice (for example listing expiry)               | Ticket |
| Image upload failure rate above 10%                                    | Ticket |
| Dependency advisory (High or Critical)                                 | Ticket |

Thresholds are starting values to tune after real traffic is seen. Alerts that fire without needing action get removed or raised, not ignored.

## 4. Business and safety events (aggregate only)

Counts per day, no personal data: sign-ups, OTP requests and verification success rate, listings submitted, approved, rejected, average review time, active listings, messages sent, offers sent, reports opened and age of the oldest unresolved report, bans and removals.

Watch especially: **review queue age** (listings waiting too long), **report backlog**, and **OTP verification success rate** (a drop usually means SMS delivery trouble).

A daily summary to the owner is enough in Phase 1.

## 5. Background jobs

| Job                                 | Expected          | Alert if                     |
| ----------------------------------- | ----------------- | ---------------------------- |
| Listing expiry                      | Every few minutes | Missed twice                 |
| Email retry                         | Every 5 minutes   | Items stuck above 5 attempts |
| Notification and old-record cleanup | Daily             | Missed once                  |

Each run logs counts and duration. Jobs have an overlap guard, so a slow run does not start a second copy.

## 6. Backups and recovery

- Atlas paid tier with daily snapshots and, where available, point-in-time recovery; suggested retention 7 daily and 4 weekly.
- Redis is ephemeral and rebuildable — no backups needed; OTPs, rate limits and denylist entries are safely lost on restart.
- A restore drill **before launch** and **every quarter**: restore into a separate temporary cluster, run the integrity check script, record the date and result, delete the temporary cluster.
- After any restore: check indexes, listing and conversation integrity, and re-check that no deleted or banned account has been revived.
- Backup status: **not configured**. Free-tier clusters do not provide this.

## 7. Incident handling

Alert, then check the request ID in the logs and Sentry, then follow the runbook entry for that alert. Record each incident in a short note: what happened, impact, cause, fix, follow-up. Rollback is a redeploy of the previous build.

## 8. Known observability gaps in Phase 1

- No distributed tracing or full metrics dashboard.
- Single instance, so an outage means downtime until restart.
- In-memory rate limiter: counters reset on restart.
- No automated synthetic user journeys (sign-in, post, chat) beyond the health check; add a simple scheduled check if outages go unnoticed.
- No real-user performance monitoring.
- On-call is one owner; alerts need a phone-reachable channel (email and SMS or a messaging app).

## 9. Setup checklist (when deployed)

- [ ] Sentry projects for API and web, with scrubbing verified using a test error that contains a fake token
- [ ] Uptime checks created and alert channel tested
- [ ] Atlas alerts enabled for connections, disk, replication and slow queries
- [ ] Host alerts for restarts, CPU and memory
- [ ] Log search confirmed: one request can be found by its ID
- [ ] Job log lines and the OTP and integration counters visible
- [ ] Backups enabled and first restore drill recorded
- [ ] Alert test: stop staging database, confirm a page arrives
- [ ] Runbook entries exist for every Page alert
