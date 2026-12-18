# 14 · Security and privacy controls

Treat the deployment as a small, invite-only developer demo. A public landing page serves a static example. Every real task runs under an identified owner.

## Authentication flow

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Express
  participant G as GitHub
  participant M as MongoDB
  B->>A: Start login
  A->>M: Store short-lived state and PKCE verifier
  A-->>B: Redirect with S256 challenge
  B->>G: Authorize public identity
  G-->>A: Callback via browser with code and state
  A->>A: Verify and consume state
  A->>G: Exchange code and verifier then read user
  A->>A: Check numeric GitHub ID and discard token
  A->>M: Regenerate session and CSRF token
  A-->>B: Secure cookie and fixed dashboard redirect
```

Use separate local and deployed [GitHub OAuth apps](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps). Request no repository scopes. Generate state and PKCE verifier with cryptographic randomness. Use SHA-256 and base64url for the challenge. Expire the pending login after ten minutes. Bind it to that browser session and consume once. Compare the immutable numeric ID from authenticated `GET /user` with `ALLOWED_GITHUB_IDS`. Avoid username-based authorization.

Store only necessary user identity and session metadata. Use [express-session](https://expressjs.com/en/resources/middleware/session.html) with connect-mongo, a random secret of at least 32 bytes, `resave: false`, `saveUninitialized: false`, `HttpOnly`, `SameSite=Lax` and a 24-hour maximum. Require HTTPS and a Secure cookie in production. Configure the trusted proxy boundary for the actual host and test the resulting Set-Cookie header. Use a host-only cookie. Destroy the session and clear the same cookie on logout.

## Authorization checklist

- [ ] For every workspace request, recheck active membership. Derive ownerId server-side. Query by both ID and ownerId. Return 404 for inaccessible records.
- [ ] Verify parent and child ownership when assigning an agent, loading a report or deleting a memory. Never pass an unfiltered request body into a database update.
- [ ] Require same-origin checks and a session-bound CSRF header for state changes. Use fixed redirects and a strict JSON limit of 16 KB on ordinary application routes.
- Browser workspace reads also send the current session's in-memory CSRF token. A cookie switch in another tab makes the header stale. The API rejects a mismatch before serving data and leaves the replacement session intact. The client unmounts private panels and rechecks identity. Initial session discovery and public health require no token. Authorization always derives from the session and active invitation.
- [ ] Register the signed Inngest adapter independently. Reject unsigned production execution. Never enable local development mode in the deployed environment.
- [ ] Recheck membership, agent state and allowed repository in background jobs. Stop work on revocation. Scheduled edits before a run starts invalidate the old snapshot.
- [ ] Apply Helmet headers, restrictive same-origin content policy, no-store on private API responses, and no open cross-origin access.

## F30 local review and residual risks

- [Workspace middleware](../apps/api/src/middleware/workspace.ts) checks active invitations, origin and session-bound tokens. [OAuth routes](../apps/api/src/modules/auth/routes.ts) consume the pending session once and rotate the cookie after login. Resource filters include the authenticated owner and relevant parent identifiers.
- [Chat](../apps/api/src/modules/chat/routes.ts) rechecks persisted session existence, active membership, enabled profile and repository eligibility before invoking a provider and again before saving. The [digest](../apps/api/src/modules/ai/digest.ts) checks eligibility after reserving each call. A revocation cannot recall an already transmitted request. A rejected call can still consume a reservation. Environment allowlist changes require restarting deployed instances.
- [Express](../apps/api/src/app.ts) sets security headers and no-store before parsing API requests, including malformed bodies. [Inngest](../apps/api/src/modules/runs/worker.ts) uses its own signed production adapter and separate payload limit. Verify HTML response headers, HTTPS termination, forwarded IP handling and access-log redaction on the actual host before enabling live access. Application tests cannot establish how a host records OAuth query strings.
- [Report rendering](../apps/web/src/features/runs/ReportView.tsx) uses text and verified source links. The public example is synthetic. Bundle scanning checks known configuration names and fixture markers. It cannot identify every possible sensitive value. No real provider or hosted identity was used in this review.

## Free AI privacy gate

Read the [Gemini API terms](https://ai.google.dev/gemini-api/terms) before inviting anyone. Use the live workspace only for eligible adult developers in supported locations for professional developer use. The terms require paid services for API clients offered in the EEA, Switzerland or UK. Keep the live invitation list limited to confirmed eligible users. The public sample is static and makes no model requests. If eligibility cannot be established, keep AI disabled and use the source-only workflow.

Unpaid inputs may be reviewed or used for improvement. Display a notice before enabling live chat or saving agent instructions. Permit only non-sensitive demonstration text. Exclude personal or confidential data, tokens, full issue bodies, raw conversations from other agents and unnecessary account fields. Reject obvious sensitive-looking input and offer preset prompts. Automated filtering cannot guarantee privacy. If content is uncertain, omit it or skip generation.

## Tool boundary and prompt injection

Treat every repository field, task, preference and prior message as untrusted data. Keep application policy in code. Use the fixed GitHub origin and an exact approved repo list. Disable redirects, cap bytes and set deadlines. Never execute provided commands, dynamically load a tool, visit a link from a response or grant the model filesystem access. Validate output shape and source IDs, generate links on the server and escape all displayed text. Log only stage summaries.

A future write requires a recorded, expiring approval bound to the actual action and payload. See [orchestration](08-agent-orchestration.md). No weekend route should send email, create issues or change a repository.

## Initial operating limits

Login starts use a rolling MongoDB bucket keyed by an HMAC of the Express client IP. Trust only verified proxy hops. Manual runs reserve a distinct task and request key per owner per UTC day. A failed insert keeps its reservation so the same UUID can retry safely. These checks fail closed on storage errors and return 429 with `Retry-After` on exhaustion.

These are local policy defaults for a tiny demo, distinct from provider quotas. Lower them if the provider dashboard reports less capacity.

| Control | Default |
|---|---|
| Ordinary authenticated reads | 120 per user per minute, including polling |
| Login starts | 10 per trusted client IP per 15 minutes |
| Manual runs | 5 per user per UTC day |
| Active daily schedules | 1 per user, 3 across the demo |
| Chat | 5 messages per user per UTC day |
| Model calls | 20 across the demo per UTC day, counting secondary calls |
| GitHub calls | 30 across the demo per rolling hour, respect stricter upstream limits |
| Execution | 2 concurrent handlers, 3 claims per run, 90 seconds per attempt |
| Model | 30 seconds per call, 1,200 output tokens, maximum 2 calls per digest |

The [allowance service](../apps/api/src/modules/usage/allowance.ts) stores bounded request keys for UTC days and descending timestamp arrays for rolling windows. Reserve before calls. Deny the operation if storage fails. Generation budgets do not affect report reads. Lower `AI_DAILY_LIMIT` (1–20) or `GITHUB_HOURLY_LIMIT` (1–30) to match a smaller provider allowance. These local ceilings cannot guarantee a provider's free-tier availability. Keep paid billing disabled. Schedule capacity uses [atomic slots](06-database-design.md#example-task).

## Secrets and incident response

Keep API keys, OAuth secret, Mongo URI, session secret and Inngest keys on the server. Never place them in `VITE_*`, issue reports, shell history examples or model prompts. Redact authorization headers, cookies, OAuth query strings, input text and provider error bodies. If a secret is exposed, pause relevant jobs, revoke and replace the value at its provider, update the host, redeploy, invalidate impacted sessions and review usage. Git history cleanup alone does not revoke a credential.

For controls and implementation examples consult [Express production guidance](https://expressjs.com/en/advanced/best-practice-security.html) and [OWASP’s LLM prompt injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

---

[Guide index](../README.md) · [Previous](13-vibe-coding-prompts.md) · [Next](15-testing.md)
