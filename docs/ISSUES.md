# GreatBot implementation issues

All application issues begin open. Use **Open**, **In progress**, **Blocked** or **Verified**. Close a row only after its acceptance check succeeds and evidence is recorded. Keep one issue active per implementation session.

| ID | Work | Status | Required evidence |
|---|---|---|---|
| GB-01 | Workspaces and app shell | Verified | F01, F02 and [F24 public sample](SESSION_LOG.md#f24) verified locally. |
| GB-02 | Atlas and typed contracts | Verified | [F03 local MongoDB fixture and indexes](SESSION_LOG.md#f03) and [F04 shared validation and input rejection](SESSION_LOG.md#f04). Atlas connectivity remains untested. |
| GB-03 | GitHub sign-in | Verified | [F05 sign-in and logout](SESSION_LOG.md#f05) and [F06 two-user isolation and request protection](SESSION_LOG.md#f06) verified locally with fake GitHub and isolated MongoDB. |
| GB-04 | Agent and task management | Verified | [F07 profile isolation](SESSION_LOG.md#f07) and [F08 assignments, conflicts and saves without execution](SESSION_LOG.md#f08) verified locally. |
| GB-05 | Durable fixture execution | Verified | [Enqueue](SESSION_LOG.md#f09), [one result on signed replay](SESSION_LOG.md#f10) and [history after reload](SESSION_LOG.md#f11) verified locally. |
| GB-06 | GitHub and LangChain | In progress | [Local GitHub reader contract](SESSION_LOG.md#f13). Live citations and fallback remain open. |
| GB-07 | First cloud deployment | In progress | [Local rehearsal](SESSION_LOG.md#f35). Public URL and deployed manual run pending. |
| GB-08 | Daily schedules and recovery | In progress | Unattended run, pause and lease recovery |
| GB-09 | Monitoring and reports | In progress | Reload restores activity and status |
| GB-10 | Chat and memory | Verified | [Preference deletion](SESSION_LOG.md#f17) and [persisted chat with injected model](SESSION_LOG.md#f18) verified locally. |
| GB-11 | Access and budget controls | In progress | [Login and manual run limits](SESSION_LOG.md#security-limits) verified locally. Further quota and privacy controls remain open. |
| GB-12 | Automated quality gates | In progress | Local results tracked by feature below. |
| GB-13 | Release verification | Open | Production checks and rollback target |
| GB-14 | Portfolio | Open | Sanitized public sample and accurate demo |

## Feature-level evidence

Start with [F01](../ZERO_COST_BUILD_GUIDE.md#f01). Each link opens a single-feature prompt. Keep the parent issue open until all linked features are verified. On the weekend route an unfinished parent can contain verified individual features. Add a dated test result or a safe session note in the last column.

| Feature | Group | Status | Evidence |
|---|---|---|---|
| [F01 · Workspace and development server](../ZERO_COST_BUILD_GUIDE.md#f01) | GB-01 | Verified | [17 Dec 2026 · clean install, checks, 3 tests, Chrome and both port conflicts](SESSION_LOG.md#f01) |
| [F02 · Configuration and health check](../ZERO_COST_BUILD_GUIDE.md#f02) | GB-01 | Verified | [17 Dec 2026 · 33 tests, direct and proxied health, Retry and secret checks](SESSION_LOG.md#f02) |
| [F03 · Database connection and indexes](../ZERO_COST_BUILD_GUIDE.md#f03) | GB-02 | Verified | [17 Dec 2026 · 39 unit and 6 MongoDB tests, reconnect and duplicate prevention](SESSION_LOG.md#f03) |
| [F04 · Shared API validation](../ZERO_COST_BUILD_GUIDE.md#f04) | GB-02 | Verified | [17 Dec 2026 · 105 API and contract tests, 6 MongoDB tests, Chrome and bundle checks](SESSION_LOG.md#f04) |
| [F05 · GitHub sign-in and logout](../ZERO_COST_BUILD_GUIDE.md#f05) | GB-03 | Verified | [17 Dec 2026 · 12 auth integration tests, session rotation, token isolation and protected logout](SESSION_LOG.md#f05) |
| [F06 · Resource ownership and request protection](../ZERO_COST_BUILD_GUIDE.md#f06) | GB-03 | Verified | [17 Dec 2026 · 8 workspace integration tests and 8 web client tests, including 401/403/404 and successful owner access](SESSION_LOG.md#f06) |
| [F07 · Multiple agent profiles](../ZERO_COST_BUILD_GUIDE.md#f07) | GB-04 | Verified | [17 Dec 2026 · two profiles across reloads, protected edits, schedule pausing, 4 UI and 4 API tests](SESSION_LOG.md#f07) |
| [F08 · Task creation and assignment](../ZERO_COST_BUILD_GUIDE.md#f08) | GB-04 | Verified | [17 Dec 2026 · refresh, ownership, allowlist, draft recovery, zero runs or provider calls, 4 UI and 5 API tests](SESSION_LOG.md#f08) |
| [F09 · Run Now and durable enqueue](../ZERO_COST_BUILD_GUIDE.md#f09) | GB-05 | Verified | [18 Dec 2026 · one run per key, lost response, failed insert, timed-out publish and persistence on reconnect](SESSION_LOG.md#f09) |
| [F10 · Signed background worker](../ZERO_COST_BUILD_GUIDE.md#f10) | GB-05 | Verified | [18 Dec 2026 · signed delivery, replay, stale claim and deadline](SESSION_LOG.md#f10) |
| [F11 · Persisted run history and activity](../ZERO_COST_BUILD_GUIDE.md#f11) | GB-05 | Verified | [18 Dec 2026 · owner isolation, pagination, expiry and gap recovery](SESSION_LOG.md#f11) |
| [F12 · Shared quota enforcement](../ZERO_COST_BUILD_GUIDE.md#f12) | GB-11 | Verified | [18 Dec 2026 · rolling and UTC limits, concurrent slots and fail-closed storage](SESSION_LOG.md#f12) |
| [F13 · Public GitHub reader](../ZERO_COST_BUILD_GUIDE.md#f13) | GB-06 | Verified | [18 Dec 2026 · anonymous request limits and safe metadata](SESSION_LOG.md#f13) |
| [F14 · Free model adapter](../ZERO_COST_BUILD_GUIDE.md#f14) | GB-06 | Verified | [18 Dec 2026 · eligibility, input privacy, cancellation and quota](SESSION_LOG.md#f14) |
| [F15 · Sourced AI digest](../ZERO_COST_BUILD_GUIDE.md#f15) | GB-06 | Verified | [18 Dec 2026 · grounded fixture citations and rejection checks](SESSION_LOG.md#f15) |
| [F16 · Degraded and empty reports](../ZERO_COST_BUILD_GUIDE.md#f16) | GB-06 | Verified | [18 Dec 2026 · empty days, partial coverage, quota and bounded fallback](SESSION_LOG.md#f16) |
| [F17 · Explicit agent memory](../ZERO_COST_BUILD_GUIDE.md#f17) | GB-10 | Verified | [18 Dec 2026 · atomic five-item cap, privacy and deletion](SESSION_LOG.md#f17) |
| [F18 · Report-aware AI chat](../ZERO_COST_BUILD_GUIDE.md#f18) | GB-10 | Verified | [18 Dec 2026 · deduplicated exchanges, safe citations and seven-day expiry](SESSION_LOG.md#f18) |
| [F19 · Daily schedule editor](../ZERO_COST_BUILD_GUIDE.md#f19) | GB-08 | Verified | [18 Dec 2026 · calendar timing, capacity and resume](SESSION_LOG.md#f19) |
| [F20 · Cloud due-task dispatcher](../ZERO_COST_BUILD_GUIDE.md#f20) | GB-08 | Verified | [18 Dec 2026 · crash recovery and overlapping scans](SESSION_LOG.md#f20) |
| [F21 · Bounded retries](../ZERO_COST_BUILD_GUIDE.md#f21) | GB-08 | Verified | [18 Dec 2026 · backoff, provider reset and exhaustion](SESSION_LOG.md#f21) |
| [F22 · Lost event and stalled worker recovery](../ZERO_COST_BUILD_GUIDE.md#f22) | GB-08 | Verified | [18 Dec 2026 · lost sends and expired claims](SESSION_LOG.md#f22) |
| [F23 · Scheduler health indicator](../ZERO_COST_BUILD_GUIDE.md#f23) | GB-09 | Verified | [18 Dec 2026 · private scan time and stale warning](SESSION_LOG.md#f23) |
| [F24 · Public interactive sample](../ZERO_COST_BUILD_GUIDE.md#f24) | GB-01 | Verified | [18 Dec 2026 · Chrome network and keyboard checks](SESSION_LOG.md#f24) |
| [F25 · Authenticated dashboard](../ZERO_COST_BUILD_GUIDE.md#f25) | GB-09 | Verified | [18 Dec 2026 · isolated history and identity switch](SESSION_LOG.md#f25) |
| [F26 · Near-live execution timeline](../ZERO_COST_BUILD_GUIDE.md#f26) | GB-09 | Verified | [18 Dec 2026 · visibility, rate limits and reconciliation](SESSION_LOG.md#f26) |
| [F27 · Verified report viewer](../ZERO_COST_BUILD_GUIDE.md#f27) | GB-09 | Verified | [18 Dec 2026 · escaped report, approved GitHub links and copy fallback](SESSION_LOG.md#f27) |
| [F28 · In-app completion notifications](../ZERO_COST_BUILD_GUIDE.md#f28) | GB-09 | Verified | [18 Dec 2026 · session-bound polling and per-account seen IDs](SESSION_LOG.md#f28) |
| [F29 · Responsive and accessible UI](../ZERO_COST_BUILD_GUIDE.md#f29) | GB-09 | Verified | [18 Dec 2026 · responsive navigation, keyboard and focus](SESSION_LOG.md#f29) |
| [F30 · Security and privacy review](../ZERO_COST_BUILD_GUIDE.md#f30) | GB-11 | Verified | [18 Dec 2026 · chat revocation and early response protections](SESSION_LOG.md#f30) |
| [F31 · Deterministic workflow tests](../ZERO_COST_BUILD_GUIDE.md#f31) | GB-12 | Verified | [18 Dec 2026 · two reproducible runs with indexed MongoDB](SESSION_LOG.md#f31) |
| [F32 · End-to-end browser verification](../ZERO_COST_BUILD_GUIDE.md#f32) | GB-12 | Verified | [18 Dec 2026 · Playwright against local Express and MongoDB](SESSION_LOG.md#f32) |
| [F33 · Performance and free-tier usage checks](../ZERO_COST_BUILD_GUIDE.md#f33) | GB-12 | Verified | [18 Dec 2026 · local query plans and screen request counts](SESSION_LOG.md#f33) |
| [F34 · Automated quality checks](../ZERO_COST_BUILD_GUIDE.md#f34) | GB-12 | Verified | [18 Dec 2026 · clean install, workflow schema and failure propagation](SESSION_LOG.md#f34) |
| [F35 · Single-origin cloud deployment](../ZERO_COST_BUILD_GUIDE.md#f35) | GB-07 | Blocked | [19 Dec 2026 · Render Blueprint checked, account connections and live verification pending](SESSION_LOG.md#f35-blueprint) |
| [F36 · Cloud worker registration and manual smoke test](../ZERO_COST_BUILD_GUIDE.md#f36) | GB-07 | Open | — |
| [F37 · Laptop-off acceptance and rollback](../ZERO_COST_BUILD_GUIDE.md#f37) | GB-13 | Open | — |
| [F38 · Interview portfolio and AI development story](../ZERO_COST_BUILD_GUIDE.md#f38) | GB-14 | Open | — |

## New issue template

```text
ID and title
Priority and status
Expected behavior
Observed behavior and minimal reproduction
Affected version and environment
Dependencies and owner
Completion criterion
Sanitized evidence
```

Use the [roadmap](12-weekend-roadmap.md) for sequencing, the [test matrix](15-testing.md) for acceptance and the [session log](SESSION_LOG.md) for evidence. Keep [future ideas](19-future-roadmap.md) separate from the current release.

---

[Guide index](../README.md)
