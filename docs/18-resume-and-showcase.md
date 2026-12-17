# 18 · GitHub, résumé and interview preparation

The portfolio story is a scheduled report that arrives while the developer is offline. Show the completed result first, then explain why the background job is safe to repeat.

## Résumé wording

**For the current documentation milestone**

> Designed a TypeScript MERN architecture for a scheduled GitHub digest assistant, including LangChain orchestration, idempotent background jobs, ownership checks and a free-tier deployment plan.

**After building and verifying the application**

> Built and deployed GreatBot, an invite-only AI assistant that summarizes public GitHub releases and issues on a daily schedule using React, Express, MongoDB and LangChain. Implemented Inngest background execution, duplicate prevention, retry recovery and source-linked reports.

Use only the clauses you can demonstrate. Add a measured bullet after collecting data, for example “Completed [successful runs] of [total scheduled runs] during [test window], with a median start delay of [measured duration].” Separate partial and failed results. Do not extrapolate a weekend test into annual availability.

## GitHub presentation

1. Use a descriptive repository title and a one-line summary. Suggested description — “Schedule a GitHub digest, inspect the evidence, and see how each background run finished.”
2. After deployment put the public sample URL, a short screenshot or video and the current status above setup instructions. Explain that real execution is invite-only.
3. Keep a single architecture diagram and a “How to run locally” section near the top. Link to the full handbook, public sample, deployment constraints and test evidence.
4. Include a sanitized `.env.example`, real test commands, explicit limitations and attribution to [GreatStack](https://youtu.be/D7b7hVvOBeI). Use original branding and assets. Do not redistribute paid tutorial files.
5. Publish an accurate release tag after the acceptance checks. Keep badges limited to real CI results. Pin the repository and link it from your portfolio.

## Two-minute demonstration

| Time | Show | Narration cue |
|---|---|---|
| 0:00–0:15 | A real, sanitized report and source link | “Here’s what changed in a repository I follow.” |
| 0:15–0:35 | Agent instructions and daily time | “This profile controls presentation. The server controls which data can be read.” |
| 0:35–0:55 | Run Now and the timeline | “The API records the run immediately, so I can leave the page.” |
| 0:55–1:15 | Previously recorded unattended run | “These are the scheduled, actual start and finish times from the cloud.” |
| 1:15–1:35 | Follow-up question and saved preference | “This agent remembers my explicit choice to keep reports short.” |
| 1:35–1:50 | Labeled quota failure fixture | “When model access is unavailable, the verified links remain usable.” |
| 1:50–2:00 | Architecture and tests | “This test covers duplicate delivery and this one covers recovery.” |

Before recording, hide account names, tokens, host dashboards and private URLs. Check the public sample in a signed-out browser. Preselect a repo with recent activity. Label edited time jumps and simulated failures. Never present a prerecorded cloud result as an instantaneous new execution.

## Interview questions and answer cues

| Question | Answer to demonstrate |
|---|---|
| What makes the agent always on? | A managed schedule can initiate work without a browser. The runtime is invoked on demand, with free-tier limitations. |
| Why MERN and TypeScript? | Existing skills and one language across frontend, API and shared runtime schemas. |
| What does LangChain do here? | Normalizes model calls and validates structured responses. Code enforces tool scope and ordering. |
| Why defer LangGraph? | The first workflow is linear. Branching approvals and resumable decision state would justify a graph. |
| How do duplicate events behave? | A unique occurrence key, atomic lease claim and conditional terminal write produce one logical report. |
| Could a provider be called twice? | Yes, a crash can occur before storing a response. Bound retries and keep tools read-only. |
| Why store UTC and an IANA zone? | UTC identifies an instant. The zone and local time describe the next intended calendar occurrence. |
| How do you mitigate prompt injection? | Minimize inputs, separate data and policy, restrict tool destinations and validate source references. |
| How do you prevent tenant data leakage? | Derive ownership from the authenticated session, scope database queries and clear client cache on logout. |
| How do you measure reliability? | Report scheduled versus started times, success, partial, failure and duplicate counts for a defined window. |
| What changes for 1,000 users? | Measure queue depth and external quotas first, then partition dispatch, add backpressure and fund capacity. |
| What would you improve first? | Choose the most frequent observed failure and show the test or metric that supports the choice. |

---

[Guide index](../README.md) · [Previous](17-troubleshooting.md) · [Next](19-future-roadmap.md)
