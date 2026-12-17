# 05 · System architecture

A modular monolith keeps the API and worker code in one release. Inngest calls signed handlers on demand. MongoDB holds the user-visible truth. A browser may disconnect after the API accepts a run.

```mermaid
flowchart TB
  subgraph Browser
    UI[React workspace and public fixture]
  end
  subgraph Vercel
    WEB[Static Vite assets]
    API[Express API]
    AUTH[Session and ownership checks]
    HANDLER[Inngest signed endpoint]
    JOBS[Dispatcher and run handler]
    AI[LangChain pipeline]
  end
  UI --> WEB
  UI -->|Same-origin JSON| API
  API --> AUTH
  AUTH --> OAUTH[GitHub OAuth]
  API --> DB[(Atlas)]
  API -->|Run ID| IN[Inngest Cloud]
  IN -->|Cron or event| HANDLER
  HANDLER --> JOBS
  JOBS --> DB
  JOBS -->|Approved read| GH[GitHub REST]
  JOBS --> AI
  API -->|Chat| AI
  AI --> GEM[Gemini]
```

## Target code layout

```text
GreatBot/
  package.json                  private npm workspaces, scripts, Node 24.x
  package-lock.json
  tsconfig.base.json            strict shared options
  .env.example                  placeholders only
  .gitignore
  src/index.ts                  production default export of Express app
  public/                       generated Vite build, ignored by Git
  apps/
    web/
      index.html
      vite.config.ts            development proxy and production output
      src/
        main.tsx
        pages/                  Sample, Dashboard, Agents, Tasks, Run, Chat
        features/               agents, tasks, runs, chat, memory
        components/             forms, status, empty states, accessible dialogs
        hooks/                  polling and session
        services/api.ts         fetch, CSRF, errors, request IDs
        lib/                    time formatting and source links
    api/
      src/
        app.ts                  createApp, middleware and route composition
        dev.ts                  local listener only
        config/env.ts           typed configuration validation
        middleware/             session, auth, ownership, limits, errors
        modules/
          auth/                 OAuth, callback and session
          agents/               profiles and tool policy
          tasks/                configuration and scheduling
          runs/                 enqueue, claim, timeline and reports
          chat/                 bounded conversation
          memory/               explicit preferences
        ai/
          models/google.ts      ChatGoogle factory
          tools/github.ts       fixed public GitHub integration
          prompts/digest.ts     immutable instructions and input schema
          digest.ts             validated summary and deterministic fallback
        jobs/
          client.ts             single Inngest client
          dispatch.ts           due tasks and reconciliation
          execute.ts            resumable run stages
          serve.ts              signed HTTP adapter
        lib/                    database, time, safe logging and usage counters
  packages/shared/src/          Zod schemas, status constants and DTO types
  tests/                        integration fixtures and Playwright specs
  .github/workflows/ci.yml
  docs/                         this handbook and progress records
```

Within a module start with `routes.ts`, `service.ts` and `model.ts` only where each has a concrete job. Co-locate unit tests. Keep shared code browser-safe. Do not import server configuration into the web bundle. Use workspace exports and compile shared contracts before consuming builds. No separate queue container is required.

## Boundaries

| Layer | Owns | Depends on |
|---|---|---|
| Routes | Session, request validation, HTTP response | Module services |
| Module services | Business policy and ownership | Mongoose models, clock, event publisher |
| Worker | Checkpoints, retries, status and recovery | Run service, GitHub reader, digest generator |
| AI | Prompt assembly, output validation | ChatGoogle and shared Zod schemas |
| UI | Navigation, loading states, refresh and forms | Published API responses only |

## Manual execution

```mermaid
sequenceDiagram
  actor User
  participant UI as Dashboard
  participant API as Express
  participant DB as MongoDB
  participant Q as Inngest
  participant W as Worker
  User->>UI: Run now
  UI->>API: POST run with idempotency key
  API->>DB: Upsert queued run
  API->>Q: Send run ID with timeout
  API-->>UI: 202 and run ID
  Note over DB,Q: Dispatcher recovers missed sends
  Q->>W: Signed invocation
  W->>DB: Claim and append activity
  W->>W: Fetch GitHub and validate summary
  W->>DB: Guarded terminal write
  UI->>API: Poll run and events
  API-->>UI: Status and report link
```

## Configuration and runtime

Use a Vite proxy for `/api` to `http://localhost:3000` from `http://localhost:5173`. In production the root Express entry re-exports the app and Vite builds into the root `public` directory. Use `/#/runs/<id>` style navigation. Keep a separate dedicated Vite source-assets directory so build output never overwrites handwritten files. See [deployment](16-deployment.md) for the commands and environment contract.

Save a draft task without launching it. Only explicit Run Now or a due schedule can queue work. The model cannot change scheduling, permissions or destination URLs.

---

[Guide index](../README.md) · [Previous](04-ai-model-comparison.md) · [Next](06-database-design.md)
