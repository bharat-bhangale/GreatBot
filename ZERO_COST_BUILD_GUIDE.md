# GreatBot · Build a live AI portfolio project for ₹0

**Personal learning project · 7 phases · 38 independently usable prompts · reviewed 17 December 2026**

Build a small app that answers a practical question. *What changed in a GitHub repository while I was away, and where can I verify it?* Use it to demonstrate how you designed a workflow, worked with an AI coding assistant, handled failure and deployed a real application. No subscriptions, customers, billing system, paid domain or team infrastructure are required.

**Start with [F01](#f01)** · [Phase map](#roadmap) · [Weekend route](#weekend) · [Free deployment](#deploy) · [Release checks](#checks) · [Interview demo](#demo)

> This is an implementation guide. No application, cloud deployment, model call or uptime result is claimed. ₹0 means no new software, API or hosting spend using an existing computer and internet connection. Free providers can throttle, pause, change their limits or deny an account. Verify the selected account before connecting it.

## What an interviewer can do

- **Public visitor** — Open the live URL without signing in. Explore an interactive, labeled example, filter releases and issues, and inspect a sample activity timeline. No public model calls or private data.
- **Invited developer** — Sign in with GitHub, create two profiles with different instructions, assign a public repo, run a digest immediately or daily, follow real source links, ask about the latest result and save or remove preferences.
- **You, the presenter** — Close the browser and switch off the development computer. Later show a real scheduled run, compare its due and start times, and explain why a replay cannot overwrite a completed report. Multiple profiles execute independently. No collaborating-agent framework is required.

### Example to build toward

Configure **Release Scout** to monitor `langchain-ai/langchainjs` at **09:00 Asia/Kolkata**. Ask for short release and issue bullets. A second profile, **Bug Watch**, can emphasize bug labels using the same reader. The server accepts only approved public repositories. A real report includes its 24-hour window, coverage warnings, source links, status and timestamps. An empty day is a valid outcome. Pick a repository with recent activity when verifying the model.

## How to use this document

1. Open the GreatBot root in your editor. Read the relevant feature and its prerequisite IDs. Copy only the fenced text block under that feature. Each block contains its own scope, guardrails, implementation instructions, tests and reporting request.
2. Work on one ID at a time. If a prerequisite is missing, complete its separate prompt first. Keep secrets in local or deployment environment settings. Do not paste a populated .env file, OAuth code or raw private log into a coding tool.
3. Review the diff yourself. Run the smallest relevant check and ask what could break. Record the result in [Issues](docs/ISSUES.md) and [Session log](docs/SESSION_LOG.md). The GB number groups related features for tracking. A feature ID is the unit of implementation.
4. Record one real example of AI-assisted problem solving per phase. Write down the suggestion, what you changed or rejected, why, and the test that helped you decide. Keep the evidence concise enough to explain aloud.
5. Treat a fixture, a successful local run and a verified cloud run as three different evidence levels. Never mark a cloud gate complete from a mocked test.

## ₹0 technology choices

Most application code uses open-source libraries. Hosted plans are proprietary free services with usage limits. MongoDB Community is source-available. No paid API account is required to develop and test the workflow locally.

| Need | Default | Free alternative and tradeoff |
|---|---|---|
| AI-assisted development | [Google Antigravity Free](https://antigravity.google/pricing/) with one feature per session | [Copilot Free](https://docs.github.com/en/copilot/get-started/plans) if eligible, or a local editor and existing hardware. Save the next prompt until allowance resets. No Claude Code or Cursor subscription required. |
| App | Node 24.x, strict TypeScript, npm workspaces, React/Vite, Tailwind, Express 5, Mongoose and Zod | Use native controls, CSS, fetch and crypto. Skip paid UI kits and hosted auth. |
| Identity | [GitHub OAuth](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) with numeric invite list, no repo scopes and Mongo sessions | Inject fake identity in tests only. Keep public visitors on sample data. |
| Storage | [MongoDB Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) with 0.5 GB including index overhead in your capacity budget | Local MongoDB Community for development and isolated tests. Retain chat for seven days and runs/events for 30 days. |
| External data | [Public GitHub REST](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) | Synthetic fixtures for repeatable tests. No paid search, browser automation or private repo access. |
| Runtime AI | [LangChain.js](https://docs.langchain.com/oss/javascript/integrations/chat/google) and an eligible unpaid Gemini project | Use an explicitly selected [Groq Free plan](https://console.groq.com/docs/rate-limits) with [ChatGroq](https://docs.langchain.com/oss/javascript/integrations/chat/groq) if appropriate, or [ChatOllama](https://docs.langchain.com/oss/javascript/integrations/chat/ollama) with a locally licensed model for offline practice. Install only the selected adapter. |
| Scheduling | [Inngest Free](https://www.inngest.com/pricing) over signed HTTP | [Inngest Dev Server](https://www.inngest.com/docs/local-development) for local work. A local machine cannot execute after shutdown. |
| Hosting | One [Vercel Hobby](https://vercel.com/docs/plans/hobby) project if the existing network policy permits, under its [personal use terms](https://vercel.com/legal/terms) | One [Render Free web service](https://render.com/docs/free) with shared regional outbound ranges when Atlas needs restricted access. Use the host’s included HTTPS domain. |
| Testing and monitoring | Vitest, Supertest, Playwright, local MongoDB, persisted run events and free service dashboards | Run locally if [GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions) has no free allowance. Skip paid runners, external log pipelines and email alerts. |

### Model eligibility and quota decisions

Check the exact model in your account. Google lists free input and output for [gemini-3.5-flash-lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) and [gemini-3.1-flash-lite](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite). Check [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits), [regions](https://ai.google.dev/gemini-api/docs/available-regions) and [terms](https://ai.google.dev/gemini-api/terms). India is listed. Google limits use to eligible adults and professional or business developer purposes, with paid-only requirements for clients offered in the EEA, Switzerland or UK. Personal portfolio intent alone does not establish eligibility. Unpaid content can be reviewed or used for product improvement. Never send sensitive, confidential or personal information.

- **Eligible unpaid use** — Keep billing disabled. Send minimized public metadata and approved demo text only. Confirm structured output and a chat reply with tiny inputs before enabling the UI.
- **Ineligible or unavailable** — Keep Gemini off. For hosted AI, review the alternative provider’s terms and [data handling](https://console.groq.com/docs/your-data), verify a currently available free model in its own dashboard, then configure that provider deliberately in F14. Do not transparently send a failed request elsewhere.
- **No suitable hosted allowance** — Show verified source lists online and practice AI locally if your machine supports it. Label the live AI milestone incomplete until a hosted inference test passes. A local model on your laptop is unavailable to a cloud job after shutdown.

### Architecture to explain in an interview

```text
Public visitor  -> bundled example only
Invited browser -> Express API -> MongoDB (durable queued run)
                             -> Inngest event containing run ID
Inngest clock   -> signed dispatcher -> due and recoverable runs
Inngest event   -> signed executor -> GitHub read -> LangChain -> verified report
Owner dashboard -> scoped status, event cursor, report, chat and saved preferences
```

A task is configuration. A run represents one scheduled or manual occurrence. An attempt is one claim on that run. A unique logical key and a conditional final write protect the report. A crash may repeat a read or model call. The budget must account for this possibility. Keep all external tools read-only.

<a id="roadmap"></a>

## Phase map and recommended order

Follow F01–F38 in order for the full build. Each prerequisite list names direct dependencies. The estimates assume one developer using coding assistance and are planning ranges, not measured promises. The full portfolio path totals **22–37 focused hours** before account delays or optional polish.

| Phase | Prompts | Estimate | Completion criterion |
|---|---|---|---|
| [1 · Foundation and local setup](#phase-1) | F01–F04 | 2–3 h | A fresh checkout can boot, reject bad configuration and persist a fixture. |
| [2 · Identity, tasks and background work](#phase-2) | F05–F12 | 5–8 h | An invited owner can queue a fixture run, close the tab and retrieve one result. |
| [3 · GitHub evidence and AI](#phase-3) | F13–F18 | 4–7 h | One digest has working source links, an honest degraded mode and scoped follow-up chat. |
| [4 · Scheduling and recovery](#phase-4) | F19–F23 | 3–5 h | A due task runs once logically, survives a failed dispatch and exposes delays. |
| [5 · Interface and interview experience](#phase-5) | F24–F29 | 3–5 h | A recruiter can explore a labeled example. An invited user can inspect a real run on mobile or desktop. |
| [6 · Security, testing and performance](#phase-6) | F30–F34 | 3–5 h | Automated checks catch access failures, duplicate writes and regressions before deployment. |
| [7 · Deployment and demonstration](#phase-7) | F35–F38 | 2–4 h | A public URL, unattended execution record and evidence of your own engineering decisions are ready. |

<a id="weekend"></a>

## Weekend route for 19–20 December

Timebox the first live slice to 18 hours. This is a stretch target. Make it smaller by using plain forms and a compact report view. Keep security, error handling and the proof of unattended operation. If a gate fails, finish it in the next session and label the release accordingly.

| Block | Feature prompts, in this order | Evidence to save |
|---|---|---|
| Saturday · 2 h | F01–F04, then F24 | Local health, database checks and signed-out sample |
| Saturday · 4 h | F05–F12 | Two identities isolated, duplicate fixture delivery and quota tests |
| Saturday · 3 h | F13–F16 | Source-linked digest, empty day and verified degraded mode |
| Sunday · 3 h | F19–F23 | Clock tests, missed event recovery and heartbeat |
| Sunday · 2 h | F25–F27 | Manual run, activity and a readable report |
| Sunday · 2 h | F30–F31, then F35 | Access checks, repeatable workflow tests and working public URL |
| Sunday · 2 h | F36–F37 | Manual cloud result and a later run with the development computer off |

Start F37 early enough to observe the due time. Before calling this a weekend preview, also perform the critical browser checks manually. Finish F17–F18, F28–F29 and F32–F34 in that order, then F38. Re-run the release checks after updating the deployed build. The complete portfolio includes chat and memory even if the initial preview ships first.

**Before starting** — Verify free accounts and terms, choose the host and database access path, identify the approved repository, and keep a test identity available. Confirm local Node 24.x, npm and Git. If the folder has no Git metadata, initialize a local repository when ready. Review ignores before staging. Publishing a repository or app is a separate deliberate action.

## Feature instructions and copy-ready prompts

Use each feature’s fenced prompt on its own with the project open. The summary above it explains why the feature matters and how to recognize success.

<a id="phase-1"></a>

## Phase 1 · Foundation and local setup

**Finish line** · A fresh checkout can boot, reject bad configuration and persist a fixture.

[F01 Workspace and development server](#f01) · [F02 Configuration and health check](#f02) · [F03 Database connection and indexes](#f03) · [F04 Shared API validation](#f04)

<a id="f01"></a>

### F01 · Workspace and development server

**Depends on** · None · **Tracking** · GB-01

Give every feature the same reproducible local starting point.

- **Implementation** — Use one private npm root, a shared lockfile and separate web, API and contract workspaces.
- **Technology** — Node 24.x, npm, TypeScript, React, Vite, Express 5.
- **Free alternative** — Use an existing editor and local npm scripts when assistant credits run out.
- **Expected outcome** — One command opens the React shell and starts Express with no provider keys.

**Implementation prompt**

```text
Implement only F01 — Workspace and development server in GreatBot (GB-01). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Preserve all existing work and documentation.

Keep the existing strict TypeScript MERN conventions. Use Node 24.x, npm, TypeScript, React, Vite, Express 5. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Create only missing manifests, strict TypeScript settings and minimal entry points under apps/web, apps/api and packages/shared. Add a web shell, a local API listener and a root dev command that runs both cleanly on Windows. Keep the production app export independent of listen(). Set up real typecheck, lint, test and build scripts as tooling becomes available. Do not add fake passing scripts.

Handle configuration, startup failures and empty states where applicable. Check Node version, install from the root, rebuild from the lockfile with npm ci, run typecheck and build, then start and stop both processes. Verify a port conflict gives an actionable error.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F01.
```

[Phase map](#roadmap) · [Next feature](#f02)

<a id="f02"></a>

### F02 · Configuration and health check

**Depends on** · [F01](#f01) · **Tracking** · GB-01

Catch setup errors before debugging provider requests.

- **Implementation** — Use a server-only environment parser, a minimal health response and a local /api proxy.
- **Technology** — Zod, Express, Vite.
- **Free alternative** — Use Node environment files and native fetch instead of a hosted configuration service.
- **Expected outcome** — The UI reaches the API and invalid configuration fails with a safe message.

**Implementation prompt**

```text
Implement only F02 — Configuration and health check in GreatBot (GB-01). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F01 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Zod, Express, Vite. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement a typed config loader and redacted .env.example. Ignore secrets, test artifacts and generated output. Validate APP_ORIGIN and PORT and parse AI_ENABLED and SCHEDULES_ENABLED strictly, defaulting to false. Require service keys only for enabled integrations. Expose GET /api/health returning only {"ok":true}. Proxy /api from localhost:5173 to localhost:3000. Distinguish process health from provider readiness.

Handle configuration, startup failures and empty states where applicable. Test malformed URLs, literal false, unknown boolean values and missing required configuration. Call health through both ports. Verify no secret values appear in errors, health or the client build.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F02.
```

[Phase map](#roadmap) · [Next feature](#f03)

<a id="f03"></a>

### F03 · Database connection and indexes

**Depends on** · [F02](#f02) · **Tracking** · GB-02

Make state survive refreshes and worker restarts.

- **Implementation** — Share a small cached connection pool, isolate tests and initialize indexes before workers run.
- **Technology** — MongoDB Atlas Free, Mongoose.
- **Free alternative** — Run MongoDB Community locally on an existing machine. It will only be reachable while the machine is running.
- **Expected outcome** — A disposable fixture persists and MongoDB enforces duplicate prevention.

**Implementation prompt**

```text
Implement only F03 — Database connection and indexes in GreatBot (GB-02). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F02 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB Atlas Free, Mongoose. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Create a reusable connection promise with a finite selection timeout, maxPoolSize 5, clean shutdown and reset after a rejected connection. Define owner-scoped task, run and event model foundations with ObjectId references, UTC timestamps and expiry fields. Follow docs/06-database-design.md if present. Create unique ownerId plus key on runs, due-time and lease indexes, runId plus seq on events and expiry indexes. Keep collection-specific logic in its module. For tests reject any destructive setup unless the isolated database name ends in _test.

Handle configuration, startup failures and empty states where applicable. Verify repeated connection calls share a pool, a failed connection can recover, a fixture survives reconnect and a duplicate logical run key is rejected by a real index. Never clean a shared database.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F03.
```

[Phase map](#roadmap) · [Next feature](#f04)

<a id="f04"></a>

### F04 · Shared API validation

**Depends on** · [F01](#f01), [F02](#f02) · **Tracking** · GB-02

Keep form inputs, server validation and API errors consistent.

- **Implementation** — Export browser-safe schemas and inferred DTOs. Reject privileged fields on input.
- **Technology** — Zod, strict TypeScript, Vitest.
- **Free alternative** — Use the same schema package on both sides without a paid API design tool.
- **Expected outcome** — Both apps share one contract and malformed requests return a predictable error.

**Implementation prompt**

```text
Implement only F04 — Shared API validation in GreatBot (GB-02). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F01, F02 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Zod, strict TypeScript, Vitest. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement the shared contract package for agent, task, run status and safe API errors. Use the seven states queued, running, retry_wait, succeeded, partial, failed and cancelled. Validate IDs, bounded strings, exact approved repository syntax and IANA timezones. Use strict write schemas that reject ownerId, status and arbitrary operators. Add a request ID and one Express error mapper that omits internal details.

Handle configuration, startup failures and empty states where applicable. Run table-driven tests for valid and empty names, malformed IDs, unsupported states, unknown fields and database errors. Verify the web workspace imports schemas without any Node-only modules.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F04.
```

[Phase map](#roadmap) · [Next feature](#f05)

<a id="phase-2"></a>

## Phase 2 · Identity, tasks and background work

**Finish line** · An invited owner can queue a fixture run, close the tab and retrieve one result.

[F05 GitHub sign-in and logout](#f05) · [F06 Resource ownership and request protection](#f06) · [F07 Multiple agent profiles](#f07) · [F08 Task creation and assignment](#f08) · [F09 Run Now and durable enqueue](#f09) · [F10 Signed background worker](#f10) · [F11 Persisted run history and activity](#f11) · [F12 Shared quota enforcement](#f12)

<a id="f05"></a>

### F05 · GitHub sign-in and logout

**Depends on** · [F03](#f03), [F04](#f04) · **Tracking** · GB-03

Use real identity without storing passwords or adding a paid identity service.

- **Implementation** — Exchange a one-use authorization code, check a numeric account ID and rotate a server-backed session.
- **Technology** — GitHub OAuth, express-session, connect-mongo, Node crypto.
- **Free alternative** — Use an injected fake OAuth provider in isolated tests. Keep GitHub login for the live version.
- **Expected outcome** — An invited account signs in and out, and an uninvited account gets no session.

**Implementation prompt**

```text
Implement only F05 — GitHub sign-in and logout in GreatBot (GB-03). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F03, F04 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use GitHub OAuth, express-session, connect-mongo, Node crypto. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement /api/auth/github, its /callback, GET /api/auth/me and POST /api/auth/logout with a small sign-in UI. Use random session-bound state, S256 PKCE, a ten-minute expiry and fixed redirects. Request no repo permissions. Read the authenticated GitHub user, compare immutable ID strings against ALLOWED_GITHUB_IDS and discard the access token. Regenerate the session, use a 24-hour HTTP-only SameSite=Lax cookie, Secure in production, and destroy it on logout. Protect logout with an origin and CSRF check.

Handle authorization, invalid requests, pending UI and failures where applicable. Test allowed and denied identities, wrong or reused state, cancelled login, missing session and logout through fake OAuth. Verify cookie settings and that the token never reaches Mongo or the browser.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F05.
```

[Phase map](#roadmap) · [Next feature](#f06)

<a id="f06"></a>

### F06 · Resource ownership and request protection

**Depends on** · [F05](#f05) · **Tracking** · GB-03

Prevent one invited user from seeing another user’s tasks, chat or reports.

- **Implementation** — Use one authenticated request context, owner-scoped data access and CSRF protection for browser writes.
- **Technology** — Express middleware, MongoDB queries, Supertest.
- **Free alternative** — Use built-in crypto and local test sessions instead of a hosted permissions service.
- **Expected outcome** — Authenticated boundaries and safe error responses are reusable across modules.

**Implementation prompt**

```text
Implement only F06 — Resource ownership and request protection in GreatBot (GB-03). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F05 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Express middleware, MongoDB queries, Supertest. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Centralize session and active invitation checks. Reuse the existing CSRF logic for every browser write. Expose a session-bound token through /api/auth/me and attach it in the web API client. Check Origin against APP_ORIGIN. Derive ownerId from the session and require it with the resource ID and parent IDs. Return 404 for inaccessible objects. Keep health, public assets, OAuth callbacks and separately signed Inngest routes outside the workspace guard.

Handle authorization, invalid requests, pending UI and failures where applicable. Use two isolated cookie clients and an owned fixture. Verify missing session yields 401, revoked invite or invalid CSRF yields 403, foreign access yields 404, and normal owner access works. Confirm public health and login still work.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F06.
```

[Phase map](#roadmap) · [Next feature](#f07)

<a id="f07"></a>

### F07 · Multiple agent profiles

**Depends on** · [F06](#f06) · **Tracking** · GB-04

Let a developer compare two distinct instructions without a complex multi-agent graph.

- **Implementation** — Persist profiles with one server-granted read tool and an enabled flag.
- **Technology** — React forms, Express, Mongoose, shared Zod schemas.
- **Free alternative** — Use editable profiles and a shared model factory instead of separate paid agents.
- **Expected outcome** — Two profiles survive refresh and edits remain isolated.

**Implementation prompt**

```text
Implement only F07 — Multiple agent profiles in GreatBot (GB-04). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F06 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React forms, Express, Mongoose, shared Zod schemas. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement GET and POST /api/agents and GET and PATCH /api/agents/:id. Add create, list, edit and disable controls. Validate trimmed names of 1–60 characters and instructions of 1–800. Set github.read in server policy only. Persist enabled state. Disabling pauses owned schedules when present. Re-enabling must not silently resume them. Use safe demo instructions and explain which text could reach a model.

Handle authorization, invalid requests, pending UI and failures where applicable. Create two distinct profiles, reload, edit one and disable the other. Reject forged tool grants and foreign IDs. Check empty list, invalid form, saving, failed save and duplicate submission behavior.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F07.
```

[Phase map](#roadmap) · [Next feature](#f08)

<a id="f08"></a>

### F08 · Task creation and assignment

**Depends on** · [F07](#f07) · **Tracking** · GB-04

Turn a reusable agent into a concrete repository-monitoring task.

- **Implementation** — Bind one owner, enabled agent, approved repository and goal to a versioned record.
- **Technology** — React, Express, MongoDB, Zod.
- **Free alternative** — Use an environment allowlist of public repositories instead of a paid discovery API.
- **Expected outcome** — A task is safely saved and editable without executing it.

**Implementation prompt**

```text
Implement only F08 — Task creation and assignment in GreatBot (GB-04). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F07 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, Express, MongoDB, Zod. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement list, create, detail and version-checked edit under /api/tasks plus a minimal form. Populate agent and allowed repository selections from authenticated data. Enforce the same allowlist server-side. Keep title at 1–100 and goal at 1–400 characters. Start version at 1 and schedule disabled with null nextRunAt. Reject disabled or foreign agents. On a version conflict preserve the draft and offer reload. Saving must not start work.

Handle authorization, invalid requests, pending UI and failures where applicable. Test a valid task, unsupported repo, forged agent, stale edit and a disabled agent. Refresh and inspect the assignment. Verify saving creates no run and no provider calls.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F08.
```

[Phase map](#roadmap) · [Next feature](#f09)

<a id="f09"></a>

### F09 · Run Now and durable enqueue

**Depends on** · [F08](#f08) · **Tracking** · GB-05

Let a user close the browser after a request has been accepted.

- **Implementation** — Insert the run first, then attempt a bounded event send. Preserve the same logical key on a client retry.
- **Technology** — Express, MongoDB unique indexes, Inngest JS v4.
- **Free alternative** — Use an injected local publisher or the free Inngest Dev Server.
- **Expected outcome** — Run Now returns a durable ID that survives a lost publish.

**Implementation prompt**

```text
Implement only F09 — Run Now and durable enqueue in GreatBot (GB-05). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F08 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Express, MongoDB unique indexes, Inngest JS v4. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement POST /api/tasks/:id/runs and its Run Now button. Require a UUID Idempotency-Key, validate ownership and the active profile, then atomically upsert a queued snapshot keyed by owner, task and UUID. Reload the existing record on a duplicate-key race. Send greatbot/run.requested with runId only after persistence. Bound the send and return 202 with runId and status even if publishing times out after insert. Leave it discoverable for recovery. New intentional runs get new keys.

Handle authorization, invalid requests, pending UI and failures where applicable. Simulate concurrent clicks, a network retry with the same UUID, invalid input, a database failure and an event-send timeout. Check one logical record per key, a visible pending state and no event before a successful insert.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F09.
```

[Phase map](#roadmap) · [Next feature](#f10)

<a id="f10"></a>

### F10 · Signed background worker

**Depends on** · [F09](#f09) · **Tracking** · GB-05

Prove execution independent of the web page before introducing AI.

- **Implementation** — Use an Inngest HTTP handler and a conditional MongoDB lease to commit one synthetic result.
- **Technology** — Inngest v4, Express, MongoDB.
- **Free alternative** — Use the local Dev Server and a deterministic fixture without an AI key.
- **Expected outcome** — A signed event can finish a fixture task without an open browser.

**Implementation prompt**

```text
Implement only F10 — Signed background worker in GreatBot (GB-05). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F09 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Inngest v4, Express, MongoDB. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Mount the Inngest SDK at /api/inngest with its JSON middleware before browser guards. Require production signing, disable dev mode there, cap executor concurrency at two and disable executor SDK retries. Parse only the run ID. Atomically claim a queued record with a UUID claimId, incremented attempt and a 120-second lease. Recheck invitation and enabled agent. Use an injected fixture runner with a 90-second deadline. Commit only when claimId and running state still match. Label the fixture.

Handle authorization, invalid requests, pending UI and failures where applicable. Run the local worker, close the browser after acceptance and inspect the resulting database record. Replay the event, inject a stale claim and exercise an unsigned production-mode request with fake test keys. Verify one final result and no private step output.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F10.
```

[Phase map](#roadmap) · [Next feature](#f11)

<a id="f11"></a>

### F11 · Persisted run history and activity

**Depends on** · [F10](#f10) · **Tracking** · GB-05

Give the UI a trustworthy execution timeline after reloads.

- **Implementation** — Append safe, ordered events and expose cursor-based history, run details and reports.
- **Technology** — MongoDB, Express, shared DTOs.
- **Free alternative** — Use indexed MongoDB reads and short event retention instead of an external logging subscription.
- **Expected outcome** — A refresh reconstructs the correct status, report and ordered timeline.

**Implementation prompt**

```text
Implement only F11 — Persisted run history and activity in GreatBot (GB-05). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F10 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB, Express, shared DTOs. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add queued, claimed, fetching, summarizing and terminal event helpers, emitting only stages actually reached. Atomically allocate seq per run and deduplicate stage writes by attempt and ordinal. Serve owner-scoped GET /api/runs, /api/runs/:id, /api/runs/:id/events?after=0 and /api/runs/:id/report. Default list size 20, max 50. Return 409 until a report exists. Retain runs and events for 30 days, exclude expired rows and never expose raw prompts or internal claims.

Handle authorization, invalid requests, pending UI and failures where applicable. Test replayed stage writes, missing sequence numbers, pagination, expired data, reports still running, terminal writes without final events and two-owner isolation. Reload a completed fixture from the API.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F11.
```

[Phase map](#roadmap) · [Next feature](#f12)

<a id="f12"></a>

### F12 · Shared quota enforcement

**Depends on** · [F06](#f06), [F09](#f09), [F10](#f10) · **Tracking** · GB-11

Protect the ₹0 budget before enabling a single live integration.

- **Implementation** — Reserve capacity in MongoDB before work, deduplicate manual charges and use explicit service switches.
- **Technology** — MongoDB atomic updates, Node clock, Express.
- **Free alternative** — Use existing MongoDB counters without Redis or a metering provider.
- **Expected outcome** — Usage limits work across instances and cannot silently incur a paid overage.

**Implementation prompt**

```text
Implement only F12 — Shared quota enforcement in GreatBot (GB-11). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F06, F09, F10 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB atomic updates, Node clock, Express. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Create a central allowance service with atomic reservations. Limit manual runs and chat to five each per user per UTC day, global AI calls to 20 per UTC day, public GitHub reads to 30 in a rolling hour, and enabled schedules to one per user and three total. Enforce 120 authenticated reads per minute and 10 login starts per trusted client IP per 15 minutes. Apply current limits at existing call sites and expose helpers for later integrations. Count replays once. Honor lower provider limits and AI_ENABLED and SCHEDULES_ENABLED. Fail closed on counter errors.

Handle authorization, invalid requests, pending UI and failures where applicable. Use a fake clock and concurrent requests at the last remaining slot. Verify reset, retry timing, 429 responses, no double charge, denial before external work, and continued access to saved reports after quota exhaustion.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F12.
```

[Phase map](#roadmap) · [Next feature](#f13)

<a id="phase-3"></a>

## Phase 3 · GitHub evidence and AI

**Finish line** · One digest has working source links, an honest degraded mode and scoped follow-up chat.

[F13 Public GitHub reader](#f13) · [F14 Free model adapter](#f14) · [F15 Sourced AI digest](#f15) · [F16 Degraded and empty reports](#f16) · [F17 Explicit agent memory](#f17) · [F18 Report-aware AI chat](#f18)

<a id="f13"></a>

### F13 · Public GitHub reader

**Depends on** · [F11](#f11), [F12](#f12) · **Tracking** · GB-06

Collect verifiable activity without browser automation, paid search or private repository access.

- **Implementation** — Read a bounded 24-hour sample of releases and updated issues, separating safe model input from display data.
- **Technology** — GitHub REST, Node fetch, Zod.
- **Free alternative** — Use saved, synthetic GitHub responses for development and repeatable tests.
- **Expected outcome** — A normalized source set can be inspected independently of any model.

**Implementation prompt**

```text
Implement only F13 — Public GitHub reader in GreatBot (GB-06). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F11, F12 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use GitHub REST, Node fetch, Zod. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement a github.read service for an exact allowed owner/repo and a server-selected window ending at scheduledFor. Read at most 20 releases and 30 updated issues from api.github.com. Use a descriptive User-Agent, supported API version, HTTPS, encoded segments, no redirects, time and byte limits, and reserve quota per call. Drop drafts, pull requests and out-of-window entries. Reject off-repo links. Keep canonical URLs server-side. Supply only item IDs, timestamps, safe tags, counts and approved labels to AI. Preserve source availability and truncation flags.

Handle provider timeouts, input limits, loading and degraded output where applicable. Test the lower-exclusive and upper-inclusive window, pagination, an empty day, bad URL, instruction-like titles, one failed endpoint, 429 and a total failure. Verify no OAuth token, free-form body or author goes to AI.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F13.
```

[Phase map](#roadmap) · [Next feature](#f14)

<a id="f14"></a>

### F14 · Free model adapter

**Depends on** · [F12](#f12), [F13](#f13) · **Tracking** · GB-06

Isolate LangChain and keep provider availability out of core task logic.

- **Implementation** — Use one server-only factory with a bounded chat and structured-output contract.
- **Technology** — LangChain.js, @langchain/google, ChatGoogle, Zod.
- **Free alternative** — Use an injected deterministic test adapter, or local ChatOllama on existing hardware. A separately approved free Groq account can replace the hosted provider.
- **Expected outcome** — A tested model boundary can be disabled without taking down the app.

**Implementation prompt**

```text
Implement only F14 — Free model adapter in GreatBot (GB-06). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F12, F13 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use LangChain.js, @langchain/google, ChatGoogle, Zod. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement only the LangChain model boundary. Validate AI_ENABLED, server key and configured model. Verify current free availability before using gemini-3.5-flash-lite and optionally gemini-3.1-flash-lite. Use the project’s selected eligible unpaid provider only. Default to disabled. Reserve each call, cap at 1,200 output tokens and 30 seconds, set SDK retries to zero and propagate cancellation. Return typed errors for quota, eligibility, unsupported model, timeout and invalid output. Do not add paid SDKs or automatically route data to another provider. Allow only pre-approved, non-sensitive demo prompts and evidence. Show a data-use notice and keep AI disabled if age, region, intended use or data eligibility is unclear.

Handle provider timeouts, input limits, loading and degraded output where applicable. Test with an injected model that records sanitized arguments. Prove no calls when disabled or over quota and no secret in client code or logs. If eligible and configured, verify one tiny non-sensitive live request and label its result separately.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F14.
```

[Phase map](#roadmap) · [Next feature](#f15)

<a id="f15"></a>

### F15 · Sourced AI digest

**Depends on** · [F13](#f13), [F14](#f14) · **Tracking** · GB-06

Use AI for concise interpretation while keeping citations under application control.

- **Implementation** — Have the model return source IDs and summaries, then validate and attach canonical URLs in code.
- **Technology** — LangChain structured output, Zod, GitHub reader.
- **Free alternative** — Use the fixture adapter to test grounding and a local model for offline experimentation.
- **Expected outcome** — A real AI report can point each bullet to a retrieved source.

**Implementation prompt**

```text
Implement only F15 — Sourced AI digest in GreatBot (GB-06). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F13, F14 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use LangChain structured output, Zod, GitHub reader. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Connect the claimed worker to the GitHub reader and model boundary. Use the stored agent instructions and goal only after privacy checks. Treat all retrieved content as untrusted data. Ask for at most eight items with sourceId and a factual summary up to 240 characters. Validate the schema and membership in the source map. Reject generated URLs, HTML and unsupported IDs. Deduplicate items and build report Markdown, sources, coverage window and truncation flags on the server. Commit through the existing claim guard. Store safe model and timing metadata only.

Handle provider timeouts, input limits, loading and degraded output where applicable. Test with a release and a bug-labeled issue. Verify both link to supplied GitHub URLs. Reject an unknown ID and an invented link. Inspect a live sample for unsupported claims when eligible. Never mark a fixture as a live result.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F15.
```

[Phase map](#roadmap) · [Next feature](#f16)

<a id="f16"></a>

### F16 · Degraded and empty reports

**Depends on** · [F15](#f15) · **Tracking** · GB-06

Keep the application useful when an API is unavailable and avoid misleading interviewers.

- **Implementation** — Distinguish empty data, partial results, rejected AI output and complete source failure.
- **Technology** — TypeScript report formatter, shared status types.
- **Free alternative** — A deterministic list of verified links needs no AI request or extra service.
- **Expected outcome** — Empty days cost no AI calls and outages preserve usable evidence.

**Implementation prompt**

```text
Implement only F16 — Degraded and empty reports in GreatBot (GB-06). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F15 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use TypeScript report formatter, shared status types. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add a result policy around the digest service. When both endpoints succeed with no matching activity, return succeeded with mode empty and skip AI. With usable data and no eligible model, invalid output or exhausted quota, return partial with mode source_list and a reason. Flag a missing source category. For a model-specific outage only, allow one preverified same-provider secondary call within budget. Never switch on shared quota exhaustion. If neither endpoint is usable, return a typed failure for the retry policy. Never mislabel source-only output as AI.

Handle provider timeouts, input limits, loading and degraded output where applicable. Use fixtures for every branch. Assert provider call counts, a maximum of two model calls per digest attempt, no second call on shared quota exhaustion and visible failure codes with no leaked provider body.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F16.
```

[Phase map](#roadmap) · [Next feature](#f17)

<a id="f17"></a>

### F17 · Explicit agent memory

**Depends on** · [F07](#f07), [F15](#f15) · **Tracking** · GB-10

Demonstrate persistent preferences that a user can inspect and remove.

- **Implementation** — Store a maximum of five short preferences per owner and agent, then load them at prompt construction time.
- **Technology** — Mongoose, React, Zod.
- **Free alternative** — Use ordinary indexed documents instead of embeddings or a vector service.
- **Expected outcome** — A saved style preference survives refresh and deletion affects the next generation.

**Implementation prompt**

```text
Implement only F17 — Explicit agent memory in GreatBot (GB-10). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F07, F15 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Mongoose, React, Zod. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement authenticated GET and POST /api/agents/:id/memories and DELETE /api/agents/:id/memories/:memoryId. Add list, save and remove controls. Trim text to 1–200 characters, enforce the five-item limit safely under concurrent saves, show a non-sensitive input notice and scope every action by owner and agent. Feed current preferences into the digest context as low-priority data. Prevent memories from changing tool access. Do not infer memories or preserve deleted preferences in a prompt cache.

Handle provider timeouts, input limits, loading and degraded output where applicable. Test two users and two agents, reload, enforce the sixth-item rejection and delete a preference. Inspect the next mock model input to confirm the removed value is absent. Exercise failed save and delete recovery.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F17.
```

[Phase map](#roadmap) · [Next feature](#f18)

<a id="f18"></a>

### F18 · Report-aware AI chat

**Depends on** · [F16](#f16), [F17](#f17) · **Tracking** · GB-10

Let a user question a report without sending the entire account history.

- **Implementation** — Bound recent context, disable tools and persist message pairs under one request key.
- **Technology** — React, Express, MongoDB, shared LangChain adapter.
- **Free alternative** — Use a fake chat model for tests or a compatible local model for practice. Keep report browsing available when chat is disabled.
- **Expected outcome** — An invited developer can ask follow-up questions and recover recent chat after reload.

**Implementation prompt**

```text
Implement only F18 — Report-aware AI chat in GreatBot (GB-10). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F16, F17 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, Express, MongoDB, shared LangChain adapter. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement GET and POST /api/agents/:id/messages and a per-agent chat page. Limit input to 1–1,000 characters. Use only the signed-in owner’s latest report for that agent, six recent messages and up to five saved preferences. Bound context to 12,000 characters, apply privacy checks, disable tools and use verified citations only. Reserve chat and AI capacity. Dedupe UUID requestKey by agent, owner and role. Expire history after seven days. Preserve drafts on timeout, explain unavailable AI and never invent an assistant response.

Handle provider timeouts, input limits, loading and degraded output where applicable. Test duplicate submits, no report, expired history, quota denial, a provider timeout, two-owner isolation and refresh. Assert exactly one saved pair after success and no external tool calls.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F18.
```

[Phase map](#roadmap) · [Next feature](#f19)

<a id="phase-4"></a>

## Phase 4 · Scheduling and recovery

**Finish line** · A due task runs once logically, survives a failed dispatch and exposes delays.

[F19 Daily schedule editor](#f19) · [F20 Cloud due-task dispatcher](#f20) · [F21 Bounded retries](#f21) · [F22 Lost event and stalled worker recovery](#f22) · [F23 Scheduler health indicator](#f23)

<a id="f19"></a>

### F19 · Daily schedule editor

**Depends on** · [F08](#f08), [F12](#f12) · **Tracking** · GB-08

Let a user choose a local daily time and pause future work.

- **Implementation** — Persist wall time and IANA timezone, compute the next UTC occurrence, and validate the task version.
- **Technology** — Luxon, React, Express, MongoDB.
- **Free alternative** — Use native Intl to validate and display zones alongside the open-source time library. No calendar API is required.
- **Expected outcome** — A daily schedule displays the exact next local time and can be paused safely.

**Implementation prompt**

```text
Implement only F19 — Daily schedule editor in GreatBot (GB-08). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F08, F12 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Luxon, React, Express, MongoDB. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add PATCH /api/tasks/:id/schedule and matching controls with daily, pause and resume. Default to Asia/Kolkata, accept five-minute increments and show the server-computed nextRunAt in the chosen zone. Use calendar days. Choose the first valid local minute after a gap and the earlier match in a fold. Require version, invite, active agent and atomic capacity reservation. Pause clears nextRunAt and releases the slot. Disable associated schedules when an agent is disabled. Resume only after explicit action. Preserve manual execution while paused.

Handle late, invalid and repeated work plus visible status where applicable. Test 09:00 India equals 03:30 UTC, an exact-time save schedules tomorrow, invalid zones, DST transitions, stale edits, simultaneous enables at the cap and pause/resume. Ensure no schedule registration per task.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F19.
```

[Phase map](#roadmap) · [Next feature](#f20)

<a id="f20"></a>

### F20 · Cloud due-task dispatcher

**Depends on** · [F10](#f10), [F16](#f16), [F19](#f19) · **Tracking** · GB-08

Trigger work even when no page or laptop is running.

- **Implementation** — Use one five-minute Inngest cron to scan due tasks and create unique execution records.
- **Technology** — Inngest v4 cron, MongoDB, Luxon.
- **Free alternative** — Use the local Inngest Dev Server with a fake clock for tests. Only the hosted schedule provides the laptop-off demonstration.
- **Expected outcome** — A due task reaches the existing worker once logically, with no browser dependency.

**Implementation prompt**

```text
Implement only F20 — Cloud due-task dispatcher in GreatBot (GB-08). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F10, F16, F19 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Inngest v4 cron, MongoDB, Luxon. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Register greatbot-dispatch on */5 * * * * with one idempotent scan step. Keep only one production trigger. If scheduling is enabled, query at most 20 due tasks sorted by nextRunAt and recheck invitation, profile, current version and limits. Coalesce missed days to the latest due occurrence. Upsert daily:<taskId>:<UTC instant> under the owner before conditionally advancing nextRunAt. Record skipped occurrences. Publish the existing run event with its ID. Before start cancel obsolete snapshots, including paused daily tasks. Keep Run Now independent.

Handle late, invalid and repeated work plus visible status where applicable. Run overlapping scans at a fixed time and crash between insert and advancement. Verify one logical occurrence and correct next local day. Test multiple missed days, disabled trigger and a concurrent pause.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F20.
```

[Phase map](#roadmap) · [Next feature](#f21)

<a id="f21"></a>

### F21 · Bounded retries

**Depends on** · [F20](#f20) · **Tracking** · GB-08

Recover temporary failures without creating a retry storm or wasting model quota.

- **Implementation** — Keep one retry counter in MongoDB and dispatch retryable work when its deadline arrives.
- **Technology** — MongoDB conditional writes, Inngest, injectable clock.
- **Free alternative** — Use local clock-driven fixtures and HTTP stubs without a paid queue.
- **Expected outcome** — Transient failures recover on a bounded schedule or finish with an actionable status.

**Implementation prompt**

```text
Implement only F21 — Bounded retries in GreatBot (GB-08). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F20 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB conditional writes, Inngest, injectable clock. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement retry_wait, retryAt and safe error classification for the existing worker and dispatcher. Allow three claims total with five- then ten-minute delays. Honor Retry-After and upstream resets within 30 minutes of first start. Preserve the original scheduledFor and startedAt. Disable nested executor and model retries. Retry temporary total-source failures, not revoked access or invalid configuration. Commit usable partial output immediately for AI failure. Finalize exhausted records even if no future claim is valid.

Handle late, invalid and repeated work plus visible status where applicable. Advance fake time through temporary network failure, 429, eventual success, permanent denial and deadline expiry. Assert no early retry, no fourth claim, no repeated AI request for an already completed report and clear status reasons.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F21.
```

[Phase map](#roadmap) · [Next feature](#f22)

<a id="f22"></a>

### F22 · Lost event and stalled worker recovery

**Depends on** · [F21](#f21) · **Tracking** · GB-08

Handle the gap between writing to MongoDB and publishing an event, plus crashes during execution.

- **Implementation** — Use the existing scanner to reconcile pending dispatches and expired leases with guarded claims.
- **Technology** — MongoDB indexed queries, Inngest event IDs.
- **Free alternative** — Simulate transport loss and clock movement locally without an additional worker or monitor.
- **Expected outcome** — An interrupted run is recovered or terminalized without duplicate committed reports.

**Implementation prompt**

```text
Implement only F22 — Lost event and stalled worker recovery in GreatBot (GB-08). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F21 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB indexed queries, Inngest event IDs. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Extend the existing scanner, never add another cron. Find at most 20 queued records with missing or over-ten-minute-old dispatchAt, due retries and expired running leases. Atomically reserve a new dispatch generation, send a distinct transport event ID and acknowledge dispatchAt on success. Do not republish freshly dispatched rows in the same scan. Reclaim with a fresh claimId and check attempt and deadline limits. Reject all stale progress and terminal writes. Keep recovery available for accepted work when new daily scheduling is disabled. Log that a crash can repeat an external read even when the report write is unique.

Handle late, invalid and repeated work plus visible status where applicable. Simulate a crash after insert, a failed send, two concurrent recovery scans, a worker that stops after the model call and a late stale completion. Verify a single final report, no overwritten status and a bounded count of possible external calls.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F22.
```

[Phase map](#roadmap) · [Next feature](#f23)

<a id="f23"></a>

### F23 · Scheduler health indicator

**Depends on** · [F22](#f22) · **Tracking** · GB-09

Make a missed schedule visible before an interview.

- **Implementation** — Persist a timestamp for the last successful scan and expose a small authenticated status summary.
- **Technology** — MongoDB operations document, Express, React.
- **Free alternative** — Use the existing app and Inngest history instead of a paid uptime dashboard.
- **Expected outcome** — The user can tell whether the scheduler has checked recently.

**Implementation prompt**

```text
Implement only F23 — Scheduler health indicator in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F22 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB operations document, Express, React. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Update one dispatcher heartbeat after a successful scan, including scans with zero tasks. Retain last successful time on errors and record only a safe error code. Return lastDispatchAt to authenticated clients through /api/auth/me. Add a status component showing last successful check and a warning after 15 minutes. Distinguish never synced, disabled scheduling, delayed check and API unavailable. Do not expose private run details on /api/health.

Handle late, invalid and repeated work plus visible status where applicable. Test no heartbeat, empty scan, failed scan, disabled schedules and a stale value using an injected clock. Confirm the warning clears only after a fresh successful scan and remains private.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F23.
```

[Phase map](#roadmap) · [Next feature](#f24)

<a id="phase-5"></a>

## Phase 5 · Interface and interview experience

**Finish line** · A recruiter can explore a labeled example. An invited user can inspect a real run on mobile or desktop.

[F24 Public interactive sample](#f24) · [F25 Authenticated dashboard](#f25) · [F26 Near-live execution timeline](#f26) · [F27 Verified report viewer](#f27) · [F28 In-app completion notifications](#f28) · [F29 Responsive and accessible UI](#f29)

<a id="f24"></a>

### F24 · Public interactive sample

**Depends on** · [F01](#f01), [F02](#f02) · **Tracking** · GB-01

Let recruiters explore the product immediately without spending API quota or exposing private data.

- **Implementation** — Bundle a clearly labeled synthetic run, sample timeline and local filters on the landing route.
- **Technology** — React, Tailwind CSS, local JSON.
- **Free alternative** — Use the same static bundle on a free host or in the local Vite preview.
- **Expected outcome** — Anyone with the link can inspect a credible example safely and without a login.

**Implementation prompt**

```text
Implement only F24 — Public interactive sample in GreatBot (GB-01). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F01, F02 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, Tailwind CSS, local JSON. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Build the public /#/ route with an original, polished sample digest, status timeline, release and issue filters, and an invite-only sign-in action. Store a sanitized synthetic example in the web bundle. Mark it Sample data at all times. Keep all interactions local and provide a useful empty filter state. The public page must not request a session, workspace data, model output or real background work before the visitor explicitly signs in. Include a short description of the engineering problem this solves.

Handle loading, empty, error, retry and keyboard states where applicable. Load in a fresh signed-out browser, interact with every filter, then inspect network traffic to prove there are no private or provider requests. Test keyboard navigation, narrow width and unavailable login.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F24.
```

[Phase map](#roadmap) · [Next feature](#f25)

<a id="f25"></a>

### F25 · Authenticated dashboard

**Depends on** · [F07](#f07), [F08](#f08), [F09](#f09), [F11](#f11), [F23](#f23), [F24](#f24) · **Tracking** · GB-09

Give the owner one place to choose a task, launch work and review recent results.

- **Implementation** — Combine agent, task, schedule and recent-run queries in a responsive workspace.
- **Technology** — React, TanStack Query, Tailwind CSS.
- **Free alternative** — Use native tables, CSS and accessible HTML controls instead of paid templates or chart products.
- **Expected outcome** — An invited user can create a profile and task, run it and find previous results.

**Implementation prompt**

```text
Implement only F25 — Authenticated dashboard in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F07, F08, F09, F11, F23, F24 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, TanStack Query, Tailwind CSS. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Build /#/dashboard with a primary Run Now action, first-run onboarding, enabled agents, tasks, next local run, scheduler health and a recent-run list. Reuse existing forms and endpoints. Scope all query keys by authenticated identity. Show only totals supported by returned data and label page-limited counts. On a 202 open the selected run. Preserve login redirects and clear private cache on logout. Ensure one failing panel does not blank healthy panels.

Handle loading, empty, error, retry and keyboard states where applicable. Verify a new account, two agents, failed history, disabled agent, slow response, double click, sign-out and a different user signing in. Check buttons remain operable on mobile.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F25.
```

[Phase map](#roadmap) · [Next feature](#f26)

<a id="f26"></a>

### F26 · Near-live execution timeline

**Depends on** · [F11](#f11), [F25](#f25) · **Tracking** · GB-09

Show actual progress while controlling free hosting traffic.

- **Implementation** — Read ordered events by cursor and poll only while a visible run is active.
- **Technology** — TanStack Query, React, browser visibility events.
- **Free alternative** — Use manual refresh and existing JSON routes if automatic polling is temporarily paused.
- **Expected outcome** — An active run shows ordered progress and a completed run stops polling.

**Implementation prompt**

```text
Implement only F26 — Near-live execution timeline in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F11, F25 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use TanStack Query, React, browser visibility events. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Implement /#/runs/:id with status, attempt, scheduled time, actual start, duration and retry time. Poll detail and events every three seconds only while visible. Use after=lastSeq, merge by seq, slow to 15 seconds in retry_wait, honor rate limits and refetch on focus. Stop on terminal or access-denied status, then perform one final authorized timeline reconciliation on completion. Distinguish disconnected UI from worker failure. Keep a manual refresh action.

Handle loading, empty, error, retry and keyboard states where applicable. Use fake timers to verify hidden tabs stop polling, refocus catches up and terminal states stop requests. Test repeated events, missing sequence numbers, network recovery and a direct page reload.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F26.
```

[Phase map](#roadmap) · [Next feature](#f27)

<a id="f27"></a>

### F27 · Verified report viewer

**Depends on** · [F16](#f16), [F26](#f26) · **Tracking** · GB-09

Make every output easy to inspect and defend during an interview.

- **Implementation** — Render a structured digest with approved links, coverage dates and visible data-quality labels.
- **Technology** — React, native URL validation, server-generated Markdown.
- **Free alternative** — Use escaped text and a native copy button instead of a paid report renderer.
- **Expected outcome** — A reader can inspect the digest, follow its sources and recognize incomplete coverage.

**Implementation prompt**

```text
Implement only F27 — Verified report viewer in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F16, F26 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, native URL validation, server-generated Markdown. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add a report section on the run page that requests /api/runs/:id/report only when available. Use headings and escaped text. Link only to validated HTTPS GitHub URLs under the approved repository from the server source map. Show the coverage window, excluded or truncated categories, and separate AI summary, Source list only and No matching activity states. Show the failure reason when no report exists. Include a copy-as-Markdown action with an accessible fallback. Never render raw HTML.

Handle loading, empty, error, retry and keyboard states where applicable. Test valid, empty, partial, failed, not-ready and malicious-text fixtures. Verify arbitrary destinations are inert, source links match retrieved records and clipboard denial leaves selectable text.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F27.
```

[Phase map](#roadmap) · [Next feature](#f28)

<a id="f28"></a>

### F28 · In-app completion notifications

**Depends on** · [F25](#f25), [F26](#f26) · **Tracking** · GB-09

Let a returning user notice completed and failed runs without a mail service.

- **Implementation** — Derive badges from persisted terminal states and keep per-user acknowledgment locally.
- **Technology** — React, browser storage, existing run history.
- **Free alternative** — Use a session-only badge when persistent browser storage is unavailable.
- **Expected outcome** — A returning owner can find new results without enabling external notifications.

**Implementation prompt**

```text
Implement only F28 — In-app completion notifications in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F25, F26 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use React, browser storage, existing run history. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add an accessible notification badge and list based on recent terminal run IDs. Indicate success, partial result, cancellation or failure in text. Link to the correct run, allow marking it seen and deduplicate across polls and reloads. Namespace acknowledgments by current user, store no report text, handle unavailable storage and clear in-memory private data on logout. Avoid system notification permissions and email.

Handle loading, empty, error, retry and keyboard states where applicable. Simulate a run finishing while the tab is closed, repeated polling, out-of-order completion, a blocked storage API and switching users. Assert one notification per recent result and that history stays available after dismissal.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F28.
```

[Phase map](#roadmap) · [Next feature](#f29)

<a id="f29"></a>

### F29 · Responsive and accessible UI

**Depends on** · [F18](#f18), [F24](#f24), [F27](#f27), [F28](#f28) · **Tracking** · GB-09

Make the portfolio usable on a phone, a projector and a keyboard.

- **Implementation** — Standardize layout, focus handling, form feedback and visual hierarchy across existing screens.
- **Technology** — CSS, Tailwind, semantic HTML, Playwright.
- **Free alternative** — Use system fonts, browser accessibility tools and locally authored icons.
- **Expected outcome** — The complete demonstration is readable and operable on desktop and mobile.

**Implementation prompt**

```text
Implement only F29 — Responsive and accessible UI in GreatBot (GB-09). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F18, F24, F27, F28 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use CSS, Tailwind, semantic HTML, Playwright. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Improve only presentation and accessibility. Reuse components across public sample, workspace, task form, timeline, report and chat. Prioritize the next action, pair status colors with readable labels and keep timestamps legible. Add labeled inputs, visible focus, accessible dialogs with focus restoration, sensible tab order, reduced-motion support and polite announcements only on real state changes. Preserve routes, contracts and all existing interactions.

Handle loading, empty, error, retry and keyboard states where applicable. Check 360 px and 1280 px widths, 200% zoom, long repository names, loading and error states. Complete the main journey keyboard-only and document any remaining accessibility issue.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F29.
```

[Phase map](#roadmap) · [Next feature](#f30)

<a id="phase-6"></a>

## Phase 6 · Security, testing and performance

**Finish line** · Automated checks catch access failures, duplicate writes and regressions before deployment.

[F30 Security and privacy review](#f30) · [F31 Deterministic workflow tests](#f31) · [F32 End-to-end browser verification](#f32) · [F33 Performance and free-tier usage checks](#f33) · [F34 Automated quality checks](#f34)

<a id="f30"></a>

### F30 · Security and privacy review

**Depends on** · [F06](#f06), [F12](#f12), [F16](#f16), [F22](#f22), [F27](#f27) · **Tracking** · GB-11

Verify that a public URL cannot expose private records or turn the agent into an unrestricted tool.

- **Implementation** — Review data flow, access checks, tool boundaries, secret handling and safe failure paths.
- **Technology** — Express, Helmet, Zod, Supertest, local fixtures.
- **Free alternative** — Use local automated assertions and a manual diff review instead of paid security scanning.
- **Expected outcome** — The release has documented access, privacy and tool-permission evidence.

**Implementation prompt**

```text
Implement only F30 — Security and privacy review in GreatBot (GB-11). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F06, F12, F16, F22, F27 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Express, Helmet, Zod, Supertest, local fixtures. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Perform a defensive review of the local GreatBot code only. Trace owner checks through nested resources, OAuth session renewal, CSRF, JSON limits, security headers, private cache policy and production Inngest signing. Review provider minimization, revocation before external calls, output escaping and redaction of cookies and identifiers. Check compiled client assets for server-only configuration without printing any value. Fix only demonstrated gaps with small regression tests. Preserve normal loading and denial behavior.

Handle validation, error handling, access boundaries and UI regressions where applicable. Run the affected tests with fake secrets and two identities. Confirm no external action from untrusted text, no access after revocation and no private data in public responses or logs. List residual risks with file locations.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F30.
```

[Phase map](#roadmap) · [Next feature](#f31)

<a id="f31"></a>

### F31 · Deterministic workflow tests

**Depends on** · [F16](#f16), [F22](#f22), [F30](#f30) · **Tracking** · GB-12

Show that reliability claims survive repeatable failures.

- **Implementation** — Exercise schedules, atomic writes and provider failures against isolated fixtures and real database indexes.
- **Technology** — Vitest, Supertest, disposable MongoDB, injected clock.
- **Free alternative** — Use a local MongoDB Community test database and fake external adapters.
- **Expected outcome** — Repeatable tests exercise the failure behavior claimed in the demo.

**Implementation prompt**

```text
Implement only F31 — Deterministic workflow tests in GreatBot (GB-12). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F16, F22, F30 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Vitest, Supertest, disposable MongoDB, injected clock. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add focused unit and integration tests against the real service boundaries. Cover daily scheduling including India and DST, conflicting edits, duplicate UUIDs, simultaneous lease attempts, missing sends, expired leases, unknown source IDs, unavailable quota and disabled tools. Use the real indexed MongoDB _test database only, an injected clock, fake OAuth and a recorded publisher. Refuse destructive setup on other DB names. Keep live provider calls out. Fill uncovered tests without duplicating existing ones.

Handle validation, error handling, access boundaries and UI regressions where applicable. Run npm test and npm run test:integration twice. Show test counts, failures and skipped scenarios. Check deterministic ordering and data isolation, and verify that deliberately invalid input produces the expected safe error.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F31.
```

[Phase map](#roadmap) · [Next feature](#f32)

<a id="f32"></a>

### F32 · End-to-end browser verification

**Depends on** · [F29](#f29), [F31](#f31) · **Tracking** · GB-12

Verify that the dashboard, API and database work together as a user would experience them.

- **Implementation** — Exercise real routes and persisted data with an injected test identity provider and deterministic worker.
- **Technology** — Playwright, Chromium, test server and isolated MongoDB.
- **Free alternative** — Run Chromium locally without a paid device lab.
- **Expected outcome** — A repeatable browser journey covers the main portfolio story.

**Implementation prompt**

```text
Implement only F32 — End-to-end browser verification in GreatBot (GB-12). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F29, F31 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Playwright, Chromium, test server and isolated MongoDB. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Add Playwright coverage for signed-out sample, invited login, create agent and task, Run Now, close and reopen the run page, inspect verified links, edit and pause a schedule, chat, delete memory and log out. Use a test-only application factory and fixtures behind provider boundaries. Never add a production login bypass. Wait for visible states rather than fixed sleeps. Keep trace output sanitized and on failure only.

Handle validation, error handling, access boundaries and UI regressions where applicable. Run npm run test:e2e. Include a mobile sample and degraded AI scenario. Verify the frontend reaches the real application API and database. Confirm production mode cannot select test authentication. Report any untested cloud step separately.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F32.
```

[Phase map](#roadmap) · [Next feature](#f33)

<a id="f33"></a>

### F33 · Performance and free-tier usage checks

**Depends on** · [F26](#f26), [F31](#f31) · **Tracking** · GB-12

Collect evidence about API work, latency and cost without stressing a live service.

- **Implementation** — Measure locally with a fixed fixture size and inspect indexes, payloads and polling behavior.
- **Technology** — MongoDB explain, browser Network panel, Node performance APIs.
- **Free alternative** — Use local timing and database tools in place of hosted analytics.
- **Expected outcome** — The portfolio includes measured engineering evidence and an explicit usage budget.

**Implementation prompt**

```text
Implement only F33 — Performance and free-tier usage checks in GreatBot (GB-12). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F26, F31 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use MongoDB explain, browser Network panel, Node performance APIs. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Measure the existing due-task query, owner history and event cursor query in a disposable local fixture of 200 tasks and 1,000 runs. Inspect executionStats and pagination bounds. Record sample size, environment and elapsed times for repeatable reads. Count requests made by visible, hidden and completed run screens. Estimate monthly Inngest usage using actual step counts. Change only measured bottlenecks. Do not run load tests against cloud providers.

Handle validation, error handling, access boundaries and UI regressions where applicable. Repeat the same local checks after any fix. Report documents examined, payload sizes, request counts and before/after timings with limitations. Ensure no unbounded reads, accidental full-history refresh loops or new paid dependencies.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F33.
```

[Phase map](#roadmap) · [Next feature](#f34)

<a id="f34"></a>

### F34 · Automated quality checks

**Depends on** · [F31](#f31), [F32](#f32), [F33](#f33) · **Tracking** · GB-12

Make each change independently reviewable without requiring a paid CI service.

- **Implementation** — Run the same root checks locally and in a minimal GitHub Actions workflow when free allowance is available.
- **Technology** — GitHub Actions standard Linux runner, Node 24, MongoDB service, Playwright.
- **Free alternative** — Run the identical npm scripts locally if Actions is unavailable or its free allowance runs out.
- **Expected outcome** — A reproducible release check works locally and is ready for free CI.

**Implementation prompt**

```text
Implement only F34 — Automated quality checks in GreatBot (GB-12). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F31, F32, F33 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use GitHub Actions standard Linux runner, Node 24, MongoDB service, Playwright. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change billing or edit unrelated modules.

Create one CI workflow for pull requests and pushes using read-only repository permissions, a standard free-eligible Linux runner, Node 24, npm ci and an isolated MongoDB test service. Run typecheck, lint, unit, integration, build and browser scripts. Install Chromium dependencies only where needed. Use synthetic environment values, finite job timeouts and short artifact retention. Never require live credentials, paid runners, deployment steps or overage billing. Do not push to trigger a run without authorization.

Handle validation, error handling, access boundaries and UI regressions where applicable. Run the script sequence locally, validate workflow syntax and report CI status only if actually observed. Ensure a failing test fails the job and no step silently skips required suites.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F34.
```

[Phase map](#roadmap) · [Next feature](#f35)

<a id="phase-7"></a>

## Phase 7 · Deployment and demonstration

**Finish line** · A public URL, unattended execution record and evidence of your own engineering decisions are ready.

[F35 Single-origin cloud deployment](#f35) · [F36 Cloud worker registration and manual smoke test](#f36) · [F37 Laptop-off acceptance and rollback](#f37) · [F38 Interview portfolio and AI development story](#f38)

<a id="f35"></a>

### F35 · Single-origin cloud deployment

**Depends on** · [F24](#f24), [F30](#f30), [F31](#f31) · **Tracking** · GB-07

Put a polished sample and protected API at one stable public URL.

- **Implementation** — Package the web output with Express and bind the database and OAuth callback to the selected free host.
- **Technology** — Vercel Hobby or one Render Free web service, Atlas Free, GitHub OAuth.
- **Free alternative** — Use Render’s published shared outbound ranges if Vercel cannot reach Atlas under the approved access policy. Local preview is a rehearsal only.
- **Expected outcome** — The public sample and protected API share a working HTTPS origin.

**Implementation prompt**

```text
Implement only F35 — Single-origin cloud deployment in GreatBot (GB-07). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F24, F30, F31 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Vercel Hobby or one Render Free web service, Atlas Free, GitHub OAuth. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change cloud access or create resources without explicit authorization.

Prepare only the GreatBot web and API deployment. Verify authorization and free-plan eligibility before external changes. Build Vite into a dedicated generated directory, use hash routing, and export Express for Vercel or serve the generated assets and bind PORT for Render. Choose one origin. Configure separate production OAuth callback, database, indexes and environment names without exposing values. Keep AI and schedules disabled during initial verification. Never widen Atlas access, upgrade billing or publish without authorization. If blocked, prepare a reproducible local build and list the exact remaining steps.

Handle configuration errors, unavailable services and honest status reporting where applicable. Check the build, public page, hashed assets, /api/health, private route denial, sign-in and logout. Confirm no dev settings or fixture login in production. Record the real URL only when verified.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F35.
```

[Phase map](#roadmap) · [Next feature](#f36)

<a id="f36"></a>

### F36 · Cloud worker registration and manual smoke test

**Depends on** · [F35](#f35), [F22](#f22) · **Tracking** · GB-07

Prove a deployed job can run independently of the development server.

- **Implementation** — Sync the signed handler to a single production Inngest app, then verify one bounded real execution.
- **Technology** — Inngest Cloud Free, production API, eligible free AI account.
- **Free alternative** — Use manual Inngest app sync instead of host integration. The local server can validate code but cannot prove cloud execution.
- **Expected outcome** — A real cloud manual run finishes with saved evidence and no local worker.

**Implementation prompt**

```text
Implement only F36 — Cloud worker registration and manual smoke test in GreatBot (GB-07). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F35, F22 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Inngest Cloud Free, production API, eligible free AI account. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change cloud access or create resources without explicit authorization.

Inspect the selected release and free eligibility. With authorized production access, configure the production event and signing keys, remove INNGEST_DEV and sync /api/inngest. Confirm only greatbot-dispatch and greatbot-execute in one production app and no preview trigger. Verify signing stays enabled. Keep new daily tasks off. Enable AI only after confirming an eligible unpaid account and safe demo inputs. Submit one authorized manual digest against an approved repo with activity. Do not spend credits for retries or turn on a paid fallback.

Handle configuration errors, unavailable services and honest status reporting where applicable. Stop the local services. Trace acceptance, cloud invocation, stored report and verified source URLs. Distinguish an empty day, fixture and source-only result from real AI. Report exact missing access if unable to verify.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F36.
```

[Phase map](#roadmap) · [Next feature](#f37)

<a id="f37"></a>

### F37 · Laptop-off acceptance and rollback

**Depends on** · [F31](#f31), [F36](#f36) · **Tracking** · GB-13

Demonstrate autonomous scheduling and a safe way to stop it.

- **Implementation** — Compare scheduled, started and finished times against cloud history, then verify pause and recovery controls.
- **Technology** — Inngest history, production dashboard, MongoDB run record.
- **Free alternative** — Use provider dashboards and a sanitized local evidence note without buying monitoring.
- **Expected outcome** — A reproducible unattended execution record and a rollback procedure are available.

**Implementation prompt**

```text
Implement only F37 — Laptop-off acceptance and rollback in GreatBot (GB-13). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F31, F36 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Inngest history, production dashboard, MongoDB run record. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change cloud access or create resources without explicit authorization.

Review release authorization and current limits. Enable the production schedule flag only for the approved demo. Set one daily run at least ten minutes ahead on a valid boundary. Record the UTC occurrence and next local time. Prepare instructions for an operator to shut down the development computer before the due time. After it returns, compare Inngest history and the MongoDB run. Pause the schedule, verify no new due work on a controlled check and record how to disable AI, pause both functions and restore the prior build. Do not actually roll back a healthy release.

Handle configuration errors, unavailable services and honest status reporting where applicable. Record a redacted run ID, scheduledFor, startedAt, finishedAt, calculated delay, next occurrence and evidence of local shutdown. If the offline interval or authorization is unavailable, leave this check pending. Never substitute a mock for proof.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F37.
```

[Phase map](#roadmap) · [Next feature](#f38)

<a id="f38"></a>

### F38 · Interview portfolio and AI development story

**Depends on** · [F34](#f34), [F37](#f37) · **Tracking** · GB-14

Show what you personally designed, debugged and verified with an AI assistant.

- **Implementation** — Turn a verified run, a real failure and a reviewed code change into a short technical walkthrough.
- **Technology** — Markdown, GitHub README, browser screenshots or local screen recording.
- **Free alternative** — Use built-in screen capture and a local Markdown preview. No subscription or paid domain is needed.
- **Expected outcome** — An interviewer can follow the engineering decisions and verify the demonstrated behavior.

**Implementation prompt**

```text
Implement only F38 — Interview portfolio and AI development story in GreatBot (GB-14). Inspect the workspace, Git status if initialized, AGENTS.md, relevant modules and tests first. Confirm F34, F37 or equivalent behavior exists. If missing, report that dependency instead of implementing it here.

Keep the existing strict TypeScript MERN conventions. Use Markdown, GitHub README, browser screenshots or local screen recording. Keep changes small, modular and maintainable. Preserve working features and public contracts. Use ₹0 services only and protect secrets. Do not publish, change cloud access or create resources without explicit authorization.

Update the project presentation with the actual deployment status, sanitized example, local setup, architecture, constraints and a two-minute demo script. Document one specific AI suggestion, the decision you made, the diff you reviewed and a regression test that supports it. Explain retries, auth, quotas and degraded UI in plain language. Use observed figures only. Keep screenshots free of identities, cookies, keys and private URLs. Add one accurate résumé bullet. Do not publish or send anything externally without permission.

Handle configuration errors, unavailable services and honest status reporting where applicable. Check every claimed feature against the release evidence. Open the public link signed out, rehearse the demo with a quota failure and distinguish sample, live and recorded screens. List any unsupported claim you removed.

Run relevant checks and regression tests. Report changed files, exact results, remaining issues and any checks you could not run. Update the feature evidence in the issue and session notes. Stop after F38.
```

[Phase map](#roadmap) · [Deploy](#deploy)

<a id="deploy"></a>

## Free deployment runbook

Use one application host, one managed database and one scheduler. Run through this section with F35–F37. Check every plan again on deployment day.

### 1. Select one host and establish an approved database path

- **Restricted source addresses preferred** — One Render Free web service can host the compiled Vite directory and Express API. Use its [Outbound tab](https://render.com/docs/outbound-ip-addresses) to obtain all listed regional CIDRs. They are shared by other customers. Review these ranges before approving any Atlas access list change. Bind Express to [0.0.0.0 and the provided PORT](https://render.com/docs/web-services), serve API routes before static assets and use hash routes in the browser. The free service can sleep after 15 idle minutes and cold starts can delay jobs. Its 750 monthly instance hours are shared per workspace. A 31-day month has 744 hours, leaving very little room for other services. Use real scheduled work only, no artificial keep-alive traffic.
- **Vercel path** — At the repository root export Express from `src/index.ts` and build the Vite workspace into a dedicated generated `public/` directory. Follow the [Express deployment guide](https://vercel.com/docs/frameworks/backend/express). [Static egress](https://vercel.com/docs/connectivity/static-ips) is a paid capability. Do not open Atlas globally to solve connectivity by default. If the current policy blocks the connection, choose the restricted-range option or keep the live workspace disabled until an approved route exists.
- Use separate least-privilege database credentials and database names for local, test and production. Require TLS, create indexes before registering workers, share a small connection pool and keep secrets server-side. No public technical demo needs real user data.

### 2. Prepare the release

Run from the root after the scripts exist. Use `npm install` for initial lockfile creation, then `npm ci` for clean builds. If a suite is pending on the weekend route, record that and execute its critical scenarios manually before preview. The complete release must pass all suites.

```powershell
npm ci
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
npx playwright install chromium
npm run test:e2e
```

Use the root build command on the selected host. On Render define `npm start` to launch the compiled production Express listener. On Vercel use the root Express entry and static output. Verify public assets and `/api/health` on the assigned HTTPS domain. Use a separate production OAuth registration with `https://<host>/api/auth/github/callback`. For development use `http://localhost:5173/api/auth/github/callback` and the Vite proxy to port 3000.

### 3. Set production environment values

Example names only. Use the provider dashboard for values, keep real secrets out of Git and never expose them via `VITE_*`. Only configure keys for the selected provider. The example assumes the Google adapter.

```dotenv
NODE_ENV=production
APP_ORIGIN=https://<assigned-host>
MONGODB_URI=<least-privilege-production-uri>
SESSION_SECRET=<at-least-32-random-bytes>
GITHUB_CLIENT_ID=<production-oauth-id>
GITHUB_CLIENT_SECRET=<production-oauth-secret>
ALLOWED_GITHUB_IDS=<approved-numeric-id>
ALLOWED_REPOS=langchain-ai/langchainjs
INNGEST_EVENT_KEY=<production-event-key>
INNGEST_SIGNING_KEY=<production-signing-key>
GOOGLE_API_KEY=<eligible-unpaid-project-key>
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_SECONDARY_MODEL=gemini-3.1-flash-lite
AI_ENABLED=false
SCHEDULES_ENABLED=false
```

Remove `INNGEST_DEV` entirely in production. Initialize the UI with a safe message while a capability is disabled. Review [the full deployment walkthrough](docs/16-deployment.md) for local setup.

### 4. Sync once and prove it

Register `https://<host>/api/inngest` using [Inngest sync](https://www.inngest.com/docs/deploy/vercel) or the dashboard’s manual sync. Keep signature verification enabled and the endpoint reachable independently of browser cookies. Verify one dispatcher and one executor. No production schedules in previews. Enable AI only after checking terms, allowance and input policy. Redeploy changed settings and run a manual digest. Enable daily scheduling only after that succeeds.

Choose a valid five-minute boundary at least ten minutes ahead. Save the due timestamp. Stop local services and power off the development computer before that time. Later compare scheduler history with MongoDB and the dashboard. Save the observed start delay, report mode and next due time. A background job can be late. A page left open or a manually triggered result does not prove this test.

### 5. Keep ₹0 enforceable

| Control | Initial policy and response |
|---|---|
| Inngest | [Free plan](https://www.inngest.com/pricing) lists 50,000 monthly executions and five concurrent steps. One scan every five minutes is 8,928 scans in 31 days. With one step per scan, estimate 17,856 executions before task runs, retries and additional steps. Verify actual usage. [Vercel Hobby cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) allows only daily frequency with hourly precision. |
| GitHub | Two reads per normal digest. Public REST access generally allows 60 unauthenticated requests per hour per originating IP. Use 30 reads per rolling hour across this app, respect remaining quota and reset headers, and expect other users of shared egress to affect availability. |
| AI | Cap at 20 total requests per UTC day across tasks and chat, or a lower account limit. Count secondary calls. On exhaustion return source-only output or an explicit chat pause. |
| User access | Five manual runs and five messages per invited user per UTC day. One enabled daily task per user, three worldwide for this demo. Keep concurrency at two workers. Quotas apply to the server, independent of disabled buttons. |
| Spend controls | Avoid auto-renewing trials, paid fallbacks and paid runners. Keep pay-as-you-go disabled. If a free limit is reached, pause, cache or wait for reset. Usage counters reduce load but do not replace billing controls. |

If a deployment fails, disable new schedules, stop AI calls, pause both Inngest functions if necessary and restore the last verified build. Resync that build and reconcile open run IDs before resuming. Do not erase evidence or replay every task blindly.

<a id="checks"></a>

## Final testing and live demonstration checklist

Mark each item with a real result, UTC timestamp and sanitized evidence. Use [the full acceptance matrix](docs/15-testing.md) for edge cases.

- [ ] A clean install, type check, lint, unit, integration, production build and browser suite succeed. CI status is recorded separately from local results.
- [ ] Signed-out sample works on desktop and mobile. Filtering it makes zero live workspace or model requests.
- [ ] Invited login, denial, revocation, logout, CSRF and two-owner isolation work. Browser and logs expose no secrets.
- [ ] Two enabled profiles have separate tasks, histories, chat and saved preferences. Deleting a preference changes the next prompt.
- [ ] Duplicate manual requests return the same logical run. Duplicate scheduled delivery, lost publish and expired lease yield one committed result.
- [ ] A real GitHub digest has working citations, the expected window and correct coverage warnings. An empty day, quota failure and provider timeout show the correct distinct states.
- [ ] Local-time conversion, pause/resume, missed runs, deadline and retry exhaustion are covered. A stale worker cannot overwrite the result.
- [ ] Timeline refresh, hidden-tab behavior, status badge, keyboard focus, narrow screens and retry feedback are verified.
- [ ] The production public URL, OAuth callback, signed handlers, next execution and fresh dispatcher heartbeat are verified.
- [ ] A cloud execution finishes with the development computer off. Record the due time, actual start, finish, delay and a redacted run ID.
- [ ] The current billing pages show no paid plan or paid usage for this project. Document actual limits and how to stop work.
- [ ] The README states which results were live, synthetic, degraded or still pending. No fabricated benchmarks, uptime percentages or customer claims.

<a id="demo"></a>

## Two-minute interview walkthrough

| Time | Show | Engineering point |
|---|---|---|
| 0–15 s | Public sample and a source link | Explain the user problem and guest boundary. |
| 15–35 s | Sign in, pick an agent and schedule a repository | Explain ownership, UTC storage and local calendar time. |
| 35–55 s | Run Now, leave the page, reopen its timeline | Explain acceptance, idempotency and a signed worker. |
| 55–80 s | A previously recorded unattended run with timestamps | Explain the proof, observed delay and how recovery works. |
| 80–100 s | Ask about the report, change one preference, show a labeled quota fixture | Explain grounding, memory isolation and honest failure behavior. |
| 100–120 s | Show one reviewed AI-generated diff and its test | Explain what the assistant suggested, how you evaluated it and what you personally changed. |

### Record your contribution

For one real decision, keep a short note like the following. Replace placeholders with observations.

- **Problem** — [A behavior you observed and could reproduce.]
- **AI assistance** — [Feature ID, assistant and specific suggestion.]
- **My decision** — [What you accepted, rejected or changed, with a reason.]
- **Proof** — [Failing check before the fix, passing result afterwards and a safe evidence reference.]
- **Tradeoff** — [Remaining limitation and when you would revisit it.]

**Résumé wording after verification** — Built and deployed a TypeScript MERN assistant that produces scheduled, source-linked GitHub digests. Used LangChain for structured summaries and Inngest for background execution, then tested duplicate delivery, interrupted runs and free-tier quota failures.

Use only demonstrated clauses. Keep optional commercial integrations outside this project. For detailed supporting contracts, return to the [handbook](README.md).
