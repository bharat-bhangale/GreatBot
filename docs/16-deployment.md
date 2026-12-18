# 16 · Deploy the free portfolio version

**Target** · One personal, noncommercial Vercel Hobby project serves the React build and Express API. Inngest Cloud wakes the executor through a signed HTTP request. Atlas stores results. The developer machine can be off. There is no resident server process or guaranteed uptime.

```mermaid
flowchart LR
  Dev[GitHub repository] -->|Build| V[Vercel project]
  Browser -->|HTTPS| V
  V -->|TLS| DB[(Atlas Free)]
  V -->|Event| Q[Inngest Cloud]
  Q -->|Signed request| V
  V --> GH[GitHub API]
  V --> AI[Gemini unpaid project]
```

The [₹0 build guide](../ZERO_COST_BUILD_GUIDE.md#deploy) includes a second free hosting path for restricted Atlas access. Choose one host only. The Vercel-specific examples below describe the original path.

## 1 · Check the free plan boundaries

| Provider | Baseline and decision |
|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Personal noncommercial use under [Vercel terms](https://vercel.com/legal/terms). Review included usage. [Function duration](https://vercel.com/docs/functions/limitations) shows 300 seconds on Hobby with Fluid compute. Keep an attempt below 90 seconds. |
| [Inngest Free](https://www.inngest.com/pricing) | 50k monthly executions and five concurrent steps listed. A function and its steps each count. Estimate about 17,280 executions monthly for the dispatcher alone. Monitor actual usage. |
| [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) | 0.5 GB total storage, up to 500 connections, automatic pause after 30 days with zero connections. No reliance on paid backup features. |
| [Gemini](https://ai.google.dev/gemini-api/docs/pricing) | Use only a project without paid billing. Verify the two configured models in the account and check data terms. Never assume a fixed daily allowance. |
| [GitHub REST](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api) | Unauthenticated access generally has 60 requests/hour per originating IP. Shared cloud egress can exhaust this sooner. Respect rate-limit headers and cache useful results. |

Choose only free plans and avoid trials that require upgrades. If the host or account cannot satisfy a condition, document the blocker and preserve the public fixture. Do not claim continuous service from a free tier.

## 2 · Provision in order

1. Create a personal repository. Add ignores for credentials, generated output, logs and test artifacts before staging files. Keep the application and blueprint together. Reserve a stable production URL by deploying a bare health endpoint and sample first.
2. Create an Atlas Free cluster near the function region. Use separate databases and separate least-privilege database users for local and production access. Use TLS, a generated password and the SRV connection URI. Encode special characters. Create unique indexes before allowing events.
3. In GitHub developer settings register a local OAuth app with callback `http://localhost:5173/api/auth/github/callback`. Register another for the production origin plus `/api/auth/github/callback`. Keep the origins fixed. The Vite proxy forwards local requests. Do not use changing preview URLs for sign-in.
4. Create a Google AI Studio project and server-side key following [API key guidance](https://ai.google.dev/gemini-api/docs/api-key). Verify free access and eligibility. Test one tiny safe response and inspect usage. Keep AI disabled until this succeeds.
5. Create an Inngest Free environment. Configure the event key for sending and signing key for accepting HTTP requests. Keep production and development separate.
6. Add server environment values to production only. Redeploy after adding or rotating them. Keep production secrets out of preview builds. Never print populated configuration.

### Atlas connectivity decision

The [Atlas IP access list](https://www.mongodb.com/docs/atlas/security/ip-access-list/) can allow your current development IP. Vercel Hobby uses dynamic outbound addresses. [Static egress IPs](https://vercel.com/docs/connectivity/static-ips) are intended for paid plans. Adding a developer laptop IP alone will not authorize production functions.

Avoid opening Atlas to all IPv4 addresses. If the approved network policy cannot accommodate Vercel Hobby, use one [Render Free web service](https://render.com/docs/free) and review its [regional outbound ranges](https://render.com/docs/outbound-ip-addresses) for the Atlas list. These ranges are shared and require approval. If no acceptable route is available, keep the public sample static and the live gate open.

Cache the Mongo connection promise per warm instance. Use a small pool such as `maxPoolSize: 5`, a finite server selection timeout, and clear a rejected cached promise. Share a connection with the session store when supported. Monitor total connections across instances.

## 3 · Environment template

These values are placeholders. During implementation save a redacted template as `.env.example`. The local server reads a gitignored root `.env.local`. Validate booleans explicitly so the string `false` cannot enable a feature.

```dotenv
NODE_ENV=development
APP_ORIGIN=http://localhost:5173
PORT=3000
MONGODB_URI=<development-srv-uri-with-database>
SESSION_SECRET=<at-least-32-random-bytes>
GITHUB_CLIENT_ID=<local-oauth-app-id>
GITHUB_CLIENT_SECRET=<local-oauth-app-secret>
ALLOWED_GITHUB_IDS=12345678,23456789
ALLOWED_REPOS=langchain-ai/langchainjs
GOOGLE_API_KEY=<unpaid-server-key>
GEMINI_MODEL=gemini-3.5-flash-lite
DIGEST_MODE=fixture
AI_ELIGIBILITY_CONFIRMED=false
GEMINI_SECONDARY_MODEL=gemini-3.1-flash-lite
AI_ENABLED=false
SCHEDULES_ENABLED=false
INNGEST_DEV=1
INNGEST_EVENT_KEY=<production-only>
INNGEST_SIGNING_KEY=<production-only>
```

Use actual numeric IDs only after confirming invitations. For production set `NODE_ENV=production`, replace APP_ORIGIN with the HTTPS origin without trailing slash, use production database and OAuth settings, **remove INNGEST_DEV entirely** and supply the two production Inngest keys. Omit local-only PORT on Vercel. Enable AI only after a successful eligibility and smoke check. Enable scheduling after registration and index checks. Missing production secrets must fail closed. No client-side secret variables are needed.

## 4 · Run locally

After scaffolding, define `npm run dev` to launch Vite on 5173 and the API on 3000. Use Vite’s `/api` development proxy. Start the [Inngest Dev Server](https://www.inngest.com/docs/local-development) in a second terminal after reviewing the CLI source and version. Pin the tested CLI version for repeatability.

```powershell
npm ci
npm run dev
```

```powershell
npx --ignore-scripts=false inngest-cli@latest dev --no-discovery -u http://localhost:3000/api/inngest
```

Open `http://localhost:8288` and verify both functions appear. Confirm the health route through port 5173. Use an isolated test DB for automated tests. A local run alone cannot establish cloud availability.

## 5 · Build a single origin

Use the repository root as Vercel’s project root. Choose the Express framework preset, Node 24.x, install command `npm ci` and build command `npm run build`. Leave framework output detection intact. Vercel’s [Express guide](https://vercel.com/docs/frameworks/backend/express) documents the default export and static assets under root `public/`. Do not depend on `express.static()` for hosted assets.

Root `src/index.ts` should be a small deployment adapter. Use ESM and compatible NodeNext import resolution for server code. Keep the local listener in a separate file.

```ts
import { createApp } from "../apps/api/src/app.js"
export default createApp()
```

The root build compiles shared contracts, checks the API and runs the web workspace build. From `apps/web/vite.config.ts` configure a dedicated generated output directory. Never put handwritten files in the root public folder when using this example.

```ts
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true, proxy: { "/api": "http://localhost:3000" } },
  build: { outDir: "../../public", emptyOutDir: true }
})
```

Verify `/` and `/index.html` serve the compiled page, a hashed asset loads, `/#/dashboard` refreshes, and `/api/health` returns JSON. If root index resolution differs, add an explicit Express GET for `/` redirecting to `/index.html`. Keep API paths outside SPA fallback rules. Ensure the API imports only shared code and server modules, never Vite bundles.

## 6 · Sync and observe

1. Deploy the production branch. Use the [Inngest Vercel integration](https://www.inngest.com/docs/deploy/vercel) or manually sync `https://<production-host>/api/inngest` from the Inngest dashboard. Resync after changes if manual. Confirm both function IDs and the five-minute trigger. Register one production app only.
2. Check that the hosted endpoint can be reached by Inngest and that production signature verification remains active. Keep session middleware from intercepting this path. Avoid a second scheduler in preview.
3. Confirm login, create one task, run now and verify a sourced report. Turn on the schedule flag and redeploy. Set a daily time at least ten minutes ahead and turn off the computer. Verify a completed run and the next day’s date when you return.
4. Review heartbeat age, oldest queued run, retries, terminal failures, model call counts, GitHub remaining quota and Atlas usage. A missing heartbeat for 15 minutes warrants investigation. Check the Inngest dashboard separately because a failed dispatcher cannot report its own outage.
5. Record the production commit, redacted evidence and rollback target. Do not put private dashboards or raw logs in the public README.

## Rollback and free-tier recovery

Disable `SCHEDULES_ENABLED` to stop new scheduled work while retaining manual recovery. Disable `AI_ENABLED` to use source lists and turn off model chat. To halt all execution pause both functions in Inngest and revoke affected secrets if needed. Redeploy changed flags, restore the previous tested Vercel deployment and resync its functions. Reconcile pending runs by their original keys before resuming. Avoid destructive database changes during rollback.

When approaching a free limit, pause new work, reduce the number of enabled schedules or wait for reset. Keep browsing saved results available when possible. Never purchase a worker or silently fail over to a paid provider.

---

[Guide index](../README.md) · [Previous](15-testing.md) · [Next](17-troubleshooting.md)
