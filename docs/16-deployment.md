# 16 · Deploy the free portfolio version

**F35 target** · One [Render Free web service](https://render.com/docs/free) serves the Vite build and Express API. This is a deployment package and local rehearsal. No public URL, cloud OAuth flow or unattended execution has been verified.

```mermaid
flowchart LR
  Dev[GitHub repository] -->|Build| V[Render web service]
  Browser -->|HTTPS| V
  V -->|TLS| DB[(Atlas Free)]
  V -->|Event| Q[Inngest Cloud]
  Q -->|Signed request| V
  V --> GH[GitHub API]
  V --> AI[Gemini unpaid project]
```

The [₹0 build guide](../ZERO_COST_BUILD_GUIDE.md#deploy) includes a second free hosting path for restricted Atlas access. Choose one host only. This implementation uses Render so its regional outbound ranges can be reviewed before database access.

## 1 · Check the free plan boundaries

| Provider | Baseline and decision |
|---|---|
| [Render Free](https://render.com/docs/free) | Confirm account eligibility and included usage before publishing. A service can sleep after 15 minutes of inactivity. Cold starts may delay or interrupt delivery. |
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

Keep the development template separate from hosted settings. Omit `INNGEST_DEV` on Render. Use the staged configuration in section 5. Do not copy local credentials or any production secret to a client variable.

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

## 5 · Build and verify a single origin

Run `npm ci`, `npm run build`, then `npm start` with Node 24 and no production variables. The listener binds only to 127.0.0.1 locally. Open [the sample](http://127.0.0.1:3000/#/) and [health](http://127.0.0.1:3000/api/health). The public sample works without credentials. Unconfigured sign-in returns 503. Run `npm run test:e2e` for a separate isolated rehearsal including OAuth, private denials, session logout and the same static adapter. The local build produces `apps/web/dist` and `apps/api/dist/start.js`. Hash navigation needs no wildcard rewrite.

### Remaining external steps, only after authorization

The [Render Blueprint](../render.yaml) defines one Free web service in Singapore, with automatic deployment on commits disabled. Select the reviewed F35 branch as the Blueprint source for the initial release. The service inherits that branch. Confirm the region before creation because it cannot be edited later. The start command uses Render’s [assigned external URL](https://render.com/docs/environment-variables) when no explicit `APP_ORIGIN` is set. It never takes the origin from an incoming request. The Blueprint contains no credentials, databases or other services. Check the [Blueprint settings](https://render.com/docs/blueprint-spec) and disable automatic Blueprint syncing during verification. Once integrated, switch the deployment source to the verified release branch.

1. Confirm personal free eligibility, quotas and absence of paid overages. Choose one [Render web service](https://render.com/docs/web-services) using the repository root and the reviewed commit. Disable automatic deploys until release checks pass. Set [Node 24.x](https://render.com/docs/node-version) and use `npm ci --include=dev && npm run build` and `npm start`. Set health path `/api/health`. Render supplies `RENDER=true` and `PORT`. The listener binds 0.0.0.0 only on Render. It trusts one proxy hop for TLS termination. Verify the platform overwrites forwarding headers and restricts direct access before enabling sessions.
2. Set `NODE_ENV=production`, `APP_ORIGIN` to the exact assigned HTTPS origin, `AI_ENABLED=false`, `AI_ELIGIBILITY_CONFIRMED=false`, `SCHEDULES_ENABLED=false` and `DIGEST_MODE=github`. Omit model and Inngest keys and all development flags. Verify the sample, hashed assets, JSON health and disabled sign-in. No workspace access is available at this stage.
3. Review [regional outbound ranges](https://render.com/docs/outbound-ip-addresses) and obtain explicit approval before any Atlas network change. Never open access globally. Provision an authorized Free database named `greatbot_production` with its own least-privilege user and TLS SRV URI. If access cannot be approved, stop here.
4. Register a separate production GitHub OAuth app with the exact HTTPS origin plus `/api/auth/github/callback`. Set server-only `MONGODB_URI`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `SESSION_SECRET`, `ALLOWED_GITHUB_IDS` and `ALLOWED_REPOS`. Redeploy. Connection and index initialization must complete before listening. Check anonymous 401 responses, invited and denied login, secure cookies, logout, hash reloads and private no-store headers. Do not enqueue live runs before worker registration.
5. Record the actual URL and commit only after verification. Leave AI and daily schedules disabled until separate provider and delivery checks succeed. The details below are future release steps.

## 6 · Sync and observe

1. Deploy the production branch. Manually sync `https://<production-host>/api/inngest` from the Inngest dashboard. Resync after changes if manual. Confirm both function IDs and the five-minute trigger. Register one production app only.
2. Check that the hosted endpoint can be reached by Inngest and that production signature verification remains active. Keep session middleware from intercepting this path. Avoid a second scheduler in preview.
3. Confirm login, create one task, run now and verify a sourced report. Turn on the schedule flag and redeploy. Set a daily time at least ten minutes ahead and turn off the computer. Verify a completed run and the next day’s date when you return.
4. Review heartbeat age, oldest queued run, retries, terminal failures, model call counts, GitHub remaining quota and Atlas usage. A missing heartbeat for 15 minutes warrants investigation. Check the Inngest dashboard separately because a failed dispatcher cannot report its own outage.
5. Record the production commit, redacted evidence and rollback target. Do not put private dashboards or raw logs in the public README.

## Rollback and free-tier recovery

Disable `SCHEDULES_ENABLED` to stop new scheduled work while retaining manual recovery. Disable `AI_ENABLED` to use source lists and turn off model chat. To halt all execution pause both functions in Inngest and revoke affected secrets if needed. Redeploy changed flags, restore the previous tested Render deployment and resync its functions. Reconcile pending runs by their original keys before resuming. Avoid destructive database changes during rollback.

When approaching a free limit, pause new work, reduce the number of enabled schedules or wait for reset. Keep browsing saved results available when possible. Never purchase a worker or silently fail over to a paid provider.

---

[Guide index](../README.md) · [Previous](15-testing.md) · [Next](17-troubleshooting.md)
