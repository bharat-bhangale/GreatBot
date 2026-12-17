# 11 · Build with Antigravity, Claude Code and Cursor

Use one editor as the main implementer for each phase. Treat a second assistant as a reviewer on the completed diff. Simultaneous writers on the same code can silently undo each other’s changes.

Use [Antigravity Free](https://antigravity.google/pricing/) within the available allowance. [Copilot Free](https://docs.github.com/en/copilot/get-started/plans) is another option where eligible. Claude Code and Cursor notes apply only if you already have access. Never purchase a subscription for this workflow.

## Antigravity setup

1. Open the GreatBot repository root as the workspace. Confirm the assistant can name the current issue, the test commands and the permitted tool by reading [AGENTS.md](../AGENTS.md).
2. Read [prompting and instructions](https://antigravity.google/docs/learn/prompting/) and [customization discovery](https://antigravity.google/docs/customization-discovery/). Check which rules are active in the installed client. If the root instructions are absent, reference them explicitly in the first prompt or add a one-line workspace rule under `.agents/rules/`.
3. Select one feature from the [₹0 guide](../ZERO_COST_BUILD_GUIDE.md) using the [prompt index](13-vibe-coding-prompts.md). Paste just that self-contained implementation block. Ask the assistant to inspect the existing code, implement the named feature and stop after its checks.
4. Enable review for terminal and browser actions that can change cloud resources, publish data or touch credentials. Use the local Dev Server and fixtures first. Enter secrets directly in local or host settings.
5. Ask for a running-app check after each vertical slice. Inspect the browser network response, database state and worker history. A screenshot alone cannot demonstrate durable execution.

## Keep the instruction layer small

| Tool | Instruction source | Practical use |
|---|---|---|
| Antigravity | Shared instructions, optional `.agents/rules/*.md` | Plan, implement, inspect browser and verify each slice |
| [Claude Code](https://code.claude.com/docs/en/memory) | [CLAUDE.md](../CLAUDE.md) imports the shared file | Review multi-file consistency or diagnose a failing test |
| [Cursor](https://cursor.com/docs/context/rules) | Root AGENTS.md, optional scoped `.cursor/rules/*.mdc` | Edit a selected component or test with repository context |

Start without additional files. Move a repeated procedure into a skill once it has proven useful. Examples include running a fixture digest, verifying ownership checks, or preparing release evidence.

### Optional Antigravity skill example

Place this in `.agents/skills/verify-run/SKILL.md` only after the test scripts exist. Use the [skills reference](https://antigravity.google/docs/skills) for the installed version.

```markdown
---
name: verify-run
description: Check a GreatBot execution change against the local fixture and duplicate-delivery tests.
---
Read docs/09-background-jobs.md and the active issue.
Run npm run typecheck and npm test.
Inspect the run and event assertions for a single committed result.
Report the exact failing check or evidence of success.
Do not use live provider credentials.
```

### Hooks and review roles

Use npm scripts and CI as the shared enforcement point. Optional hooks may format the edited file on save or run the relevant test at the end of a task. Antigravity documents workspace hooks in `.agents/hooks.json`. [Claude hooks](https://code.claude.com/docs/en/hooks) use their own schema. Check the installed version, review every command and avoid network writes, secret dumps and automatic deployment hooks.

Use four short-lived roles as prompts, with no need for extra processes or subscriptions.

- **Architect** checks scope, API contracts and unnecessary dependencies.
- **Implementer** writes one feature and its tests.
- **Reliability reviewer** checks duplicate delivery, timeout and recovery behavior.
- **Release reviewer** verifies access controls, free limits and actual evidence.

## Session discipline

Start each session with [Issues](ISSUES.md), the latest [handoff](SESSION_LOG.md), `git status --short` and the relevant chapter. Ask the assistant to restate one measurable exit criterion. At the end, inspect the diff and record commands, outcomes, remaining concerns and the next issue. Start a fresh conversation after a milestone or when the assistant repeats outdated assumptions. Provide the latest handoff instead of pasting entire chat transcripts.

---

[Guide index](../README.md) · [Previous](10-frontend-guide.md) · [Next](12-weekend-roadmap.md)
