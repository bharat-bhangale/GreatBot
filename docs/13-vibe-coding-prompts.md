# 13 · Individual prompt index

Open the [₹0 portfolio guide](../ZERO_COST_BUILD_GUIDE.md). Start with one feature below and copy only its fenced implementation prompt. Each prompt includes context, scope, constraints and acceptance checks. Do not run a whole phase in one turn.

[Weekend route](../ZERO_COST_BUILD_GUIDE.md#weekend) · [Deployment](../ZERO_COST_BUILD_GUIDE.md#deploy) · [Verification](../ZERO_COST_BUILD_GUIDE.md#checks)

## Phase 1 · Foundation and local setup

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F01 · Workspace and development server](../ZERO_COST_BUILD_GUIDE.md#f01) | None | GB-01 |
| [F02 · Configuration and health check](../ZERO_COST_BUILD_GUIDE.md#f02) | F01 | GB-01 |
| [F03 · Database connection and indexes](../ZERO_COST_BUILD_GUIDE.md#f03) | F02 | GB-02 |
| [F04 · Shared API validation](../ZERO_COST_BUILD_GUIDE.md#f04) | F01, F02 | GB-02 |

## Phase 2 · Identity, tasks and background work

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F05 · GitHub sign-in and logout](../ZERO_COST_BUILD_GUIDE.md#f05) | F03, F04 | GB-03 |
| [F06 · Resource ownership and request protection](../ZERO_COST_BUILD_GUIDE.md#f06) | F05 | GB-03 |
| [F07 · Multiple agent profiles](../ZERO_COST_BUILD_GUIDE.md#f07) | F06 | GB-04 |
| [F08 · Task creation and assignment](../ZERO_COST_BUILD_GUIDE.md#f08) | F07 | GB-04 |
| [F09 · Run Now and durable enqueue](../ZERO_COST_BUILD_GUIDE.md#f09) | F08 | GB-05 |
| [F10 · Signed background worker](../ZERO_COST_BUILD_GUIDE.md#f10) | F09 | GB-05 |
| [F11 · Persisted run history and activity](../ZERO_COST_BUILD_GUIDE.md#f11) | F10 | GB-05 |
| [F12 · Shared quota enforcement](../ZERO_COST_BUILD_GUIDE.md#f12) | F06, F09, F10 | GB-11 |

## Phase 3 · GitHub evidence and AI

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F13 · Public GitHub reader](../ZERO_COST_BUILD_GUIDE.md#f13) | F11, F12 | GB-06 |
| [F14 · Free model adapter](../ZERO_COST_BUILD_GUIDE.md#f14) | F12, F13 | GB-06 |
| [F15 · Sourced AI digest](../ZERO_COST_BUILD_GUIDE.md#f15) | F13, F14 | GB-06 |
| [F16 · Degraded and empty reports](../ZERO_COST_BUILD_GUIDE.md#f16) | F15 | GB-06 |
| [F17 · Explicit agent memory](../ZERO_COST_BUILD_GUIDE.md#f17) | F07, F15 | GB-10 |
| [F18 · Report-aware AI chat](../ZERO_COST_BUILD_GUIDE.md#f18) | F16, F17 | GB-10 |

## Phase 4 · Scheduling and recovery

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F19 · Daily schedule editor](../ZERO_COST_BUILD_GUIDE.md#f19) | F08, F12 | GB-08 |
| [F20 · Cloud due-task dispatcher](../ZERO_COST_BUILD_GUIDE.md#f20) | F10, F16, F19 | GB-08 |
| [F21 · Bounded retries](../ZERO_COST_BUILD_GUIDE.md#f21) | F20 | GB-08 |
| [F22 · Lost event and stalled worker recovery](../ZERO_COST_BUILD_GUIDE.md#f22) | F21 | GB-08 |
| [F23 · Scheduler health indicator](../ZERO_COST_BUILD_GUIDE.md#f23) | F22 | GB-09 |

## Phase 5 · Interface and interview experience

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F24 · Public interactive sample](../ZERO_COST_BUILD_GUIDE.md#f24) | F01, F02 | GB-01 |
| [F25 · Authenticated dashboard](../ZERO_COST_BUILD_GUIDE.md#f25) | F07, F08, F09, F11, F23, F24 | GB-09 |
| [F26 · Near-live execution timeline](../ZERO_COST_BUILD_GUIDE.md#f26) | F11, F25 | GB-09 |
| [F27 · Verified report viewer](../ZERO_COST_BUILD_GUIDE.md#f27) | F16, F26 | GB-09 |
| [F28 · In-app completion notifications](../ZERO_COST_BUILD_GUIDE.md#f28) | F25, F26 | GB-09 |
| [F29 · Responsive and accessible UI](../ZERO_COST_BUILD_GUIDE.md#f29) | F18, F24, F27, F28 | GB-09 |

## Phase 6 · Security, testing and performance

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F30 · Security and privacy review](../ZERO_COST_BUILD_GUIDE.md#f30) | F06, F12, F16, F22, F27 | GB-11 |
| [F31 · Deterministic workflow tests](../ZERO_COST_BUILD_GUIDE.md#f31) | F16, F22, F30 | GB-12 |
| [F32 · End-to-end browser verification](../ZERO_COST_BUILD_GUIDE.md#f32) | F29, F31 | GB-12 |
| [F33 · Performance and free-tier usage checks](../ZERO_COST_BUILD_GUIDE.md#f33) | F26, F31 | GB-12 |
| [F34 · Automated quality checks](../ZERO_COST_BUILD_GUIDE.md#f34) | F31, F32, F33 | GB-12 |

## Phase 7 · Deployment and demonstration

| Feature and prompt | Complete first | Issue |
|---|---|---|
| [F35 · Single-origin cloud deployment](../ZERO_COST_BUILD_GUIDE.md#f35) | F24, F30, F31 | GB-07 |
| [F36 · Cloud worker registration and manual smoke test](../ZERO_COST_BUILD_GUIDE.md#f36) | F35, F22 | GB-07 |
| [F37 · Laptop-off acceptance and rollback](../ZERO_COST_BUILD_GUIDE.md#f37) | F31, F36 | GB-13 |
| [F38 · Interview portfolio and AI development story](../ZERO_COST_BUILD_GUIDE.md#f38) | F34, F37 | GB-14 |

---

[Guide index](../README.md) · [Previous](12-weekend-roadmap.md) · [Next](14-security.md)
