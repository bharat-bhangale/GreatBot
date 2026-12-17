# 04 · Model selection, cost and reliability

**Research snapshot · 16 December 2026.** Prices below are provider-published standard USD per million tokens for text, input then output. They exclude caching discounts, batch discounts, tools, taxes and hosting. Account access, model retirement, regional pricing and actual quotas can change. Follow each model link before implementation.

## Candidate comparison

| Provider and API ID | Context / maximum output | Input / output USD | Practical fit |
|---|---|---|---|
| [Gemini](https://ai.google.dev/gemini-api/docs/models/gemini-3.5-flash-lite) `gemini-3.5-flash-lite` | 1,048,576 / 65,536 | 0.30 / 2.50 | Low-latency extraction, short summaries and chat. Free tier listed. Primary. |
| [Gemini](https://ai.google.dev/gemini-api/docs/models/gemini-3.1-flash-lite) `gemini-3.1-flash-lite` | 1,048,576 / 65,536 | 0.25 / 1.50 | Fast, economical second choice for simple prompts. Free tier listed. |
| [Gemini](https://ai.google.dev/gemini-api/docs/models/gemini-4-hydrogen) `gemini-4-hydrogen` | 1,048,576 / 65,536 synchronous default | 1.50 / 7.50 | Compare for reasoning and multimodal developer tasks when funding permits. |
| [Gemini](https://ai.google.dev/gemini-api/docs/models/gemini-4-carbon) `gemini-4-carbon` | 1,048,576 / 65,536 synchronous default | 4 / 20 | Complex software and multistep reasoning. Paid only. |
| [OpenAI](https://developers.openai.com/api/docs/models) `gpt-6-luna` | 1.05M / 128K | 0.10 / 0.50 | Lightweight, high-volume classification and formatting. |
| [OpenAI](https://developers.openai.com/api/docs/models) `gpt-6.2-sol` | 1.05M / 128K | 2 / 10 | General coding and agent tasks. Candidate for a future paid comparison. |
| [OpenAI](https://developers.openai.com/api/docs/models) `gpt-6.3-astra` | 1.05M / 128K | 8 / 40 | Difficult reasoning, debugging and architecture reviews. |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) `claude-haiku-5-5` | 1M / 128K | From 0.10 / 0.50 | Fastest rating within the listed Claude family, extraction and routing. |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) `claude-sonnet-5-5` | 1M / 128K | 2 / 10 | Fast coding and review candidate with adaptive thinking. |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) `claude-opus-5-5` | 1M / 128K | 4 / 20 | Longer coding sessions and difficult refactors. Moderate vendor latency rating. |
| [Anthropic](https://platform.claude.com/docs/en/about-claude/models/overview) `claude-fable-5-2` | 1M / 128K | 8 / 40 | Demanding, long-horizon reasoning. Check access before choosing. |

Gemini 4 model pages separately document optional long decode. A maximum output size is a ceiling, not a target. The free configuration uses only the first two rows. Coding assistant subscriptions and API billing are separate. No purchase is required for the proposed runtime. The [OpenAI pricing table](https://developers.openai.com/api/docs/pricing) uses short-context rates through 272,000 input tokens. Check long-context pricing above that threshold.

## Which model to call

1. Use the primary only after a server-side smoke test of a small structured response and a chat message. Check [AI Studio limits](https://ai.google.dev/gemini-api/docs/rate-limits) and regional availability.
2. Enable the secondary only after the same tests succeed on the same unpaid project. Use it once for a model-specific outage or unsupported model. Disable the missing model until rechecked. Shared quota exhaustion skips both models.
3. On unavailable quota or invalid AI output, render a server-generated list of verified links and timestamps marked `partial`. If GitHub itself fails completely, fail the run. For chat show an unavailable message and preserve the user’s draft.
4. Keep OpenAI and Anthropic disabled. If a later budget permits, evaluate a provider-independent adapter with separate consent and data handling review.

The primary Gemini candidates advertise structured output and function calling. Use [LangChain’s Google integration](https://docs.langchain.com/oss/javascript/integrations/chat/google) to normalize chat and structured responses. A future OpenAI adapter can use the Responses API and an Anthropic adapter can use Messages. Confirm each model’s supported schema subset and tool behavior with a contract test before enabling it.

## Cost example

Assume 3,000 input and 600 billed output tokens per digest, including any billed thinking. Multiply the input and output counts by their respective rates and divide by 1,000,000.

| Example | One digest | 30 digests | 300 digests |
|---|---:|---:|---:|
| Gemini 3.5 Flash-Lite paid equivalent | $0.00240 | $0.072 | $0.72 |
| Gemini 3.1 Flash-Lite paid equivalent | $0.00165 | $0.0495 | $0.495 |
| GPT-6.2 Sol or Claude Sonnet 5.5 | $0.012 | $0.36 | $3.60 |

These estimates omit chat, retries and failures. An unpaid project may serve the workload at $0 within quota or refuse requests. Never implement silent paid overage. Log actual token counts when supplied and use `unknown` otherwise.

## How to evaluate quality

Provider descriptions support task-fit suggestions, not a universal winner. No cross-provider performance or uptime benchmark was run for this guide. Compare using the same frozen GitHub input, prompt, output schema and budget. Run five examples three times each per eligible model, spread across available quota. Include an empty day, many updates, a malformed item, an instruction-like title and near-duplicate releases.

Measure valid JSON rate, unsupported facts, source ID accuracy, p50/p95 elapsed time, 429s, timeouts and token usage. Record sample size and cold starts. For coding assistants use a separate exercise implementing the same timezone helper and tests in a clean branch. Compare test passes, edits needed and elapsed time. Never transmit private code without permission.

**Free-tier privacy.** Review the [Gemini terms](https://ai.google.dev/gemini-api/terms) and [eligible regions](https://ai.google.dev/gemini-api/docs/available-regions). India is listed. Unpaid input and output may be used for product improvement and human review. Do not submit sensitive, confidential or personal information. See [access restrictions](14-security.md).

---

[Guide index](../README.md) · [Previous](03-technology-stack.md) · [Next](05-system-architecture.md)
