# 03 · Stack decisions for a two-day build

Use a single TypeScript repository, one browser origin, one Mongo database and one managed job service. Keep provider-specific code behind small functions. Each additional service creates another account, quota and failure case.

| Decision | Choose now | When to reconsider |
|---|---|---|
| React vs Next.js | [React with Vite](https://react.dev/learn/build-a-react-app-from-scratch) for an authenticated dashboard with a static public sample. Use hash routing to avoid SPA fallback rules. | [Next.js](https://nextjs.org/docs) if public indexed pages, server rendering or a team’s existing conventions justify learning its server/client boundaries. |
| Server | [Express 5](https://expressjs.com/en/guide/migrating-5.html) on [Node 24 LTS](https://nodejs.org/en/about/previous-releases). Familiar middleware, small modules and async error forwarding. | Fastify for a measured HTTP bottleneck, NestJS for a larger team needing formal module conventions. |
| UI | Vite, Tailwind, TanStack Query. Use native controls first. Add shadcn/ui selectively for dialogs or focus handling. | Add a client store only when cross-screen transient state becomes hard to manage. |
| Persistence | [Atlas Free](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/) and Mongoose. Store flexible report data and enforce unique run keys. | Use local MongoDB Community for development and isolated test data. |
| Authentication | [GitHub OAuth](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) plus Mongo-backed sessions. No password handling or email setup. | Managed identity when invites, organizations or additional identity providers become a product. |
| Jobs | [Inngest](https://www.inngest.com/docs/guides/scheduled-functions) delivers signed HTTP requests, schedules work, stores step progress and retries. | [BullMQ](https://docs.bullmq.io/) plus Redis and a continuously running worker for greater queue control when you can fund and operate both. |
| Scheduling | One five-minute cloud dispatcher for all tasks. Store each next due time in Mongo. | A process-local cron timer requires a continuously running process and coordination across replicas. [Hobby cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) lacks this cadence. |
| Progress | Poll active run details every 3 seconds while visible. Resume by event cursor. | SSE for one-way lower latency, WebSockets for genuinely bidirectional collaboration. Both add connection lifecycle work. |
| AI | [LangChain.js](https://github.com/langchain-ai/langchainjs) and [ChatGoogle](https://docs.langchain.com/oss/javascript/integrations/chat/google) with a fixed workflow. | LangGraph for branching, saved checkpoints and approvals. Keep one owner for retries. |
| Hosting | One [Vercel Express project](https://vercel.com/docs/frameworks/backend/express) with compiled static assets and an Inngest HTTP endpoint. | [Render Free](https://render.com/docs/free) can host the same origin with [shared regional outbound addresses](https://render.com/docs/outbound-ip-addresses). Review idle spin-down and quotas. |

## Installation contract

Check Node locally and in CI. Choose 24.x explicitly in all three environments, including [Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions). A newer local major may hide compatibility problems. Use one npm lockfile and workspaces named `@greatbot/web`, `@greatbot/api` and `@greatbot/shared`.

After the workspace manifests exist, these are representative installs from the root. Keep Express as a direct root dependency for the deployment entry and declare it in the API package that imports it. Check peer ranges and commit the resolved lockfile.

```powershell
npm install express@5
npm install -w @greatbot/api express@5 mongoose express-session connect-mongo helmet inngest@4 luxon
npm install -w @greatbot/api langchain @langchain/core @langchain/google zod
npm install -w @greatbot/shared zod
npm install -w @greatbot/web react react-dom @tanstack/react-query
npm install -D -w @greatbot/web vite @vitejs/plugin-react tailwindcss @tailwindcss/vite
npm install -D typescript tsx vitest supertest @playwright/test eslint typescript-eslint prettier
npm install -D @types/node@24 @types/express @types/express-session @types/luxon @types/react @types/react-dom @types/supertest
```

Use Node’s built-in fetch and crypto for HTTP and random values. Use a maintained OAuth client with state and PKCE support or the documented GitHub exchange in [Security](14-security.md). Use an escaped text view with separately validated links for reports. Add a Markdown renderer only if raw HTML stays disabled.

Pin effective versions through `package-lock.json`. Reproduce builds with `npm ci`. Review major version upgrades individually, especially Inngest v3 to v4 and legacy Gemini packages. Check [upstream Inngest JS](https://github.com/inngest/inngest-js) when installed types disagree with an example.

---

[Guide index](../README.md) · [Previous](02-product-requirements.md) · [Next](04-ai-model-comparison.md)
