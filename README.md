# GreatBot

**Build a GitHub digest agent that still works after you close your laptop.**

An implementation handbook for a TypeScript MERN portfolio project. The first milestone is a public, read-only example and an invite-only workspace where a real agent can run now or daily, save its sources, and explain what happened.

> **Status · F01–F09 verified locally, 18 December 2026.** Signed-in users can manage [agent profiles](docs/07-api-specification.md#agent-profiles) and [task assignments](docs/07-api-specification.md#task-assignments) and [queue manual runs](docs/07-api-specification.md#manual-enqueue). Local tests use fake GitHub responses, a stubbed event transport and isolated MongoDB Community. Live OAuth, the digest workflow and cloud deployment remain unverified.

## Run the local shell

Use Node 24.x and npm from the project root. No keys or database are required.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the [public sample](http://localhost:5173/#/) to explore a fictional digest without API calls. Select **Sign in** to check workspace availability. **API reachable** means Express responded to the browser. Both the [direct health check](http://localhost:3000/api/health) and the [Vite proxy](http://localhost:5173/api/health) return only `{"ok":true}`. This check does not test the database, AI or scheduler. If it fails, restart the API and select **Retry**. Stop both processes with Ctrl+C and confirm if Windows asks.

### Single-origin rehearsal

After `npm ci`, run `npm run build` and `npm start` in a local shell without production settings. The [built sample](http://127.0.0.1:3000/#/) and [health endpoint](http://127.0.0.1:3000/api/health) share one loopback listener. Stop the dev API first if it occupies port 3000. For an isolated signed-in journey, run `npm run test:e2e`. See the [Render preparation and release checks](docs/16-deployment.md#5--build-and-verify-a-single-origin). The cloud deployment remains unverified.

### Optional configuration

For local overrides, copy [.env.example](.env.example) to `.env.local` in the repository root and restart the dev command. Shell variables take precedence. Never commit secrets or put them in `VITE_*` variables.

| Variable | Behavior |
|---|---|
| `APP_ORIGIN` | Defaults to `http://localhost:5173` locally. Use an HTTP(S) origin without credentials, path, query or fragment. Production requires an explicit HTTPS origin. |
| `PORT` | Defaults to 3000. Choose an integer from 1 to 65535. Keep 5173 free for Vite. For example, set `$env:PORT = "3001"` before starting. The proxy follows the override. |
| `ALLOWED_REPOS` | Optional comma-separated lowercase pairs, e.g. `langchain-ai/langchainjs,example/repo`. Omit to approve none. Spaces, wildcards and URLs are invalid. |
| `MONGODB_URI` | Optional for the shell. Use a dedicated named database on Atlas Free or local MongoDB Community, for example `mongodb://127.0.0.1:27017/greatbot_dev`. |
| `AI_ENABLED` | Defaults to `false`. Setting `true` requires a nonblank `GOOGLE_API_KEY`. |
| `DIGEST_MODE` | Defaults to `fixture` for deterministic offline worker tests. Select `github` for real public reads. The model has separate eligibility and quota checks. |
| `AI_ELIGIBILITY_CONFIRMED` | Leave false unless the account has unpaid access, billing is disabled and all invited users, regions, intended uses and inputs meet [the eligibility rules](docs/14-security.md#free-ai-privacy-gate). The adapter refuses requests without explicit confirmation. |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash-lite`. The other approved model is `gemini-3.1-flash-lite`. Confirm [free-tier availability](https://ai.google.dev/gemini-api/docs/pricing) for your own project before enabling. |
| `INNGEST_EVENT_KEY` | Leave empty to store manual requests locally without sending events. Configuring a key enables external event sends for new manual runs even with scheduling off. |
| `SCHEDULES_ENABLED` | Defaults to `false`. Setting `true` requires nonblank `INNGEST_EVENT_KEY` and `INNGEST_SIGNING_KEY`. |

Only lowercase `true` and `false` are accepted. Leave both flags off for sign-in testing. The checks validate configuration without contacting or activating any provider.

Run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` from the root. The production API export does not start a listener.

### Optional GitHub sign-in

With the four sign-in variables omitted, the shell stays usable and sign-in shows as unavailable. `npm run test:integration` exercises sign-in and logout locally without a GitHub account. The fake provider is injected by tests only.

1. For live local testing, use a dedicated [GitHub OAuth app](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) with homepage `http://localhost:5173` and callback `http://localhost:5173/api/auth/github/callback`. Use the Vite origin throughout the flow. GreatBot requests no scopes and rejects a token response with nonempty scopes.
2. In the ignored root `.env.local`, set `MONGODB_URI` and all four sign-in variables from [.env.example](.env.example). Use the app's `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. Set `ALLOWED_GITHUB_IDS` to the invited accounts' immutable positive decimal IDs, comma-separated without spaces. Usernames cannot grant access.
3. Set `SESSION_SECRET` to an independent random value. Generate one privately with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it out of screenshots, chat, Git and browser variables.
4. Restart `npm run dev`. Select **Sign in with GitHub** and check your display name. An incomplete configuration stops startup and lists the affected field names.

Production requires an HTTPS origin and a separate OAuth app. The API rejects insecure auth requests. When deploying behind TLS termination, configure Express to trust only the verified proxy boundary before serving auth traffic. No proxy is trusted by default. See the [auth contract](docs/07-api-specification.md#sign-in-and-logout).

### Try two agent profiles

1. Select **+ New agent** and save the editable **Release Scout** example. Create **Issue Triage** with “Group public issues by label and highlight recurring themes.”
2. Refresh, edit one profile and disable the other. Confirm that both changes survive a second refresh. Enabling a profile leaves paused schedules off.
3. Sign out to clear the profiles from the page. For a credential-free check, run `npm test` and `npm run test:integration`.

Saving stores the name and instructions in MongoDB. Only the server grants `github.read`. F07 makes no model or repository calls. Later AI runs may send profile instructions, task goals and selected public GitHub text to a model. Use non-sensitive examples.

### Try a task assignment

1. Set `ALLOWED_REPOS=langchain-ai/langchainjs` in the root `.env.local`, restart the API and sign in. Create or enable a profile.
2. Select **+ New task**, choose the agent and repository, and enter a title and goal. Save and refresh. Check the assignment, **Schedule off** and **v1**. Saving makes no provider call and starts no run.
3. Open **Edit task** in two tabs. Save a different title in each. The second tab keeps its draft. Copy any text you want to keep before choosing **Reload latest**, which replaces the draft.

### Try Run Now

With the event key blank, select **Run Now** on an approved task with an enabled agent. The card shows **Queueing…**, then the saved run ID and status. Copy the ID before refreshing. **Retry request** reuses the same key in the open page if the response is lost. Choosing **Run Now** again after acceptance creates a new request.

Closing the page leaves the record in MongoDB. For a credential-free check, run `npm run test:integration`. The enqueue suite exercises the [Inngest v4 sender](https://www.inngest.com/docs/reference/typescript/events/send) with a local fetch stub. The [worker suite](apps/api/tests/worker.integration.test.ts) signs local requests with a temporary test key and verifies a labeled fixture result, replay and claim protection. An accepted request alone does not guarantee delivery.

The signed worker endpoint is mounted only when sign-in and `INNGEST_SIGNING_KEY` are configured. Signature checks stay on locally. Keep both Inngest keys blank for isolated tests. No cloud registration is required for the tests.

### Database setup and isolated tests

Keep `MONGODB_URI` unset for the database-free shell. If configured, the local API connects and creates missing [task, run and event indexes](docs/06-database-design.md) before listening. Use a database you control. An unreachable server or conflicting index stops startup. Check the database name, existing data and access settings without posting your URI. Health remains a process-only check.

Run `npm run test:integration` separately from the fast suite. The test harness starts a real, temporary MongoDB process bound to loopback with its own storage and a fresh database ending in `_test`. It never reads an application URI for its connection or clears a shared database. It can download a MongoDB binary on first use. To use an existing installation instead, set the executable path for this PowerShell session, adjusting the version as needed.

```powershell
$env:MONGOMS_SYSTEM_BINARY = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
$env:MONGOMS_VERSION = "9.0.4"
npm.cmd run test:integration
```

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
