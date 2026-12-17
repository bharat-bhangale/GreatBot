# 19 · Post-MVP roadmap

This chapter records future design ideas only. The current ₹0 project is complete at [F38](../ZERO_COST_BUILD_GUIDE.md#f38). None of the ideas below is a prerequisite or an instruction to buy services. Prefer the free equivalents already implemented in the guide, such as in-app badges, source links, copyable Markdown, bounded context and a signed cloud worker.

## P1 · Improve the existing loop

| Order | Work | Estimate | Dependency and exit test |
|---|---|---:|---|
| 1 | Reliability dashboard and alerting | 3–5 h | Use stored events. Surface stale heartbeats, retry counts and p95 dispatch delay over a defined window. |
| 2 | One-time and hourly schedules | 3–5 h | Recalculate free usage. Prove cancellation, overdue handling and no overlapping duplicate occurrences. |
| 3 | Downloadable Markdown and email opt-in | 3–6 h | Sanitize report output. Require verified destination, unsubscribe and send deduplication before email. |
| 4 | Model comparison harness and adapters | 4–8 h | Use the same fixtures and budget. Require explicit permission before routing user data to another provider. |
| 5 | Live chat streaming | 3–5 h | Verify cancellation, reconnect and a single final persisted response. |
| 6 | Web search tool | 4–8 h | Specify allowed sources, query cost, citation validation and privacy review. |
| 7 | Human approval inbox | 5–8 h | Bind approval to a specific payload and expiry. Test wrong owner, edited proposal and repeated approval. |

## P2 · Expand the product

- **Graph workflows.** Use LangGraph when a task actually needs a research, validation and review branch. Persist a checkpoint keyed by owner and run. Resume after approval without replaying a completed action.
- **Collaboration.** Give a researcher and a reviewer distinct input/output contracts. Enforce a shared global step and token budget. Compare quality against the existing single-agent fixture before keeping the change.
- **Semantic memory.** Add embeddings only after simple saved preferences and recent messages demonstrably miss relevant context. Enforce per-owner retrieval, expiration and deletion across derived indexes.
- **Browser sessions, MCP and files.** Add one vetted integration at a time. Start read-only. Isolate sessions, authenticate connectors, enforce per-tool budgets and require approval for writes. Keep generated files in private object storage with expiring access links and retention rules.
- **Images and teams.** Evaluate image costs and storage lifecycle separately. Introduce organization membership and role tests before sharing tasks or reports.
- **Operations.** Keep the existing free service limits visible. Use a sanitized local export, manual dashboard review and a tested restore procedure for practice.

## Migration rule

Freeze new dispatch, drain active work, checkpoint nextRunAt and record outstanding keys. Rehearse a reversible migration with a disposable copy. Switch one producer at a time and verify counts before restoring normal traffic. Keep the old deployment available until the new path completes both a manual and a scheduled run.

---

[Guide index](../README.md) · [Previous](18-resume-and-showcase.md) · [Next](20-references.md)
