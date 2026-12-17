# 17 · Troubleshooting and recovery

Start with the timestamp, environment, run ID, last stage and safe error code. Check whether the failure is before acceptance, during dispatch, inside a provider call or only in the UI. Do not paste keys, cookies, raw request bodies or private logs into an assistant.

| Symptom | First check | Recovery and proof |
|---|---|---|
| Login loops | Browser origin, callback URL, state session and cookie flags | Use the matching GitHub app, correct trusted proxy and verify a fresh login persists through refresh. |
| Invited account receives 403 | Numeric ID format, production allowlist and CSRF header | Correct the configured ID, deploy changes and start a new session. Check a denied account too. |
| Atlas selection timeout | URI database name, region, TLS and network access | Review the [connectivity decision](16-deployment.md), validate the intended access path and check a single read. |
| Build works locally but API returns HTML | Project root, Express default export and SPA routing | Verify `/api/health` separately from the React hash route. Check actual deployed function list. |
| Inngest cannot sync | Production URL, endpoint mount, deployment protection and JSON middleware | Confirm the SDK handler is reachable, signed and registered. Check both function IDs. |
| Run stays queued | Queued time, dispatchAt, event send result and dispatcher heartbeat | Restore the sender or sync, then allow reconciliation of the original ID. Avoid creating extra runs. |
| Running forever | Lease expiry, last activity and worker timeout | Let the scanner reclaim the expired lease. Confirm a new claim ID and reject the old terminal write. |
| Daily run appears late | Stored UTC instant, IANA zone and actual trigger time | Compare scheduledFor to startedAt. Include cadence and upstream delays in the explanation. |
| Duplicate reports | Unique index, occurrence key, claim guard and preview functions | Disable extra triggers, reconcile duplicates manually in a safe copy and validate the unique index before enabling work. |
| GitHub 403/429 | Remaining quota and reset headers | Wait until permitted, reduce reads and reuse existing results. Do not loop retries. |
| Model unavailable or quota reached | Account eligibility, model ID, AI flag and remaining quota | Preserve source-only output. Recheck the primary and secondary model with a tiny non-sensitive input. |
| Empty or unsupported AI claims | Source count, normalization and validation codes | Inspect a sanitized fixture. Reject unknown source IDs and show the verified list. |
| No activity displayed | Network response, event cursor and current owner | Refresh the full timeline for that authorized run. Verify final status independently. |
| Chat shows stale data | User-scoped query keys and selected agent | Clear private cache on logout, verify the query owner and reload the latest authorized report. |

## Incident note template

```text
Time and environment
Safe run reference and release commit
Expected and observed state
Last known successful step
Impact and remaining quota
Containment and recovery action
Test added and result
Follow-up issue and owner
```

When a fix changes a contract, update the relevant chapter and add a regression test. Keep active tasks in [Issues](ISSUES.md) and record evidence in the [session log](SESSION_LOG.md).

---

[Guide index](../README.md) · [Previous](16-deployment.md) · [Next](18-resume-and-showcase.md)
