# GreatBot

**Build a GitHub digest agent that still works after you close your laptop.**

An implementation handbook for a TypeScript MERN portfolio project. The first milestone is a public, read-only example and an invite-only workspace where a real agent can run now or daily, save its sources, and explain what happened.

> **Status · F01 verified locally, 17 December 2026.** The React shell, Express listener and shared workspace are available. The digest workflow and cloud deployment below are planned.

## Run the local shell

Use Node 24.x and npm from the project root. No keys or database are required.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open [localhost:5173](http://localhost:5173) for the empty workspace. Express listens on localhost:3000 and returns 404 until routes are added. Stop both with Ctrl+C and confirm if Windows asks. If the API port is busy, set `$env:PORT = "3001"` in the current PowerShell session before starting. Vite requires port 5173 to be free.

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` from the root. The production API export does not start a listener.

## Start here

**[Open the ₹0 portfolio build guide](ZERO_COST_BUILD_GUIDE.md)** for seven phases, 38 individual feature prompts, dependencies, free alternatives, deployment and a two-minute interview walkthrough.

1. Start at [F01 · Workspace](ZERO_COST_BUILD_GUIDE.md#f01). Paste only that feature’s implementation block into your coding assistant. Review the diff, run its checks and save what you learned.
2. Follow the [complete sequence](ZERO_COST_BUILD_GUIDE.md#roadmap) or the [18-hour weekend preview](ZERO_COST_BUILD_GUIDE.md#weekend). The full portfolio includes additional features and test coverage after the preview.
3. Track each feature in [Issues](docs/ISSUES.md) and the [session log](docs/SESSION_LOG.md). Keep one example per phase of an AI suggestion you verified or corrected yourself.
4. Check [free deployment options](ZERO_COST_BUILD_GUIDE.md#deploy) before choosing your host. Use the [release checklist](ZERO_COST_BUILD_GUIDE.md#checks) and [interview demo](ZERO_COST_BUILD_GUIDE.md#demo) before sharing.

## The target experience

An invited developer creates “Release Scout”, selects `langchain-ai/langchainjs` and sets 09:00 Asia/Kolkata. While their laptop is off, a cloud function checks GitHub, groups recent items, asks Gemini for a short sourced summary and saves a report. The developer opens it later, follows a release link and asks the agent a question. If AI quota runs out, the report explicitly says **Source list only**.

```mermaid
flowchart LR
  UI[React dashboard] --> API[Express API]
  API --> DB[(MongoDB Atlas)]
  API --> Q[Inngest]
  CLOCK[Five-minute check] --> Q
  Q --> W[Signed worker invocation]
  W --> DB
  W --> G[Public GitHub API]
  W --> L[LangChain and Gemini]
```

**Budget** · Target ₹0 for a small, noncommercial portfolio deployment. Keep billing disabled, restrict live access to eligible adults, and use only non-sensitive inputs. Provider eligibility, quotas, delays and outages apply. The cloud can initiate work without a connected browser. A continuously running machine and an uptime guarantee are outside this design.

## Reading map

Use these chapters as technical references. The [₹0 guide](ZERO_COST_BUILD_GUIDE.md) defines the current build order and scope. Provider price comparisons and future ideas are background reading only.

| Goal | Guides |
|---|---|
| Understand the inspiration | [01 · Reference evidence](docs/01-reference-analysis.md) · [02 · Requirements](docs/02-product-requirements.md) |
| Choose the stack | [03 · Tradeoffs](docs/03-technology-stack.md) · [04 · Model costs and capabilities](docs/04-ai-model-comparison.md) |
| Build the foundation | [05 · Architecture](docs/05-system-architecture.md) · [06 · Database](docs/06-database-design.md) · [07 · API](docs/07-api-specification.md) |
| Implement the product | [08 · Orchestration](docs/08-agent-orchestration.md) · [09 · Scheduling](docs/09-background-jobs.md) · [10 · UI](docs/10-frontend-guide.md) |
| Work with coding agents | [11 · Editor setup](docs/11-ai-development-environment.md) · [12 · Roadmap](docs/12-weekend-roadmap.md) · [13 · Prompts](docs/13-vibe-coding-prompts.md) |
| Ship safely | [14 · Security](docs/14-security.md) · [15 · Tests](docs/15-testing.md) · [16 · Deployment](docs/16-deployment.md) · [17 · Troubleshooting](docs/17-troubleshooting.md) |
| Present and extend | [18 · Portfolio](docs/18-resume-and-showcase.md) · [19 · Backlog](docs/19-future-roadmap.md) · [20 · Sources](docs/20-references.md) |

[Shared agent instructions](AGENTS.md) · [Claude instructions](CLAUDE.md) · [Feature prompt index](docs/13-vibe-coding-prompts.md)

## Definition of shipped

- [ ] A logged-out visitor sees a labeled static example with no live data access.
- [ ] Two invited test identities have separate agents, tasks, chats, memories and reports.
- [ ] Manual execution returns a run ID promptly. A second delivery produces one logical report.
- [ ] A scheduled run finishes with the browser and development computer off. Save scheduled, started and finished timestamps.
- [ ] A real model summary links to actual sources. A forced quota failure produces a visibly degraded result.
- [ ] A paused schedule stays idle. The next day’s run time and last successful check are visible.
- [ ] CI, production smoke checks and the privacy review are recorded. Replace this status block with measured results only after verification.
