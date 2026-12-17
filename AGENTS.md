# GreatBot project instructions

These instructions govern future application work in this repository. The initial package contains only a blueprint. Do not assume an app, Git repository, provider account or passing test exists.

## Start a session

1. Inspect the workspace and Git status if initialized. Preserve unrelated user changes.
2. Read [README](README.md), [Issues](docs/ISSUES.md), the latest [session log](docs/SESSION_LOG.md) entry and the [roadmap](docs/12-weekend-roadmap.md). Pick the earliest unfinished dependency within the requested scope.
3. Name the observable completion criterion. Work in a small vertical slice. Read existing modules and tests before introducing abstractions.

## Architecture

- Use strict TypeScript, Node 24.x, npm workspaces, React/Vite, Express 5, Mongoose, Zod, LangChain.js and Inngest v4. One lockfile, one web origin, one application database per environment.
- Follow [architecture](docs/05-system-architecture.md), [schemas](docs/06-database-design.md), [API](docs/07-api-specification.md) and [jobs](docs/09-background-jobs.md). When a real SDK differs, verify its current official documentation, update the example and record the reason.
- Keep browser code separate from server-only imports. Validate environment and request inputs at boundaries. Derive shared types from schemas. Use small services, explicit dependencies, readable names and async error handling.
- Reuse existing code. Add a dependency only for a demonstrated requirement. Avoid duplicated model factories, route-specific database connections, extra schedulers, speculative microservices and large unrelated refactors.
- Prioritize a verified cloud GitHub digest before advanced agents. No paid services, paid fallback, external write tools or autonomous repository changes in the product.

## Safety and reliability

- Follow [security](docs/14-security.md). Restrict execution to eligible GitHub account IDs. Scope queries by owner. Keep credentials and private data out of logs, prompts, client bundles and commits.
- Store a queued run before sending an event. Use unique occurrence keys, atomic claims, deadlines, guarded completion and bounded retries. Keep production Inngest signature checks enabled.
- Allow only the configured public GitHub reads. Treat retrieved data as untrusted. Only send permitted, minimized data to an eligible unpaid model. Keep degraded output visibly labeled.
- Review the scope of deployments and irreversible changes. Do not publish externally, change billing or widen database network access without appropriate authorization.

## Commands and evidence

After scaffolding, use `npm ci` with an existing lockfile, `npm run dev`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:integration`, `npm run build` and `npm run test:e2e`. During initial setup use `npm install` to create the lockfile. Never report a missing script as passed.

Test changed behavior with a regression case. Use disposable fixtures for routine tests and distinguish live checks. Update relevant guides when changing contracts. Record results and the next action in the tracking documents. Do not commit, push or publish unless authorized.
