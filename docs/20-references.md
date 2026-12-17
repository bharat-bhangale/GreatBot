# 20 · Research and verification register

**Snapshot · 16 December 2026.** Follow the exact source linked for each decision. Provider pages, SDK defaults and access policies are mutable. Before implementation, compare the installed package versions and your actual account limits with these documents. Record any difference in [the session log](SESSION_LOG.md).

## Reference project

- [GreatStack tutorial and creator description](https://youtu.be/D7b7hVvOBeI), [project page](https://greatstack.dev/p/greatbot) and [preview](https://greatbot-gs.vercel.app). [Chapter 01](01-reference-analysis.md) maps sampled evidence to timestamps. No continuous viewing, transcript review or authenticated source inspection is claimed.

## Model and framework sources

| Source | Verify |
|---|---|
| [Google model list](https://ai.google.dev/gemini-api/docs/models), [pricing](https://ai.google.dev/gemini-api/docs/pricing), [rate limits](https://ai.google.dev/gemini-api/docs/rate-limits) | Stable identifiers, standard text rates, free access and per-project limits |
| [Gemini terms](https://ai.google.dev/gemini-api/terms), [regions](https://ai.google.dev/gemini-api/docs/available-regions), [key setup](https://ai.google.dev/gemini-api/docs/api-key) | Eligibility, unpaid data use, project and key restrictions |
| [Anthropic model overview](https://platform.claude.com/docs/en/about-claude/models/overview), [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing) | IDs, thinking, latency labels, token caps and price qualifiers |
| [OpenAI models](https://developers.openai.com/api/docs/models), [API pricing](https://developers.openai.com/api/docs/pricing) | Standard context, rates, reasoning controls and tool support |
| [LangChain JS](https://docs.langchain.com/oss/javascript/langchain/overview), [Google adapter](https://docs.langchain.com/oss/javascript/integrations/chat/google), [typed output](https://docs.langchain.com/oss/javascript/langchain/structured-output) | Current integration package, constructor, model invocation and validation |
| [LangGraph JS](https://docs.langchain.com/oss/javascript/langgraph/overview), [upstream source](https://github.com/langchain-ai/langgraphjs) | Checkpoints, state and approval workflows |

## Implementation sources

- **Frontend** · [React](https://react.dev/learn/build-a-react-app-from-scratch), [Vite](https://vite.dev/guide/), [Next.js](https://nextjs.org/docs), [Tailwind](https://tailwindcss.com/docs/installation/using-vite), [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery).
- **Server** · [Node release lifecycle](https://nodejs.org/en/about/previous-releases), [Express 5](https://expressjs.com/en/guide/migrating-5.html), [Express session](https://expressjs.com/en/resources/middleware/session.html), [Mongoose](https://mongoosejs.com/docs/guide.html), [Zod](https://zod.dev/).
- **Data** · [Atlas Free limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), [network access](https://www.mongodb.com/docs/atlas/security/ip-access-list/), [unique indexes](https://www.mongodb.com/docs/manual/core/index-unique/), [TTL cleanup](https://www.mongodb.com/docs/manual/core/index-ttl/).
- **Identity and evidence** · [GitHub OAuth](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps), [releases](https://docs.github.com/en/rest/releases/releases), [issues](https://docs.github.com/en/rest/issues/issues), [rate limits](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).
- **Jobs** · [Inngest pricing](https://www.inngest.com/pricing), [v4 functions](https://www.inngest.com/docs/reference/typescript/functions/create), [scheduling](https://www.inngest.com/docs/guides/scheduled-functions), [HTTP adapter](https://www.inngest.com/docs/learn/serving-inngest-functions), [local development](https://www.inngest.com/docs/local-development), [Vercel sync](https://www.inngest.com/docs/deploy/vercel).
- **Hosting** · [Vercel Hobby](https://vercel.com/docs/plans/hobby), [terms](https://vercel.com/legal/terms), [function limits](https://vercel.com/docs/functions/limitations), [cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing), [Express hosting](https://vercel.com/docs/frameworks/backend/express), [static IPs](https://vercel.com/docs/connectivity/static-ips).
- **Tools** · [Antigravity instructions](https://antigravity.google/docs/learn/prompting/), [customizations](https://antigravity.google/docs/customization-discovery/), [Claude Code memory](https://code.claude.com/docs/en/memory), [hooks](https://code.claude.com/docs/en/hooks), [Cursor rules](https://cursor.com/docs/context/rules).
- **Testing** · [Vitest](https://vitest.dev/guide/), [Supertest](https://github.com/forwardemail/supertest), [Playwright](https://playwright.dev/docs/ci), [OWASP prompt injection guidance](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html).

## Upstream repositories to consult

Use the tagged version matching the lockfile when comparing code. Start with [LangChain.js](https://github.com/langchain-ai/langchainjs), [Inngest JS SDK](https://github.com/inngest/inngest-js), [Express](https://github.com/expressjs/express), [Mongoose](https://github.com/Automattic/mongoose) and [React](https://github.com/facebook/react). Check release notes and documented examples before copying an issue workaround.

The feature priorities, time estimates, example data, operating caps and cost scenarios are engineering recommendations. No independent model benchmark, paid account test, uptime measurement or production deployment was performed for this blueprint.

---

[Guide index](../README.md) · [Previous](19-future-roadmap.md)
