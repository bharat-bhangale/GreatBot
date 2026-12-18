# 07 · HTTP API contract

All paths below are relative to the same origin. JSON endpoints return a single resource or `{ "items": [], "nextCursor": null }`. Use a server-generated request ID. Dates are UTC ISO strings. Database IDs are 24 hexadecimal characters. Examples show representative fields. [Schemas](06-database-design.md) define stored fields, including private fields that must stay off the wire.

**Protection.** Require login and current invite membership on every workspace route. Check owner scope on every lookup. For state changes require the session’s `X-CSRF-Token` plus an allowed Origin. OAuth redirects use state and PKCE. The Inngest adapter verifies its own signatures.

## Shared validation

F04 exports [Zod schemas and inferred DTOs](../packages/shared/src/contracts.ts) through `@greatbot/shared`. Health, authentication, agent profiles, task assignments and manual enqueue are implemented locally. Scheduling and execution are planned.

- Use `createAgentSchema`, `updateAgentSchema`, `taskWriteSchemas(allowedRepos).create` or `.update`, and `updateScheduleSchema` for writes. Forms use `safeParse`. Express handlers use `parse` and pass only parsed values on to services. Reject unknown fields, including `ownerId`, `status`, tool grants and MongoDB operators.
- Use `config.ALLOWED_REPOS ?? []` on the server and the authenticated repository list in the browser. Require an exact lowercase `owner/repo` match. Never take the approval list from a write request.
- Use five-minute local times and runtime-supported IANA names such as `Asia/Kolkata` or `Etc/UTC`. The single-part names `UTC` and `GMT` are also accepted. Avoid ambiguous abbreviations and numeric offsets.
- Use `agentSchema` and `taskSchema` for full public resources, `objectIdSchema` for IDs and `runStatusSchema` for the seven states. Keep private model fields out of responses.

## Endpoints

| Method and path | Input | Response |
|---|---|---|
| GET `/api/health` | Public | 200 `{"ok":true}`, no secrets or user data |
| GET `/api/auth/github` | Public sign-in | 302 to GitHub |
| GET `/api/auth/github/callback` | OAuth code and state | 302 to `/#/dashboard` or a safe error page |
| GET `/api/auth/me` | Session | 200 user ID, display name, csrfToken, allowedRepos, schedulesEnabled, lastDispatchAt or 401 |
| POST `/api/auth/logout` | Session | 204 after destroying the session |
| GET / POST `/api/agents` | List or name and instructions | 200 list / 201 profile with enabled and tools |
| GET / PATCH `/api/agents/:id` | Read or change name, instructions, enabled | 200 profile |
| GET / POST `/api/tasks` | Optional agentId filter or task body | 200 list / 201 task |
| GET / PATCH `/api/tasks/:id` | Read or edit title, goal, repo with version | 200 task including version |
| PATCH `/api/tasks/:id/schedule` | version, enabled, time and timeZone | 200 task with computed nextRunAt |
| POST `/api/tasks/:id/runs` | Empty JSON object, `Idempotency-Key` UUID header | 202 runId and status, including replay |
| GET `/api/runs` | Optional taskId, agentId, status, cursor, limit | 200 recent run summaries, newest first |
| GET `/api/runs/:id` | Session | 200 status, stage, timing, attempts, safe error, report availability |
| GET `/api/runs/:id/events` | `after` sequence, default 0 | 200 events ascending and nextAfter |
| GET `/api/runs/:id/report` | Session | 200 report or 409 REPORT_NOT_READY |
| GET / POST `/api/agents/:id/messages` | Cursor or text and requestKey UUID | 200 history / 201 persisted user and assistant messages |
| GET / POST `/api/agents/:id/memories` | List or text | 200 preferences / 201 saved preference |
| DELETE `/api/agents/:id/memories/:memoryId` | Owned pair of IDs | 204 |
| GET / PUT / POST `/api/inngest` | SDK discovery, sync and invocation | SDK-managed response |

List pages default to 20, maximum 50. Use opaque cursors based on creation date and ID. Validate filters and cursors. Do not accept arbitrary Mongo query objects. Events are ordered separately by `seq`. The public sample is a static asset.

## Sign-in and logout

The four auth routes return `503 AUTH_UNAVAILABLE` when sign-in is unconfigured or a secure origin receives an insecure request. Responses use `Cache-Control: no-store` and `Referrer-Policy: no-referrer`.

1. Navigate to `GET /api/auth/github`. An active login returns to the dashboard. Otherwise the server saves a fresh state and S256 verifier in a ten-minute MongoDB session. It redirects to [GitHub OAuth](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) with an empty scope and a callback derived from `APP_ORIGIN`.
2. The callback checks session-bound state and atomically deletes the pending record before exchange. The server reads GitHub's authenticated user once, then retains only the ID and login name from the profile. It compares the numeric ID as a string, creates or updates an invited user and rotates the session. Redirects stay on the configured origin at `/#/dashboard`, `/#/login/cancelled`, `/#/login/denied` or `/#/login/failed`.
3. `GET /api/auth/me` rechecks membership and returns the local user ID, display name, CSRF token and allowed repositories. `lastDispatchAt` is null until the first successful scan. It reflects dispatcher activity even when `schedulesEnabled` is false and only recovery runs. A visible workspace checks each minute and warns when the last successful scan is more than 15 minutes old. A missing or expired login returns 401. Revocation clears the session and returns 403.
4. Send `POST /api/auth/logout` from the configured origin with the current `X-CSRF-Token`. Missing or mismatched protection returns 403. Success destroys the stored session and clears the host-only `greatbot.sid` cookie. The cookie has a 24-hour authenticated lifetime, HttpOnly, SameSite=Lax and Secure for HTTPS.

## Workspace protection

Register workspace routes through the protected router in [createApp](../apps/api/src/app.ts). It accepts paths relative to `/api` under `/agents`, `/tasks` and `/runs`. Health, static assets, GitHub sign-in and its callback stay public. Reserve `/api/inngest` for independent signature verification when the worker is implemented.

- The [guard](../apps/api/src/middleware/workspace.ts) checks session expiry and reloads the current user on each request. It returns 401 for a missing or expired session and 403 for revoked access, clearing an invalidated login. Restart the API after changing the environment allowlist.
- For browser writes, use [apiRequest](../apps/web/src/services/api.ts) with the in-memory user from `GET /api/auth/me`, for example `apiRequest("/api/auth/logout", { method: "POST", session: user })`. The client attaches the session token, restricts requests to same-origin API URLs and rejects redirects. The browser supplies Origin. The server requires an exact match with `APP_ORIGIN` and a matching token on all methods except GET, HEAD and OPTIONS.
- Use [ownedScope, ownedResource and requireOwned](../apps/api/src/lib/ownership.ts) for list, read and write queries. Pass validated parent IDs explicitly. Never merge client filters or ownership fields into a query. A missing, foreign or mismatched record produces the same 404.

Example for a nested lookup in the [test fixture](../apps/api/tests/workspace.integration.test.ts)

```ts
const context = workspaceContext(res)
const task = requireOwned(await db.Task.findOne(ownedResource(context, req.params.taskId)))
const filter = ownedResource(context, req.params.runId, {
  taskId: task.id,
  agentId: task.agentId.toHexString()
})
const run = requireOwned(await db.Run.findOne(filter))
```

For a mutation, apply the same filter in the database update or delete operation. Send only the public DTO to the client.

## Agent profiles

The [agent routes](../apps/api/src/modules/agents/routes.ts) return only `id`, `name`, `instructions`, `enabled` and `tools`. List results use the same shape, newest first. Pass the returned `nextCursor` as `cursor` to load another page. The empty response is `{"items":[],"nextCursor":null}`.

Create accepts only a name and instructions. Trimmed lengths must be 1–60 and 1–800 respectively. New agents start enabled with the read-only `github.read` grant. PATCH accepts one or more of `name`, `instructions` and `enabled`. Attempts to supply tool grants or ownership return 400. A foreign or missing agent returns 404.

Disabling first checks ownership, pauses active schedules matching both owner and agent, clears their next occurrence and increments each affected task version. It then updates the profile. Repeated pauses skip inactive schedules. These are separate writes for standalone MongoDB compatibility. If the final profile update fails, schedules may already be paused. Retry the disable operation to finish. Enabling never modifies schedules.

## Task assignments

The [task routes](../apps/api/src/modules/tasks/routes.ts) use the signed-in owner. List results use `taskPageSchema`, newest first. Accept an optional owned `agentId`, `limit` (1–50, default 20) and the previous page’s `nextCursor` as `cursor`. Detail and list items omit the owner.

POST requires an enabled agent from `GET /api/agents`, a repository from `GET /api/auth/me` → `allowedRepos`, a trimmed title (1–100) and goal (1–400). The server checks its own allowlist on every write. New tasks have `version: 1` and `schedule: {"enabled":false,"nextRunAt":null}`. Saving never queues a run or contacts a provider.

PATCH requires the current version and at least one of `title`, `goal` or `repo`. The agent stays fixed. Invalid inputs or unapproved repositories return 400. Missing or inaccessible objects return 404. A disabled agent returns 409 `AGENT_DISABLED`. Only one write can succeed per version. On 409 `VERSION_CONFLICT`, keep the draft and offer **Reload latest**. Replace the draft only after the user requests a reload and the detail GET succeeds.

## Manual enqueue

`POST /api/tasks/:id/runs` requires the workspace session, Origin, CSRF token, a UUID `Idempotency-Key` header and `{}` as JSON. Missing or malformed keys, invalid IDs, unapproved repositories and unexpected body fields return 400. Missing or foreign tasks and agents return 404. Disabled agents return 409. A failed storage write cannot trigger an event.

The [enqueue service](../apps/api/src/modules/runs/enqueue.ts) uses the unique owner and `manual:<taskId>:<lowercase UUID>` pair to insert a queued snapshot with majority write concern. Replaying the same request while the record is retained returns the existing ID and status. It preserves the snapshot, even after task edits. Access and eligibility are checked on every request.

Only the inserting request attempts an [Inngest event](https://www.inngest.com/docs/reference/typescript/events/send). Its data is `{runId}` and its delivery ID includes the dispatch generation. A successful send records `dispatchAt`. An absent key, failed send or 1.5-second send timeout leaves the queued record available for later recovery. HTTP 202 confirms database acceptance. It makes no promise about delivery or execution.

## Run history

The [run routes](../apps/api/src/modules/runs/routes.ts) check ownership and exclude expired records before MongoDB removes them. Lists default to 20 rows and cap at 50. Use the returned cursor unchanged. Activity pages return up to 50 entries in sequence order. Pass `nextAfter` as `after` even when there are gaps. Re-read the run for terminal status if activity is incomplete. A missing report returns 409 `REPORT_NOT_READY`. The local synthetic report has mode `fixture` with an empty sources array.

## Representative requests and responses

**Create a profile** with `POST /api/agents`.

```json
{"name":"Release Scout","instructions":"Use short bullets. Separate releases and issues."}
```

```json
{"id":"694000000000000000000002","name":"Release Scout","instructions":"Use short bullets. Separate releases and issues.","enabled":true,"tools":["github.read"]}
```

**Create a task** with `POST /api/tasks`. The response includes the submitted fields, `id`, `version: 1` and a disabled schedule.

```json
{"agentId":"694000000000000000000002","title":"Daily LangChain updates","repo":"langchain-ai/langchainjs","goal":"Group updates by release and issue."}
```

**Enable daily execution** with `PATCH /api/tasks/694000000000000000000003/schedule`.

The editor defaults to 09:00 Asia/Kolkata. Send an explicit IANA zone and five-minute time. Enabling requires scheduling to be on, a current version, an active profile, an approved repository and capacity (one per owner, three overall). Send only `{"version":2,"enabled":false}` to pause. This releases capacity and retains the time and zone. Resume explicitly with the updated version. Run Now remains available while paused. Reload stale tasks after a 409.

```json
{"version":1,"enabled":true,"time":"09:00","timeZone":"Asia/Kolkata"}
```

```json
{"id":"694000000000000000000003","version":2,"schedule":{"enabled":true,"time":"09:00","timeZone":"Asia/Kolkata","nextRunAt":"2026-12-20T03:30:00.000Z"}}
```

Pause with `{"version":2,"enabled":false}`. Resume with the newest version and desired time and zone. Conflicting edits return 409 VERSION_CONFLICT. Reload before attempting another edit.

**Run now** from a signed-in page. Reuse the key if the network fails. Generate a fresh key for an intentional rerun.

```ts
const key = crypto.randomUUID()
const response = await fetch("/api/tasks/694000000000000000000003/runs", {
  method: "POST",
  credentials: "same-origin",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": session.csrfToken,
    "Idempotency-Key": key
  },
  body: "{}"
})
const result = await response.json()
if (!response.ok) throw new Error(result.error.code)
```

```json
{"runId":"694000000000000000000004","status":"queued"}
```

**Monitor** with `GET /api/runs/694000000000000000000004/events?after=0`.

```json
{"items":[{"seq":1,"stage":"queued","level":"info","message":"Run accepted","attempt":0,"createdAt":"2026-12-20T03:30:00.000Z"}],"nextAfter":1}
```

**Read a report** after `succeeded` or `partial`. A real AI report includes numbered source IDs, matching canonical URLs and a window. The empty response looks like this.

```json
{"mode":"empty","markdown":"No matching activity in this 24-hour window.","sources":[],"truncated":false,"windowEnd":"2026-12-20T03:30:00.000Z"}
```

**Ask a question** with `POST /api/agents/:id/messages`. Use a 1–1,000 character input matching an approved demo question. Reuse the UUID on retry. The server returns the existing pair for a completed request and 409 for an in-flight duplicate or missing report. An unavailable model returns a safe error. GET pages contain newest pairs first with the question before the answer. Only completed exchanges from the last seven days appear.

```json
{"text":"Which updates should I read first?","requestKey":"25e1deaa-7446-4a25-a763-508410066628"}
```

```json
{"items":[{"role":"user","text":"Which updates should I read first?"},{"role":"assistant","text":"There were no matching updates in the latest report."}]}
```

**Save a preference** with `POST /api/agents/:id/memories`. The response includes the new ID. A full list returns 409 `MEMORY_FULL`. Only approved demo phrases are included in model requests. Other text stays in the application database. Deletion removes the preference from subsequent context construction.

```json
{"text":"Keep reports under five bullets."}
```

## Additional response examples

The following objects illustrate separate calls in one signed-in session. Their outer property names are labels for the reader. Each endpoint returns only its own value. The CSRF token is a placeholder.

```json
{
  "GET /api/auth/me": {
    "id": "694000000000000000000001",
    "displayName": "Demo developer",
    "csrfToken": "<session-bound-token>",
    "allowedRepos": ["langchain-ai/langchainjs"],
    "schedulesEnabled": true,
    "lastDispatchAt": "2026-12-20T03:30:20.000Z"
  },
  "GET /api/agents": {
    "items": [{"id":"694000000000000000000002","name":"Release Scout","instructions":"Group public releases.","enabled":true,"tools":["github.read"]}],
    "nextCursor": null
  },
  "GET /api/tasks": {
    "items": [{
      "id": "694000000000000000000003",
      "agentId": "694000000000000000000002",
      "title": "Daily LangChain updates",
      "repo": "langchain-ai/langchainjs",
      "version": 2,
      "schedule": {"enabled":true,"time":"09:00","timeZone":"Asia/Kolkata","nextRunAt":"2026-12-21T03:30:00.000Z"}
    }],
    "nextCursor": null
  },
  "GET /api/runs": {
    "items": [{"id":"694000000000000000000004","trigger":"daily","status":"succeeded","scheduledFor":"2026-12-20T03:30:00.000Z"}],
    "nextCursor": null
  },
  "GET /api/runs/:id": {
    "id": "694000000000000000000004",
    "status": "succeeded",
    "stage": "completed",
    "attempt": 1,
    "scheduledFor": "2026-12-20T03:30:00.000Z",
    "startedAt": "2026-12-20T03:31:00.000Z",
    "finishedAt": "2026-12-20T03:31:06.000Z",
    "reportAvailable": true
  },
  "GET /api/agents/:id/memories": {
    "items": [{"id":"694000000000000000000005","text":"Keep reports under five bullets."}],
    "nextCursor": null
  }
}
```

For `PATCH /api/agents/:id` send only changed properties, such as `{"enabled":false}`. For `PATCH /api/tasks/:id` send a version with the changed configuration, such as `{"version":2,"title":"Morning review"}`. Return the updated resource. A successful logout or memory deletion has no response body.

## Error contract

Each `/api` request gets a new server-generated `X-Request-Id` header. The value matches `error.requestId` on failures. Validate this envelope with `apiErrorSchema`. The mapper returns fixed messages without exception text, input values, index keys or stack traces.

| HTTP | Current code | When |
|---|---|---|
| 400 | `INVALID_REQUEST` or `VALIDATION_ERROR` | Malformed JSON or failed input validation |
| 404 | `NOT_FOUND` | Unknown API path |
| 409 | `CONFLICT` | Duplicate database key |
| 413 / 415 | `PAYLOAD_TOO_LARGE` / `UNSUPPORTED_ENCODING` | JSON exceeds 16 KiB or uses an unsupported encoding |
| 503 | `STORAGE_UNAVAILABLE` | Temporary network or database selection failure, retryable |
| 500 | `INTERNAL_ERROR` | Unexpected failure |

The planned rate limit response follows the same shape.

```json
{"error":{"code":"RATE_LIMITED","message":"Daily demo limit reached.","retryable":false,"requestId":"req_demo_01"}}
```

Use 400 for malformed input, 401 for missing session, 403 for invalid CSRF or revoked invite, 404 for inaccessible resources, 409 for conflicts or disabled profiles, 429 for rate limits with `Retry-After` when known, and 503 for temporary chat or storage issues. Return safe messages only. After acceptance, asynchronous failures are represented on the run. A broker timeout after durable insert still returns 202 and leaves the record eligible for reconciliation.

---

[Guide index](../README.md) · [Previous](06-database-design.md) · [Next](08-agent-orchestration.md)
