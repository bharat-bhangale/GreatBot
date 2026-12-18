# 09 · Reliable background execution

The browser starts manual work and displays saved results. Inngest Cloud starts scheduled work independently. Express runs bounded functions when invoked. Avoid unawaited work after sending an HTTP response, in-process timers for scheduling, and one cron registration per user.

## Lifecycle

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> running: Atomic claim
  queued --> cancelled: Invalidated before start
  running --> retry_wait: Transient error
  running --> succeeded: Valid report or empty day
  running --> partial: Limited sources or AI unavailable
  running --> failed: Permanent error or exhausted attempts
  running --> cancelled: Access revoked
  retry_wait --> running: Due retry claimed
  retry_wait --> cancelled: Access revoked
  retry_wait --> failed: Deadline exceeded
  succeeded --> [*]
  partial --> [*]
  failed --> [*]
  cancelled --> [*]
```

The UI accepts exactly `queued | running | retry_wait | succeeded | partial | failed | cancelled`. A stale running lease can be reclaimed with an incremented attempt and a new claim ID. Terminal writes must match the current claim ID and status. A stale worker cannot overwrite a newer result.

## Register two functions

The [signed adapter](../apps/api/src/modules/runs/worker.ts) mounts before browser middleware. The app ID `greatbot` prefixes the function IDs `execute` and `dispatch`. A signed local fixture verifies executor delivery without cloud credentials. The [dispatcher](../apps/api/src/modules/runs/dispatch.ts) uses the existing active schedule slots for capacity, persists the skipped local day count in `skipped` and advances only the observed version and due time. Cloud registration requires separate verification.

Use [Inngest TypeScript SDK v4](https://www.inngest.com/docs/reference/typescript/functions/create). The handler below illustrates registration. The application supplies the operations described in this chapter.

```ts
import { Inngest, cron } from "inngest"
import { serve } from "inngest/express"

export const inngest = new Inngest({ id: "greatbot" })

export const dispatcher = inngest.createFunction(
  { id: "dispatch", triggers: [cron("*/5 * * * *")], retries: 1, concurrency: { limit: 1 } },
  async ({ step }) => step.run("scan-and-publish", scanAndPublish)
)

export const executor = inngest.createFunction(
  {
    id: "execute",
    triggers: { event: "greatbot/run.requested" },
    concurrency: { limit: 2 },
    retries: 0
  },
  async ({ event, step }) => {
    const runId = parseRunId(event.data.runId)
    return step.run("execute-attempt", () => executeAttempt(runId))
  }
)

app.use("/api/inngest", express.json({ limit: "1mb" }),
  serve({ client: inngest, functions: [dispatcher, executor] }))
```

Register the adapter before session, CSRF and workspace guards. Enable the SDK’s production signing configuration. See [serving functions](https://www.inngest.com/docs/learn/serving-inngest-functions). Send only identifiers and return small status summaries from persisted steps. Use plain JSON in step results. Never return raw source bodies, prompts or credentials.

## Scheduling algorithm

1. Validate a real IANA timezone and a time such as `09:00` with a minute divisible by five. Default to `Asia/Kolkata`. Use Luxon to construct the next local wall time and convert it to UTC. Advance calendar days in that zone. Adding 24 hours to UTC breaks daylight-saving transitions.
2. On a missing local time use the first valid local minute after the gap. When a time occurs twice choose the earlier instant and run once for that local date. Test both transitions. An enabled schedule starts strictly after its creation or resume time.
3. Every five minutes scan up to 20 active tasks ordered by `nextRunAt` with `nextRunAt <= now`. Check owner invitation, enabled profile, version and quota. Compute only the latest due occurrence since the stored nextRunAt. Skip older missed occurrences and record the skipped count.
4. Upsert the unique daily run **before** moving the schedule. With a conditional update on the observed version and previous due date, advance nextRunAt to the first future local occurrence. A crash between these writes repeats the upsert safely. If edited concurrently, let the worker recheck the captured version before starting. Pausing blocks unstarted daily runs. An already started run may finish.
5. Publish `greatbot/run.requested` with `{runId}`. Use a delivery ID derived from run ID and dispatch generation for transport deduplication. Acknowledge a successful send in `dispatchAt`. On send failure keep the durable run. On a quota denial create a visible terminal run with `DAILY_LIMIT` and advance that occurrence.
6. Scan up to 20 queued records with missing or dispatch timestamps older than ten minutes, due retries and expired leases. Atomically reserve the next dispatch generation and republish eligible records with a fresh generation. Avoid immediately publishing the same newly created row twice. Persist the heartbeat on a completed scan. Display a warning if it is more than 15 minutes old.

```mermaid
sequenceDiagram
  participant C as Inngest clock
  participant D as Dispatcher
  participant M as MongoDB
  participant W as Run handler
  C->>D: Every five minutes
  D->>M: Find due and recoverable records
  D->>M: Upsert occurrence and advance schedule
  D->>C: Publish run ID
  C->>W: Invoke signed handler
  W->>M: Claim with deadline and token
  alt Valid data
    W->>M: Commit report and status
  else Transient failure
    W->>M: Save retry time and release claim
  else Worker stops unexpectedly
    D->>M: Find expired lease on later scan
  end
```

## Retry ownership and execution limits

Recovery runs before new daily inserts on the same trigger. It examines up to 20 records, including expired worker leases and missing or stale delivery acknowledgements. A conditional update reserves a new generation for two minutes. Only a successful send sets `dispatchAt`. An acknowledged but unclaimed run becomes eligible again after ten minutes. The daily switch stops new occurrences. Accepted work still recovers with the event and signing keys present, subject to current invitation, profile, repository and task checks.

A crash after an external read or model response can repeat that call. Three claims with up to two source reads and two model calls each bound a run to six of each, subject to tighter allowances. The claim and lease guards protect the final report from stale writers.

The [retry scan](../apps/api/src/modules/runs/retry.ts) runs on the same five-minute trigger when an event key is configured. Manual retries remain independent of the daily scheduling switch. Each due retry returns to `queued` with a new delivery generation and the original first start and source window. Clients can inspect `retryAt` and `errorCode` in the run detail. Permanent source denials take precedence over transient errors when both endpoints fail.

The run record owns the retry count. The executor disables SDK function retries and model SDK retries to avoid multiplying calls. Inngest delivers the event and checkpoints the attempt. MongoDB stores application-visible progress and retry deadlines. The scanner dispatches due retries. The dispatcher itself can repeat its idempotent scan once.

- Claim with one conditional `findOneAndUpdate` on the run ID, eligible state, retry time and attempt count. Set `claimId` to a fresh UUID, `leaseUntil` to now plus 120 seconds, increment attempt, and record the first startedAt. A second delivery that loses the claim exits successfully. On reclaim, preserve startedAt and use the original deadline. An expired lease on the last claim must be finalized by the scanner instead of reclaimed.
- Allow three claims total. Enforce a 90-second attempt deadline using abort signals, two bounded GitHub calls and at most two model requests including the optional secondary. Stop earlier when the app’s global allowance is reached.
- For temporary GitHub network errors, 429 or 5xx set `retry_wait` and `retryAt` to at least 5 then 10 minutes after failure, respecting longer provider Retry-After or reset times. After 30 minutes from first start, finalize a usable partial result or fail. A reconciliation scan terminalizes exhausted or over-deadline records.
- Retry a model-specific outage with the eligible secondary once. If data is already usable, finish with `partial` on AI failure. Invalid configuration, forbidden repo or invalid credentials need operator attention. Never retry a revoked invitation.
- Use `attempt` and `claimId` on every progress or terminal write. Recheck current access before fetching, calling the model and publishing results. Save the report and status atomically. Recover missed activity markers from persisted state.

Delivery is at least once. A crash after a provider call can repeat that call. Unique indexes, conditional claims and guarded writes protect the logical result. Future external writes require their own durable idempotency strategy.

## Capacity check

At five-minute intervals, a 30-day month has 8,640 scans. With one successful function and one step each, budget roughly 17,280 [Inngest executions](https://www.inngest.com/pricing) before retries. Three daily digests plus five manual runs per day add roughly 480 executions at two each. Monitor actual counts, event volume, retention and provider limits. A five-minute cadence is a check frequency, not a delivery deadline.

**Prove it.** Schedule a deployed task for at least ten minutes ahead. Record the nextRunAt value, turn off the local server and computer, then return after the expected time. Compare the database run, event timeline and Inngest history. Preserve the observed delay in the [session log](SESSION_LOG.md).

---

[Guide index](../README.md) · [Previous](08-agent-orchestration.md) · [Next](10-frontend-guide.md)
