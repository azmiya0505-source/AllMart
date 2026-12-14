# AllMart — MCP-SETUP.md

**Version:** 0.1 draft
**Status:** Plan only. No MCP server is connected or verified yet.
**Rules:** AGENTS.md Sections 7 and 10 (no unnecessary dependencies, no secrets in the repo).

## 1. Decision needed

| #     | Decision                     | Proposed default                                                                                                     |
| ----- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| MCP-1 | Which MCP servers to connect | **MongoDB Atlas only**, for development                                                                              |
| MCP-2 | Stitch (design reference)    | Not found in the connector registry. Export screenshots of the screens, or add Stitch as a custom connector yourself |
| MCP-3 | Figma                        | Not needed unless designs move from Stitch to Figma                                                                  |

## 2. MongoDB Atlas MCP

**Purpose in this project:** inspect collections, check indexes and confirm that migrations were applied, on the development cluster.

### 2.1 Tools to allow (read-only)

- List databases and collections
- Collection schema and indexes
- Find, count and aggregate (read)
- Performance advisor (read)

### 2.2 Tools to keep off

| Tool group                                          | Why                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| Create cluster, create free cluster, create project | Infrastructure changes belong to the owner                         |
| Create database user, create access list            | Changes who can reach the database                                 |
| Insert, update, delete, drop                        | Data and structure change only through migrations (AGENTS.md 11.1) |

### 2.3 Access rules

1. Connect to the **development** project and cluster only. Never production.
2. Use a database user that has **read-only** access to the single app database.
3. Allow only your own IP in the Atlas access list. No `0.0.0.0/0`.
4. Use synthetic test data only. Never copy production data into development.
5. Remove the connection when it is no longer needed.

## 3. Credentials

- The connector signs in through your Atlas account in the browser. No password or connection string is typed into the chat.
- The app's own database connection stays in `MONGODB_URI` (runtime) and `MONGODB_MIGRATION_URI` (deploy only), set in the host's secret store or a local `.env` that is git-ignored.
- `.env.example` contains variable names and placeholders only.
- If a secret is ever pasted into a chat, file or commit, treat it as exposed and rotate it.

## 4. Setup steps (owner)

1. Create an Atlas **development** project and cluster (a replica set, which transactions need).
2. Create a read-only database user scoped to the app database.
3. Add your IP to the access list.
4. In Claude, open the MongoDB Atlas connector card and connect it.
5. Turn on only the read tools from Section 2.1.

## 5. Verification (after connecting)

| Check                        | Expected result                                            |
| ---------------------------- | ---------------------------------------------------------- |
| List databases               | Only the development database appears                      |
| List collections             | Matches the applied migrations (none before migration 001) |
| Read a document from `users` | Works; no `passwordHash` field is visible in output        |
| Try an insert or delete      | Refused (no write tool, or the database user is read-only) |
| Check the access list        | Contains only your IP                                      |

Report each result as passed or failed. Do not mark the connection verified until all five pass.

## 6. Out of scope

Production database access, cluster or user creation by the agent, Stitch or Figma connections (MCP-2 and MCP-3), and any MCP server with write access to application data.
