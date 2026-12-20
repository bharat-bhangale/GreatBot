# Development session log

Append one concise entry after each work session. Begin the next session by reading the newest entry and inspecting the actual working tree. Treat the log as a handoff, not proof that a test still passes.

**Initial state** · Documentation package prepared. No application code, cloud resources or application test results are claimed. Start at [F01](../ZERO_COST_BUILD_GUIDE.md#f01) in GB-01.

## Entry template

```markdown
### YYYY-MM-DD · Local time and timezone · FXX / GB-XX · Short outcome

- Starting commit and branch, or no Git repository yet
- Goal and acceptance criterion
- Files or modules changed
- AI suggestion, my review, the decision and why I made it
- Commands run, exact pass/fail result and skipped checks
- Evidence, such as a redacted run reference and UTC timestamps
- Open risk or blocker
- Next issue and first action
```

## Paste-ready restart prompt

```text
Read AGENTS.md, the latest docs/SESSION_LOG.md entry, docs/ISSUES.md and the relevant specification. Inspect the current tree and Git status. Reconcile stale notes with actual code, say what is already verified, and resume only the active feature ID. If a prerequisite is missing, report it and stop at that boundary. Preserve unrelated work. Run the narrowest meaningful test before and after the change. Record the evidence and next action before ending the session.
```

Exclude credentials, cookies, user data, private dashboard links, complete prompts and raw provider responses.

### 17 December 2026 · Documentation update · ₹0 portfolio workflow

- The workspace contained documentation only and had no Git metadata. Replaced the project-wide prompt with a feature guide, a linked prompt index and one evidence row per feature. Revised the weekend route and hosting alternatives.
- Validation used a local Node Markdown parser and link assertions. All seven phases, 38 distinct prompt blocks, per-feature fields, issue links, prerequisite order and the weekend sequence passed. All 27 external guide URLs responded. Reachability does not establish account eligibility.
- No application checks or deployments ran. All implementation features remain open. Begin with F01 and review the workspace and Node version before scaffolding.

<a id="f01"></a>

### 17 December 2026 · 08:19 IST · F01 / GB-01 · Workspace verified

- Started with documentation only, no Git repository and no existing modules, lockfile or tests. Scope was a local shell and two development listeners. No Git initialization, external publishing, cloud resources or provider keys.
- Added root npm workspaces, one lockfile, Node 24 selection, shared strict compiler options, ESLint and generated-file ignores. Added the React/Vite shell in `apps/web`, Express app, listener and startup tests in `apps/api`, and a browser-safe package in `packages/shared`. Updated the README and issue evidence.
- Kept HTTP binding in the local entry so importing the production app cannot start another listener. Used Node 24’s native TypeScript execution for that entry. Vite resolves shared source in development and consumes the compiled output during the build.
- Windows defaulted to Node 26.13.0. Used SHA-256-verified portable Node 24.24.0 with npm 11.21.3 for this session without changing the system PATH. To select it on this machine in a fresh PowerShell session, run `$env:Path = "$env:LOCALAPPDATA\GreatBot\runtimes\node-v24.24.0-win-x64;$env:Path"` and check `node --version`.
- Root `npm.cmd install --no-fund` succeeded. Two clean-install attempts hit transient Windows EBUSY directory locks. With `$env:UV_THREADPOOL_SIZE = "1"` in the verification process, `npm.cmd ci --no-fund --prefer-offline` succeeded, 233 packages added, 237 audited, zero vulnerabilities reported. The lockfile SHA-256 was unchanged. `npm.cmd ls --depth=0` resolved all three workspaces.
- `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test` and `npm.cmd run build` each exited 0. Vitest passed 3/3 in one file covering the exported app on an ephemeral port, malformed PORT and occupied PORT. Builds emitted shared declarations and JS, the API app without a listener, and the Vite bundle.
- `npm.cmd run dev` started localhost:3000 and localhost:5173. The unregistered Express path returned 404 as expected. Headless Chrome returned HTTP 200 and rendered the empty workspace at 360 and 1280 px with no page exceptions or horizontal overflow. Importing the built API while the listener ran exited normally.
- Ctrl+C and Windows batch confirmation stopped both processes. Independently holding 3000 or 5173 caused the root command to exit 1, name the occupied port and release the sibling port. Both ports were successfully rebound after testing.
- No separate integration or E2E npm scripts exist at F01. Browser checks were manual smoke automation outside the repository. F02 configuration, health endpoint and proxy remain unimplemented. Next feature is F02 when requested.

<a id="f02"></a>

### 17 December 2026 · 08:34 IST · F02 / GB-01 · Configuration and health verified

- Started from clean branch `Configuration-and-health-check` at `e6a1109`. Confirmed the F01 workspaces and 3/3 baseline tests before editing. Used Node 24.24.0 and npm 11.21.3.
- Added API-only Zod 4.6.7, typed startup validation, optional root `.env.local` loading, a blank-key template, artifact ignores, an Express liveness route, Vite proxy and a React status with Retry. The README describes the flags and local defaults.
- Kept key-free local startup and required an explicit HTTPS origin in production. Chose exact string matching so literal `false` cannot enable a provider. Invalid startup reports field names without printing input. The health handler never contacts providers.
- Root `npm.cmd ci --no-fund --prefer-offline` with `UV_THREADPOOL_SIZE=1` added 234 packages, audited 238 and reported zero vulnerabilities. The updated lockfile was unchanged by the clean install. `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test` and `npm.cmd run build` exited 0. Vitest passed 33/33 in two files. The compiled API loaded independently, and the example environment parsed with both flags off.
- `npm.cmd run dev` returned HTTP 200 and exactly `{"ok":true}` on ports 3000 and 5173 at `/api/health`, with defaults and with synthetic service keys. With `PORT=3001`, direct and proxied checks also passed. Ctrl+C stopped the servers. Rebinding 3000, 3001 and 5173 succeeded.
- Verified synthetic markers were absent from startup failure output, health responses and all three browser build assets. Git ignores local environment files, coverage and browser artifacts while leaving `.env.example` trackable.
- External headless Chrome smoke checks at 360 and 1280 px preserved the empty state without overflow or exceptions. A delayed simulated 503 displayed the unavailable state. Retry reached the real API. No dedicated integration or E2E npm scripts exist yet. No provider, database or cloud readiness was tested.
- F02 complete. GB-01 stays open for F24. F03 database work is outside this change.

<a id="f03"></a>

### 17 December 2026 · 08:49 IST · F03 / GB-02 · Database connection and indexes verified locally

- Started from clean branch `Database-connection-and-indexes` at `ffe6a8a`. Confirmed F02 and 33/33 baseline tests. Used Node 24.24.0 and npm 11.21.3.
- Added optional server-only `MONGODB_URI` validation and a shared Mongoose connection promise with a five-second server selection timeout and a pool limit of five. When configured, the API waits for all 12 application indexes before listening. The shell still works without MongoDB. Failed initialization releases the connection and permits retry.
- Root `npm.cmd ci --no-fund --prefer-offline` with `UV_THREADPOOL_SIZE=1` added 283 packages, audited 287 and reported zero vulnerabilities. The lockfile stayed unchanged. Typecheck, lint and build passed. `npm.cmd test` passed 39/39 and `npm.cmd run test:integration` passed 6/6.
- Used MongoDB Community 9.0.4 through `mongodb-memory-server-core` on loopback, with fresh temporary storage and generated names ending in `_test`. Verified the name guard, shared promise and pool, shutdown, recovery after connection and index failures, and index definitions including TTL. A task, run and event survived reconnect. MongoDB rejected duplicate owner/run keys and event duplicates with code 11000. Another owner could reuse the key. A conflicting index build preserved both existing records.
- With a separate disposable database, `npm.cmd run dev` initialized 2 task, 6 run and 4 event indexes besides `_id`. Direct and proxied health returned HTTP 200 and only `{"ok":true}`. Stopped both servers and the temporary database and confirmed their ports were free. An unavailable MongoDB endpoint caused exit 1 before listening without printing a synthetic credential.
- No shared database was cleaned. Atlas connectivity and eventual TTL deletion were not tested. No `test:e2e` script exists. GB-02 remains open for F04 shared API validation, which was not started.

<a id="f04"></a>

### 17 December 2026 · 09:00 IST · F04 / GB-02 · Shared API validation verified locally

- Started on clean branch `Shared-API-validation` at `e193983`. Confirmed the F01 workspaces, F02 configuration and health, and 39/39 baseline tests. Used Node 24.24.0 and npm 11.21.3.
- Shared strict Zod writes, public resources, inferred DTOs, IDs, time zones, run states, health and error envelopes through `@greatbot/shared`. The Mongoose run model uses the shared states. Server and browser both validate health. Development uses the workspace source and production uses the compiled package.
- Added optional `ALLOWED_REPOS` with exact lowercase matching. Missing configuration approves no repositories. Invalid configuration exited 1 without printing a synthetic marker. Node accepted ambiguous time zone abbreviations during a check, so the shared validator requires a named path or UTC/GMT. Tests cover this distinction.
- Added request IDs, a 16 KiB JSON limit and one Express error mapper. Disposable test routes exercised Zod rejection and simulated Mongoose and MongoDB errors, including duplicate keys, network failures and unexpected errors. No agent or task routes were published.
- Root `npm.cmd ci --no-fund --prefer-offline` installed 283 packages, audited 287 and reported zero vulnerabilities. The updated lockfile stayed unchanged. Typecheck, lint and build exited 0. `npm.cmd test` passed 105/105 across four files. `npm.cmd run test:integration` passed 6/6 on isolated MongoDB Community 9.0.4.
- `npm.cmd run dev` served health (200 and only `{"ok":true}`), malformed JSON (400) and an unknown API path (404) on 3000 and 5173. Six unique request IDs matched the error bodies where applicable. The built API returned 415 for unsupported encoding. Stopped the dev processes and successfully rebound both ports.
- Headless Chrome showed the reachable and empty states and ran agent, task, status, time zone and API error checks with no Node globals. Inspected 111 parsed production web modules including the shared contracts. No Node built-ins, API modules or browser external shims were found.
- No dedicated `test:e2e` script exists. Atlas and external services were not used. F03 and F04 satisfy GB-02 locally. Stopped at F04. F05 sign-in remains open.

<a id="f05"></a>

### 17 December 2026 · 20:50 IST · F05 / GB-03 · GitHub sign-in and logout verified locally

- Started on clean branch `GitHub-sign-in-and-logout` at `d98d21f`. Confirmed F03 and F04 with 105/105 existing API and contract tests and 6/6 isolated MongoDB tests. Used Node 24.24.0 and npm 11.21.3.
- Added server-only GitHub settings, a unique numeric-string user identity, a session expiry index and connect-mongo on the existing MongoDB pool. The four auth routes use state, S256 PKCE, fixed redirects, an atomic one-use pending session and a rotated 24-hour session. The React account control reads the shared current-user contract. Dispatcher time is null until the scheduler feature.
- Root `npm.cmd ci --no-fund --prefer-offline` installed 297 packages, audited 301, reported zero vulnerabilities and preserved the updated lockfile. Corrected a header fixture type caught by TypeScript. Final typecheck, lint and production build exited 0. `npm.cmd test` passed 120/120 in four files and `npm.cmd run test:integration` passed 18/18 in two files.
- The 12 auth cases injected GitHub responses and used isolated MongoDB Community 9.0.4. Verified ID-based acceptance, denial and revocation, session persistence, expiration, wrong and replayed state, concurrent callbacks with one exchange, cancellation, missing code, provider failures and unexpected scopes. Verified origin and CSRF rejection, logout, cookie settings and Secure behind a simulated trusted loopback TLS proxy. The fake token was absent from response bodies, headers and stored user/session records.
- The browser automation connection was unavailable. A temporary jsdom harness loaded the compiled React bundle against a loopback-only fake login flow. It showed the sign-in link, signed-in identity, empty workspace and denial message. Clicking sign-out returned the UI to signed-out and the API to 401. No jsdom dependency was added to the repository.
- With auth omitted, `npm.cmd run dev` served 200 and exactly `{"ok":true}` on ports 3000 and 5173. All four auth routes returned 503 without cookies on both ports. Incomplete configuration exited 1 before listening without printing a synthetic secret. The client build contained no tested credential markers. Stopped the local servers and rebound both app ports and the temporary fixture port.
- No `test:e2e` script exists. Live GitHub OAuth, Atlas, real-browser behavior and a deployed TLS proxy remain unverified. No external app was registered or published. Stopped after F05. GB-03 remains open for F06.

<a id="f06"></a>

### 17 December 2026 · 21:15 IST · F06 / GB-03 · Workspace ownership and request protection verified locally

- Started on clean branch `Resource-ownership-and-request-protection` at `6042f6b`. Confirmed F05 with 120/120 baseline fast tests and 18/18 integration tests. Used Node 24.24.0 and npm 11.21.3.
- Centralized session expiry, current user and invite checks, Origin comparison and session-bound CSRF validation for the account and workspace routes. Added validated owner, resource and parent filters. The same-origin web client sends the current session token on writes and strips it on reads. OAuth entry and callback remain before the guard.
- Added Supertest and its types as API dev dependencies. Root `npm.cmd ci --no-fund --prefer-offline` with `UV_THREADPOOL_SIZE=1` installed 321 packages, audited 325 and reported zero vulnerabilities. The lockfile stayed unchanged. Corrected strict typing of request options, query results and redirect headers. Final typecheck, lint and build exited 0. `npm.cmd test` passed 128/128 in five files and `npm.cmd run test:integration` passed 26/26 in three files.
- Eight new integration cases used independent cookie clients, fake GitHub responses, isolated MongoDB Community 9.0.4 and test-only task and run routes. The owner could read and update a run. A second user saw an empty list and received the same safe 404 for a foreign object as for a missing record. A mismatched parent returned 404. Invalid IDs returned 400, missing login 401, and revoked invites or invalid write protection 403. The tests covered POST, PUT, PATCH and DELETE, including cross-session tokens. Eight web client tests verified request options and blocked off-origin and non-API destinations.
- With auth disabled, `npm.cmd run dev` returned 200 and only `{"ok":true}` at both health URLs, preserved 503 for unconfigured auth and returned 404 for the unregistered Inngest path. Vite served the shell and client modules without cookies. Stopped both processes and rebound ports 3000 and 5173.
- No `test:e2e` script exists. No live OAuth, Atlas, browser automation or Inngest signature verification was run. The resource handlers remain test fixtures. Production task, chat and report routes belong to later features. GB-03 is verified locally. Stopped before F07.

<a id="f07"></a>

### 17 December 2026 · 21:50 IST · F07 / GB-04 · Multiple agent profiles verified locally

- Started on clean branch `Multiple-agent-profiles` at `baf2487`. Confirmed F06 with 128/128 baseline fast tests and 26/26 integration tests. Used Node 24.24.0 and npm 11.21.3.
- Added protected list, create, detail and partial update routes, a shared page schema, two indexes and a server-owned `github.read` grant. The signed-in UI has editable example instructions, model data-use guidance, profile cards, confirmation before disabling and explicit re-enable. A name-only edit now sends only the name.
- Four new API integration tests used isolated MongoDB Community 9.0.4, two cookie clients and fake GitHub. Verified persistence across sign-ins, field and tool rejection, ownership, CSRF, pagination and indexes. Repeated disable paused only active schedules matching both owner and agent, cleared the next occurrence and advanced the task version once. Re-enable left schedules paused.
- Standalone MongoDB uses separate writes. A failure after pausing schedules could leave the profile enabled. Retrying disable skips already paused schedules. The UI blocks simultaneous submissions. POST has no server-side replay key.
- Added jsdom as a web development dependency. Root `npm.cmd ci --no-fund --prefer-offline` with `UV_THREADPOOL_SIZE=1` installed 357 packages, audited 361 and reported zero vulnerabilities. The updated lockfile stayed unchanged. Final typecheck, lint and build exited 0. `npm.cmd test` passed 132/132 across six files. `npm.cmd run test:integration` passed 30/30 across four files.
- Four new React tests covered empty and invalid forms, pending and duplicate submissions, failed saves retaining the draft, edit, disable, enable, retry and session loss. A separate jsdom check loaded the compiled React app against compiled Express and disposable MongoDB. Created Scout and Triage, reloaded, edited Scout, disabled Triage, reloaded again and verified separate instructions and states. Signing out removed private cards.
- `npm.cmd run dev` served health with HTTP 200 and only `{"ok":true}` through 3000 and 5173. With authentication omitted, both agent list requests returned 503 AUTH_UNAVAILABLE. Vite served the shell and profile modules. Stopped both servers and rebound both ports. No dedicated `test:e2e` script exists. Live GitHub, Atlas and a real browser were not tested. No model calls or deployment. GB-04 stays open for F08. Stopped after F07.

<a id="f08"></a>

### 17 December 2026 · 22:05 IST · F08 / GB-04 · Task creation and assignment verified locally

- Started on clean branch `Task-creation-and-assignment` at `1a9e0bb`. Confirmed F07 and ran the baseline (132 fast and 30 integration tests passed). Used Node 24.24.0, npm 11.21.3 and disposable MongoDB Community 9.0.4 databases ending in `_test`. Root `npm.cmd ci --no-fund --prefer-offline` succeeded without lockfile changes.
- Added protected task list, detail, create and version-checked edit. The form uses authenticated agents and repository choices. Saved assignments keep a fixed agent. The server checks eligibility and the repository on each write. See [task API](07-api-specification.md#task-assignments) and [standalone database limitation](06-database-design.md#example-task).
- Five new API tests covered persistence, two users, forged or disabled agents, CSRF, unapproved repositories, field limits, pagination and conflicting edits. Concurrent writes produced one 200 and one 409. The save check recorded zero runs, events, injected provider calls and global fetch calls.
- Four new React tests covered form validation, pending and failed saves, draft recovery and loading states. A separate jsdom check used the compiled web and API builds, fake OAuth and real local MongoDB. After refresh the task showed Scout, `example/repo`, schedule off and v1. A competing PATCH left the draft intact. Explicit reload and save reached v3, confirmed on refresh. Signing out removed the tasks.
- `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test` (136/136 in seven files), `npm.cmd run test:integration` (35/35 in five files) and `npm.cmd run build` passed. `npm.cmd run dev` served health (200) and protected tasks (503 `AUTH_UNAVAILABLE` without auth configuration) on ports 3000 and 5173. Vite served the shell and both task modules (200). Stopped both servers and verified both ports could be rebound.
- No `test:e2e` script. No real browser, live GitHub, Atlas or deployment checks. GB-04 verified locally. Stopped at F08. Next planned work is F09 / GB-05.

<a id="f09"></a>

### 18 December 2026 · 07:18 IST · F09 / GB-05 · Run Now and durable enqueue verified locally

- Started on clean branch `Run-Now-and-durable-enqueue` at `9b3fbb1`. Confirmed F08 with 136 fast and 35 integration tests passing. Used Node 24.24.0, npm 11.21.3 and disposable MongoDB Community 9.0.4 databases ending in `_test`.
- Added [manual enqueue](07-api-specification.md#manual-enqueue), a shared receipt schema and a per-task Run Now control. The open page reuses its UUID for uncertain retries. Successful acceptance clears the key for the next intentional request. Missing event configuration leaves requests queued locally.
- Added Inngest 4.28.0. The first install reported seven audit findings. Scoped the Zod override to Inngest and resolved compatible OpenTelemetry packages in the lockfile. Verified the actual v4 sender through a stubbed fetch. Final `npm.cmd ci --prefer-offline --no-fund` installed 526 packages. `npm.cmd ls --all` passed and `npm.cmd audit` reported zero vulnerabilities. npm warned about a deprecated transitive package and an unapproved protobufjs install script. No script approval was added.
- Seven new API tests verified three concurrent requests produced one snapshot and one publish after insertion, duplicate-key reload, replay after edits, fresh keys, owner and profile checks, exact repository approval, CSRF and input rejection. A database failure sent nothing. Failed sends, a 1.5-second timeout and a failed acknowledgement returned 202 with a queued ID and no dispatch timestamp. The SDK event data contained only `runId`.
- Two new React tests covered rapid clicks, visible pending state, retry after a lost response and 503, new keys, unavailable assignments and session loss. A compiled React/Express smoke check used jsdom, fake OAuth and no event key. Dropped the first 202 response, retried with the same key and confirmed one record. A new request returned a different ID. Both queued rows survived closing the simulated browser and reconnecting to MongoDB. No external requests were made during the smoke check.
- `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd test` (138/138 in seven files), `npm.cmd run test:integration` (42/42 in six files) and `npm.cmd run build` passed. With `npm.cmd run dev`, direct and proxied health returned 200, unconfigured enqueue returned 503 `AUTH_UNAVAILABLE`, and Vite served the shell and task modules. Stopped the servers and rebound ports 3000 and 5173.
- No dedicated `test:e2e` script. No real browser, live GitHub, Atlas, hosted Inngest or deployment checks. Acceptance does not confirm execution. GB-05 remains open for F10 and F11. Stopped after F09.

<a id="security-limits"></a>

### 18 December 2026 · GB-11 · Login and manual enqueue safeguards

- Started from develop at `232d475` after authorization for the security prerequisite. MongoDB enforces rolling login and daily manual limits. Each retry shares a reservation. A failed insert reserves its key until reset so retries remain possible.
- On Node 24.24.0, typecheck, lint, 138 fast tests, 44 isolated integration tests and build passed. Concurrent last-slot requests returned one success and one 429 per limit. Spoofed forwarding headers did not change the login bucket. F12 retains the remaining controls. Next is F10.

<a id="f10"></a>

### 18 December 2026 · F10 / GB-05 · Signed background worker verified locally

- From `552b9e8`, mounted the v4 SDK with signing required. Unsigned production-mode execution was rejected. Concurrent claims, revocation, disabled agents, removed repositories, the 90-second abort signal and stale writes were tested.
- Closed jsdom after acceptance in the compiled app. Two locally signed deliveries yielded one synthetic result on attempt one after reconnect. No external calls, real browser or hosted worker.
- Typecheck, lint, 138 fast tests, 48 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F11.

<a id="f11"></a>

### 18 December 2026 · F11 / GB-05 · Persisted run history and activity verified locally

- From `5da69fb`, added strict public DTOs, per-attempt deduplicated activity and owner-scoped run, event and report reads. Raw input, credentials and lease identifiers are excluded.
- Reloaded the fixture report after a sequence gap, missing terminal event and repeated queued stage. Verified 409 before report availability, 404 for foreign and expired resources, filtered pagination and safe projections.
- Typecheck, lint, 138 fast tests, 50 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F12.

<a id="f12"></a>

### 18 December 2026 · F12 / GB-11 · Shared quota enforcement verified locally

- From `e1afabe`, reused login and manual allowances, protected authenticated reads and added provider, chat and schedule reservation helpers. Limits are stored in MongoDB, independent of a server process.
- Deterministic times and competing writes verified reset, retry delay, replay, final-slot concurrency, disabled switches, report access and failure before work. Provider tests used no external calls.
- Typecheck, lint, 138 fast tests, 54 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F13.

<a id="f13"></a>

### 18 December 2026 · F13 / GB-06 · Public GitHub reader verified locally

- From `3cb6c06`, added the public-only reader and separate evidence projection. Verified the GitHub API version and endpoint parameters against the linked official references in the orchestration guide.
- Local fetch fixtures covered dates, empty pages, truncation, unsupported links, credential-free requests, timeout and rate-limit behavior. No live GitHub reads. The worker remains a fixture until F15.
- Typecheck, lint, 142 fast tests, 54 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F14.

<a id="f14"></a>

### 18 December 2026 · F14 / GB-06 · Free model adapter verified locally

- From `a103557`, added a server-only LangChain ChatGoogle boundary. Official pricing and model links are in the orchestration guide. No account eligibility was assumed and no live provider request was made.
- Injected calls verified sanitized inputs, no retries, the output cap and deadline, and quota and eligibility denial. npm reported zero vulnerabilities for the resolved dependency tree. The production client contained no test secret or server key markers.
- Typecheck, lint, 146 fast tests, 54 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F15.

<a id="f15"></a>

### 18 December 2026 · F15 / GB-06 · Sourced AI digest verified locally

- From `56d5eea`, added an explicit opt-in for real GitHub reads. The signed executor checks its active claim before provider calls and commits reports under the existing claim guard. Offline fixtures remain the default.
- Injected release and bug fixtures produced two canonical links, deduplicated repeated references and rejected unknown IDs, invented links and HTML. Fixed an initial lint failure and reran the suite. Live accuracy review remains unavailable without a confirmed eligible provider.
- Typecheck, lint, 146 fast tests, 58 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F16.

<a id="f16"></a>

### 18 December 2026 · F16 / GB-06 · Degraded and empty reports verified locally

- From `b4c395a`, added source-only reports with explicit reasons and category gaps, complete empty windows, typed total failure and optional same-provider fallback. Secondary calls require an explicit model-specific outage and a new allowance.
- Eight injected scenarios verified provider counts, no quota fallback, a maximum of two calls, saved status and redacted failures. GB-06 retains its live-citation check.
- Typecheck, lint, 146 fast tests, 66 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F17.

<a id="f17"></a>

### 18 December 2026 · F17 / GB-10 · Explicit agent memory verified locally

- From `7c6d5ab`, embedded at most five preferences per owned agent so standalone MongoDB can enforce the cap in one operation. Custom preferences remain local. Approved phrases are read anew before generation.
- Verified two agents, two users, a race for the fifth slot and UI recovery from failed saves and deletes. Fixed a test that conflated instruction text with preference data. The injected model received the expected list, then an empty list after deletion.
- Typecheck, lint, 147 fast tests, 67 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F18.

<a id="f18"></a>

### 18 December 2026 · F18 / GB-10 · Report-aware AI chat verified locally

- From `46b610b`, added per-agent chat with approved questions and bounded report metadata. Each request key owns one atomic pair. Pending exchanges stay hidden. No tools are enabled.
- Verified concurrent and replayed sends, no report, rejected citations, cross-owner denial, six-message context, refresh, expiry, offline model invocation, quota denial and browser draft preservation on a simulated timeout. No live provider calls.
- Typecheck, lint, 148 fast tests, 69 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F19.

<a id="f19"></a>

### 18 December 2026 · F19 / GB-08 · Daily schedule editor verified locally

- From `0eec21b`, added the authenticated versioned schedule endpoint and task editor. Luxon resolves local days, gaps and folds. The editor displays the server occurrence and refreshes tasks on agent disable.
- Tested Kolkata, exact-time rollover, both New York transitions, invalid zones, owner boundaries, slot races, stale edits, pause, manual execution and explicit resume. npm reported zero vulnerabilities and the dependency tree resolved.
- Typecheck, lint, 154 fast tests, 70 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F20.

<a id="f20"></a>

### 18 December 2026 · F20 / GB-08 · Cloud due-task dispatcher verified locally

- From `afaed71`, registered one five-minute cron function and added a guarded daily upsert and schedule advance. Simulated a crash after insert, overlapping scans, three missed days, disabled scheduling and a pause before execution. Verified one publish with a local spy and independent manual execution.
- Typecheck, lint, 154 fast tests, 71 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F21.

<a id="f21"></a>

### 18 December 2026 · F21 / GB-08 · Bounded retries verified locally

- From `1127e55`, added retry deadlines, status reasons and guarded redispatch. Advanced a fake clock through fetch failure, a 429 with a longer reset and success. Verified no fourth claim, no repeat AI calls, permanent denial and terminal expiry.
- Typecheck, lint, 154 fast tests, 73 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F22.

<a id="f22"></a>

### 18 December 2026 · F22 / GB-08 · Lost event and stalled worker recovery verified locally

- From `867fb5e`, extended the shared scan to handle missing and old sends, overlapping generation reservations and expired leases. A simulated worker crash repeated generation twice in total and yielded one final report. Verified rejection of stale progress and completion. External reads can repeat after a crash.
- Typecheck, lint, 154 fast tests, 75 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F23.

<a id="f23"></a>

### 18 December 2026 · F23 / GB-09 · Scheduler health indicator verified locally

- From `ad87b61`, added one operations document and a private scheduler status check. Verified empty success, redacted failure with timestamp retention, stale and disabled indicators, refresh and minimal public health. Cloud activity remains unverified.
- Typecheck, lint, 155 fast tests, 76 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F24.

<a id="f24"></a>

### 18 December 2026 · F24 / GB-01 · Public interactive sample verified locally

- From `6171234`, added the public synthetic digest and separated session checks from public routing. Headless Chrome on the production preview at 1280 and 320 px loaded only three static resources before sign-in. Checked every filter by keyboard, empty search, reset, width and simulated unavailable login. Temporary Playwright Core was installed outside the repository.
- Typecheck, lint, 156 fast tests, 76 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F25.

<a id="f25"></a>

### 18 December 2026 · F25 / GB-09 · Authenticated dashboard verified locally

- From `fc4ffe6`, connected authenticated history and selected-run routing to existing task, schedule and profile controls. A 360 px Chrome preview with synthetic API responses checked two profiles, a history failure, a delayed double click producing one POST, selected run, sign-out and empty onboarding for another account.
- Typecheck, lint, 157 fast tests, 76 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F26.

<a id="f26"></a>

### 18 December 2026 · F26 / GB-09 · Near-live execution timeline verified locally

- From `19f3a5b`, added selected-run timing and sequence-based activity with manual refresh. Fake timers verified visibility, 3/15-second cadence, focus, transient errors, 429, denial, gap filling, deduplication and terminal stop. Reloaded the selected run directly in Chrome with local synthetic responses.
- Typecheck, lint, 159 fast tests, 76 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F27.

<a id="f27"></a>

### 18 December 2026 · F27 / GB-09 · Verified report viewer verified locally

- From `00082ef`, added gated report retrieval and escaped display for generated, source-only, sample and empty results. Verified failed and not-ready states, inert markup, repository and issue checks, selectable Markdown without clipboard access and a synthetic partial report on mobile Chrome.
- Typecheck, lint, 163 fast tests, 76 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F28.

<a id="f28"></a>

### 18 December 2026 · F28 / GB-09 · In-app completion notifications verified locally

- From `13a3b26`, added an accessible terminal result list and ID-only acknowledgments. Addressed the stale-tab risk by binding browser reads to the original session, rejecting replaced cookies without clearing the new session. Verified two isolated clients, repeated polls, reload, out-of-order results, blocked storage, account changes and Chrome mobile sign-out using fixtures.
- Typecheck, lint, 164 fast tests, 77 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F29.

<a id="f29"></a>

### 18 December 2026 · F29 / GB-09 · Responsive and accessible UI verified locally

- From `d8ff46c`, shared branding, added responsive navigation, reduced motion, status labels and a native confirmation dialog. Chrome checked 360/1280 px, 100%/200% CSS zoom, a 100-character repo name, history error, keyboard-only dialog/Escape focus, execution, report reload and logout with fixtures. Updated the temporary browser test to expect the long fixture URL and tab to the sign-in link. Native browser zoom and screen readers remain unverified.
- Typecheck, lint, 164 fast tests, 77 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F30.

<a id="f30"></a>

### 18 December 2026 · F30 / GB-11 · Security and privacy review verified locally

- From `7612472`, closed the chat authorization gap and moved provider checks to the call boundary. Tested disable during preparation, logout during generation, removed repositories, private cache policy and parser denial. Three built assets had zero known server or fixture markers. npm reported zero vulnerabilities and the dependency tree resolved. Host and in-flight limitations are in [the security review](14-security.md#f30-local-review-and-residual-risks).
- Typecheck, lint, 164 fast tests, 81 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F31.

<a id="f31"></a>

### 18 December 2026 · F31 / GB-12 · Deterministic workflow tests verified locally

- From `a02d04b`, extended scheduling edge cases and tested revoking a tool after recorded acceptance, duplicate delivery, exact activity order, foreign denial and safe invalid UUID errors. Both runs returned 166 fast and 82 integration tests with zero failures or skips. No live provider tests ran.
- Typecheck, lint, 166 fast tests, 82 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F32.

<a id="f32"></a>

### 18 December 2026 · F32 / GB-12 · End-to-end browser verification verified locally

- From `c6114fb`, npm run test:e2e passed a mobile sample and authenticated workflow including page closure, two persisted reports, degraded AI, schedule edit/pause, chat, memory removal and logout. Confirmed the production-mode fixture refusal and absence of browser factory markers in the API build. No real OAuth, model or cloud delivery was attempted.
- Typecheck, lint, 166 fast tests, 82 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F33.

<a id="f33"></a>

### 18 December 2026 · F33 / GB-12 · Performance and free-tier usage checks verified locally

- From `12d9007`, measured 200 tasks, 1,000 runs and 1,100 events twice. Matching the owner history sort reduced examined documents from 1,000 to 21. [Local measurements](15-testing.md#f33-local-query-measurements) include payloads, timings, request counts and an execution estimate. No provider load tests.
- Typecheck, lint, 167 fast tests, 82 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F34.

<a id="f34"></a>

### 18 December 2026 · F34 / GB-12 · Automated quality checks verified locally

- From `4635248`, validated YAML and GitHub workflow schema, pinned action references, minimal permissions and unconditional gates. A temporary clean Windows source copy passed npm ci, all suites and npm run test:e2e with Chrome. A deliberate failing assertion in that copy returned exit 1. The hosted Ubuntu job, its browser install and artifact handling have not run.
- Typecheck, lint, 167 fast tests, 82 integration tests and production build passed with Node 24 and isolated MongoDB. No cloud deployment. Next is F35.

<a id="f35"></a>

### 18 December 2026 · F35 / GB-07 · Single-origin package, cloud gate open

- Based on `a4d8e17`. Prepared one Render Free listener and a loopback preview. The production package serves generated assets, applies a dedicated database check and initializes indexes before listening. No Git push, hosted resource, live OAuth app or network change was made.
- Node 24 passed typecheck, lint, 173 fast tests, 82 integration tests, build and Playwright. The compiled listener served the page, hashed JS and minimal health. It refused unconfigured access with 503 and returned 404 for unknown API paths and dotfiles. Browser fixtures verified anonymous 401, invited callback, logout and two persisted reports using the same web adapter. Live GitHub sign-in remains untested.
- The [release steps](16-deployment.md#5--build-and-verify-a-single-origin) require explicit publication and provisioning authorization, confirmation of the free plan, a stable HTTPS origin and a separately approved Atlas network policy. Keep AI and schedules disabled for that verification. Do not claim F35 completion or begin F36 until F35 is verified and integrated.

<a id="f35-blueprint"></a>

### 19 December 2026 · F35 / GB-07 · Deployment preparation

- Verified GitHub `develop` at `a4d8e17` and the separate F35 branch at `1b0b5fb`. GitHub Actions run `50339160223` on develop passed every required step including Linux Chromium. The failure-only artifact upload was skipped.
- Added a Render Blueprint (since retired) for one Free service in Singapore with automatic deployments, AI and new schedules disabled. Validated the official Render schema and exercised the start command's origin selection against compiled settings without exposing a network listener. The assigned HTTPS URL and explicit override passed. Missing and HTTP-only origins failed as expected.
- Render and Atlas account connections are unavailable. No hosting resource, external OAuth app, billing change, network rule or live URL was created. Connect the accounts, verify free eligibility and follow the [deployment checklist](16-deployment.md#5--build-and-verify-a-single-origin). Obtain separate approval before changing database network access. Keep F35 unmerged until cloud verification succeeds.

---

<a id="f35-vercel"></a>

### 20 December 2026 · F35 · Vercel migration

- Replaced Render with a Vercel static build and Express function. Added configuration checks for preview isolation, HTTPS and the dedicated Atlas database. Local start binds to loopback.
- Node 24.24.0 passed typecheck, lint, build, 178 unit tests, 82 integration tests and the browser workflow. Direct local requests to the compiled function returned health 200 and unconfigured authentication 503.
- No cloud resources or network rules changed. Connect Atlas and Vercel, then follow the [deployment checklist](16-deployment.md). Verify routing, database indexes, OAuth and worker registration on the live origin before merging.

[Guide index](../README.md)
