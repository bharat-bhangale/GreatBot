# 15 · Test strategy and release evidence

The matrix below lists test goals. See the [session log](SESSION_LOG.md#f31) for executed checks and limitations. Use synthetic fixtures and a disposable database by default. Never run cleanup against a development or production database.

Run `npm test` and `npm run test:integration` twice from the root on Node 24. The [isolated server](../apps/api/tests/isolated-mongo.ts) uses a new loopback MongoDB process and a unique database ending in `_test`. Set `MONGOMS_SYSTEM_BINARY` to a local MongoDB Community binary for offline execution. The suites use fake OAuth and recorded events. No live provider credentials are needed.

The [enqueue tests](../apps/api/tests/enqueue.integration.test.ts) cover the boundary between accepting a request and claiming work after a tool grant changes. The [worker tests](../apps/api/tests/worker.integration.test.ts) cover overlapping delivery, retry deadlines and failed sends. [Schedule cases](../apps/api/tests/schedule.test.ts) include a half-hour DST change and an India year boundary.

## Browser workflow

Run `npm run test:e2e` from the root. It builds the frontend and launches Playwright against a loopback Express server and disposable indexed MongoDB. Use installed Chrome or install the matching Chromium browser with `npm exec -- playwright install chromium`. Do not load deployment secrets. The [test factory](../apps/api/tests/browser.e2e.ts) refuses production mode and is excluded from the API build.

The suite intercepts only the OAuth consent redirect. It uses the real callback and sessions, injected identity and model providers, stubbed public GitHub data and a recorded queue event. The test invokes the worker after closing the page. It verifies the persisted normal and degraded reports after reopening. Live OAuth, external delivery and cloud uptime require separate checks. On failure, only fixed step names are written to ignored `test-results/browser-steps.json`. Raw Playwright traces, cookies and callback URLs are excluded.

## Test layers

| Layer | Tool and isolation | Evidence |
|---|---|---|
| Unit | Vitest, injected clock, stub GitHub and model | Deterministic state transitions, parsing, cost and time calculations |
| Integration | Supertest against createApp, isolated real MongoDB with indexes, fake OAuth and event publisher | HTTP contract, session cookies, ownership, duplicate handling |
| Workflow | Local Inngest Dev Server and repeatable fixtures | Registration, actual dispatch, status persistence and recovery |
| End-to-end | Playwright, built frontend and test services | Login, create, run, reload, report, chat and logout |
| Production smoke | Tiny approved public repo sample and eligible invited accounts | Real OAuth, cloud invocation and unattended report |

## Acceptance matrix

| ID | Scenario | Expected outcome |
|---|---|---|
| A1 | Denied GitHub ID, expired state, repeated callback, logout | No valid workspace session remains |
| A2 | Two owners and two agents | Lists, event cursors, chats and reports stay scoped. Foreign ID returns 404. |
| A3 | Missing CSRF or unsigned production workflow request | Rejected before a write or provider call |
| B1 | Double-click with identical UUID and concurrent calls | Same run ID, one logical manual charge |
| B2 | Two scanners see the same daily instant | One indexed occurrence, one nextRunAt advancement |
| B3 | Event send fails after insert | Scanner recovers queued work |
| B4 | Worker stops after fetching data | Lease expires, next attempt resumes, stale commit is rejected |
| B5 | Three failed claims or deadline reached | Terminal failure with code, no infinite retries |
| C1 | 09:00 Asia/Kolkata, pause, resume and multiple missed days | 03:30 UTC, no paused dispatch, latest due occurrence only |
| C2 | New York 02:30 on 8 March 2026 and 01:30 on 1 November 2026 | 03:00 local for the gap, earlier 01:30 for the fold |
| C3 | Disable profile or revoke invite before execution | No external call, status cancelled |
| D1 | Empty day, filtered PR and boundary timestamps | No invented updates, no AI charge for complete empty input |
| D2 | One GitHub endpoint fails, both fail, or data truncated | Partial, failed, or explicit coverage notice as applicable |
| D3 | Invalid source ID, instruction-like text or unsafe link | Unsupported output rejected and no new tool action |
| D4 | Gemini quota exhausted | Labeled source-only report, no paid provider |
| E1 | Close tab after 202, reopen dashboard | Report reconstructed from Mongo |
| E2 | Chat refresh and delete memory | Previous messages available, removed preference absent from next prompt |
| E3 | Scheduled run with computer off | Cloud history and database timestamps independently confirm execution |

## Example unit test

This test defines a small helper contract. Inject the instant to avoid dependence on the machine timezone.

```ts
import { expect, it } from "vitest"
import { nextDaily } from "./nextDaily"

it("moves to tomorrow after the exact daily boundary", () => {
  const now = new Date("2026-12-20T03:30:00.000Z")
  const next = nextDaily(now, "09:00", "Asia/Kolkata")
  expect(next.toISOString()).toBe("2026-12-21T03:30:00.000Z")
})
```

For integration tests, start two Supertest cookie agents. Create one profile per owner through the test OAuth adapter. Assert the second session cannot retrieve the first user’s run or report. Send two simultaneous manual requests using the same key, await both responses and check the actual unique index and document count. Use a named test database ending in `_test` and fail setup if that suffix is absent.

## Script contract and CI

Define these root npm scripts during GB-01. Avoid placeholder scripts that report success before a test exists.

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

Use GitHub Actions on pull requests and pushes. Run Node 24 on Linux with read-only repository permissions and an isolated MongoDB service. Provide synthetic configuration and a test-only provider at app construction time. Never expose a login shortcut in production. Install Chromium with its Linux dependencies in CI. Save redacted traces only on failure. Keep paid and live provider tests out of routine CI. [Playwright CI guide](https://playwright.dev/docs/ci) and [GitHub service containers](https://docs.github.com/en/actions/tutorials/use-containerized-services/create-postgresql-service-containers) explain the runner setup pattern.

## Release record

For each check record commit, environment, UTC instant, test ID, result and a safe evidence link or redacted run ID. A failed or unrun required test stays open in [Issues](ISSUES.md). Block release on unauthorized access, leaked secrets, duplicate committed reports, broken schedules or unbounded provider calls. Label fixtures and cloud observations separately.

---

[Guide index](../README.md) · [Previous](14-security.md) · [Next](16-deployment.md)
