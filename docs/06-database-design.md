# 06 · MongoDB design

Use one database per environment. Store timestamps as BSON dates in UTC and return ISO 8601 strings. Use ObjectIds internally and serialize them as strings named `id`. Keep GitHub numeric account IDs as decimal strings, distinct from local user IDs. Every owned record carries `ownerId` derived from the session or the trusted run.

```mermaid
erDiagram
  USER ||--o{ SESSION : opens
  USER ||--o{ AGENT : owns
  AGENT ||--o{ TASK : receives
  TASK ||--o{ RUN : produces
  RUN ||--o{ EVENT : records
  AGENT ||--o{ MESSAGE : discusses
  AGENT ||--o{ MEMORY : remembers
```

## Collections

F03 implements the task, run and event foundations. F05 adds users and sessions. F07 adds agent profiles. Call `await connectDatabase(uri)` from [the database module](../apps/api/src/lib/database.ts) before starting database-dependent work. It returns `{ connection, User, sessions, Agent, Task, Run, Event }` once MongoDB has created missing indexes. It never drops indexes to resolve conflicts. Await `disconnectDatabase()` on shutdown. The table also describes planned fields and collections, including run reports and usage.

All application models have `_id` and timestamps. Use strict schemas and validate update operations. A question mark denotes an optional field.

| Collection | Domain fields | Indexes |
|---|---|---|
| users | githubId string, displayName string, lastLoginAt date | unique githubId |
| sessions | Opaque session ID, pending OAuth state/verifier (10 minutes) or local user ID and CSRF token (24 hours), absolute expiry | TTL on `expires` created at database initialization |
| agents | ownerId, name 1–60 chars, instructions 1–800 chars, enabled boolean, immutable server grant `["github.read"]` | ownerId + enabled, ownerId + createdAt descending + _id descending |
| tasks | ownerId, agentId, title 1–100, repo, goal 1–400, schedule, version integer | ownerId + agentId, ownerId + createdAt descending + _id descending, schedule.enabled + schedule.nextRunAt |
| runs | ownerId, taskId, agentId, key, trigger, scheduledFor, snapshot, status, attempt, dispatchAt?, dispatchGeneration, retryAt?, eventSeq, leaseUntil?, claimId?, startedAt?, finishedAt?, report?, error?, usage?, expiresAt | unique ownerId + key, ownerId + createdAt descending + _id descending, status + leaseUntil, status + dispatchAt, status + retryAt, TTL expiresAt |
| events | ownerId, runId, seq integer, stage, ordinal, level, safe message, attempt, expiresAt | ownerId + runId + seq, unique runId + seq, unique runId + attempt + stage + ordinal, TTL expiresAt |
| exchanges | ownerId, agentId, runId, requestKey, question, answer?, verified sources, claimId?, leaseUntil?, expiresAt | ownerId + agentId + createdAt descending + _id descending, unique ownerId + agentId + requestKey, TTL expiresAt |
| agents.memories | Up to five embedded preferences with ObjectId and trimmed text of 1–200 characters | Parent owner and agent filter, atomic push while the fifth element is absent |
| usageBuckets | _id (scope plus UTC day for daily buckets), bounded request keys or recent timestamps, expiresAt | unique _id, TTL expiresAt |

Maintain a small operational heartbeat document with last successful dispatcher time, last scan count and last error code. Keep it free of user content. Create indexes before enabling triggers. Test index definitions in a disposable database. Unique indexes enforce constraints even under concurrent writers. [MongoDB unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/) and [TTL behavior](https://www.mongodb.com/docs/manual/core/index-ttl/) describe the guarantees. Keep this single `operations` document keyed by `dispatcher` and update it at the end of every scan. Use stage ordinals of zero for one-off events. Increment the ordinal only when a stage intentionally emits more than one distinct event per attempt.

## Example task

Chat stores the user and assistant roles as two fields in a single exchange to publish the pair atomically on standalone MongoDB. A short claim guards generation. History excludes unfinished and expired exchanges. Each request key permits only one question and one answer per owner and agent.

The schedule helper allocates an integer slot from 0 through 2 in the same conditional write as enablement. Unique partial indexes on slot and owner apply to enabled tasks with a slot. No application route enabled schedules before this helper existed. Pause or migrate any manually seeded active schedules without a slot before enabling the scheduler.

F08 creates each task at version 1 with `schedule.enabled=false` and `schedule.nextRunAt=null`. The owner and agent stay fixed. Each edit matches the owner, task ID, agent ID and expected version in a single update that increments the version. The enabled-agent check is a separate read on standalone MongoDB. A concurrent disable can follow that check, so future execution must recheck eligibility.

```json
{
  "id": "694000000000000000000003",
  "ownerId": "694000000000000000000001",
  "agentId": "694000000000000000000002",
  "title": "Daily LangChain updates",
  "repo": "langchain-ai/langchainjs",
  "goal": "Group updates by release and issue.",
  "version": 1,
  "schedule": {
    "enabled": true,
    "time": "09:00",
    "timeZone": "Asia/Kolkata",
    "nextRunAt": "2026-12-20T03:30:00.000Z"
  }
}
```

An unscheduled task starts with `enabled: false` and `nextRunAt: null`. Keep the last chosen time and zone on pause. Compute the next instant on the server. Check both the owner and version on edits. Increment the version on configuration changes, excluding routine advancement of the next due date.

## Example completed run

```json
{
  "id": "694000000000000000000004",
  "ownerId": "694000000000000000000001",
  "agentId": "694000000000000000000002",
  "taskId": "694000000000000000000003",
  "key": "daily:694000000000000000000003:2026-12-20T03:30:00.000Z",
  "trigger": "daily",
  "scheduledFor": "2026-12-20T03:30:00.000Z",
  "snapshot": {
    "taskVersion": 1,
    "repo": "langchain-ai/langchainjs",
    "goal": "Group updates by release and issue.",
    "instructions": "Keep it concise."
  },
  "status": "succeeded",
  "attempt": 1,
  "startedAt": "2026-12-20T03:31:00.000Z",
  "finishedAt": "2026-12-20T03:31:06.000Z",
  "report": {
    "mode": "empty",
    "markdown": "No matching activity in this 24-hour window.",
    "sources": [],
    "truncated": false
  },
  "expiresAt": "2027-01-19T03:31:06.000Z"
}
```

The example is synthetic. Capture the task version, instructions and bounded inputs when enqueueing. Recheck current authorization before every external call. Keep model ID, input/output counts when available, and elapsed time in `usage`. Use a short error code and retryable flag. Store no raw model traces, session cookies or OAuth tokens.

## Write invariants

- Use `findOneAndUpdate` with `$setOnInsert` and a unique logical key. On duplicate-key races reload the existing record. A manual key includes the task ID and caller’s UUID. A daily key includes task ID and scheduled UTC instant.
- Increment a per-run `eventSeq` counter atomically to assign event cursors. Serialize event appends per run and deduplicate repeated stage writes with a unique `runId + attempt + stage + ordinal` index. Gaps are valid. Refresh the whole short timeline on terminal status to recover late events.
- Persist status, final report and finish time in one guarded run update. A missing final event can be reconstructed from run status. No terminal run returns to running.
- Set run and event expiry to 30 days, chat to seven days and sessions to 24 hours. Set expiry on insertion and refresh run/event expiry on completion if needed. Memories remain until deletion. Enforce expiry during reads because TTL cleanup is asynchronous.
- Prefer one atomic document update per invariant. The [reconciliation loop](09-background-jobs.md) covers the database-to-event gap. Do not assume a Mongo transaction includes Inngest or Google.

---

[Guide index](../README.md) · [Previous](05-system-architecture.md) · [Next](07-api-specification.md)
