# 02 · Product requirements

**User story.** An invited developer wants a short daily summary of one public repository with evidence for each item. A recruiter should be able to understand the result without signing in or consuming the developer’s quota.

## P0 · Complete portfolio contract

The [weekend preview](../ZERO_COST_BUILD_GUIDE.md#weekend) prioritizes a deployed digest. Finish the remaining feature prompts before presenting the full portfolio.

| Capability | User-visible behavior | Acceptance check |
|---|---|---|
| Public sample | Labeled static report and example activity | No database reads or provider calls from the sample |
| Access | GitHub login and logout, numeric account ID allowlist | A removed invite loses access on the next request and cannot launch scheduled work |
| Agents | Create, list, edit and disable named profiles with instructions | Two profiles maintain independent preferences and history |
| Tasks | Select one enabled agent, one configured public repo and a short goal | Invalid repo or disabled profile is rejected before dispatch |
| Run now | Button immediately opens a queued run | Repeating the same request key returns the original run |
| Schedule | Daily local time in five-minute increments, timezone, pause and resume | Next local execution and actual delay are visible |
| Execution | GitHub read, bounded LangChain call, source validation | Every cited item resolves to a retrieved resource |
| Chat | Text conversation about that agent’s latest authorized report | Refresh preserves recent messages, with a clear provider-error state |
| Memory | User saves and deletes a short preference | Subsequent calls include it only for that agent and user |
| Monitoring | Timeline, attempts, last update, error and elapsed time | Refresh reconstructs progress from persisted state |
| Reports | Safe Markdown, source links, time range and truncation flag | No activity, partial data and provider failure are distinguishable |
| Notifications | In-app badge and completion/failure message | A returning user sees terminal runs even after closing the tab |
| Operations | Rate limits, bounded retries and manual rerun | An exhausted run reaches a terminal state with an actionable code |

### Product decisions

- An agent is a profile with instructions and permitted tools. A task is reusable configuration. A run records one attempt cycle for that task. A retry belongs to that run, while an intentional rerun gets a new ID.
- Each digest covers the preceding 24 hours ending at its scheduled instant, or at manual request time. It samples up to 20 releases and 30 recently updated issues, excludes pull requests and flags possible truncation. It does not claim exhaustive coverage.
- Use short, non-sensitive preferences such as “Group by release and issue.” No automatic memory extraction. No external actions from chat.
- Disabling an agent pauses its schedules. Re-enabling requires explicit schedule resumption. A paused task remains available for manual runs with an enabled agent.
- A run with usable sources but unavailable AI becomes `partial`. A fully successful fetch with no activity becomes `succeeded` with an empty-state report. No usable source response becomes `failed`.

## P1 · Ideas outside this release

One-off and hourly schedules, email opt-in, provider adapters, streamed chat, web search, report export, an approval inbox, stronger evaluation and analytics. Each requires new tests and a budget check.

## P2 · After reliable operation

Collaborating agents, explicit LangGraph workflows, semantic memory, cloud browser sessions, file storage, images, MCP, team access and dedicated worker capacity. See the [sequenced backlog](19-future-roadmap.md).

## Success evidence

Record one manual result, one unattended result, one delayed or retried run, one degraded report, and one denied account. Capture timestamps and safe run IDs. Treat elapsed time, success rate and usage as measured values only after tests.

---

[Guide index](../README.md) · [Previous](01-reference-analysis.md) · [Next](03-technology-stack.md)
