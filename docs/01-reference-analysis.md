# 01 · What the reference demonstrates

[GreatStack’s tutorial](https://youtu.be/D7b7hVvOBeI) is titled *Build Multi Agent OpenAI Dots Clone Using MERN Stack | Full Stack AI Agent Development*. YouTube metadata gives 10 December 2026 and 5h 49m 48s. The [creator’s project page](https://greatstack.dev/p/greatbot) links to the [hosted preview](https://greatbot-gs.vercel.app).

## Evidence and limits

The accessible material was the creator’s YouTube description, metadata, and sampled storyboard frames at ten-second intervals. The captions endpoint returned no text. I could not review continuous playback, narration, private screens of the deployed app or the complete source. Times below point to short windows around sampled frames. Text visible during editing may change later in the tutorial.

| Video window | Direct observation | What it supports |
|---|---|---|
| [00:00–01:20](https://youtu.be/D7b7hVvOBeI?t=0) | Dashboard counters, Quick Task, bot list, login view | User-facing task entry and authentication UI |
| [01:30–02:10](https://youtu.be/D7b7hVvOBeI?t=90) | Multiple bot cards, creation form, avatar choices | Configurable agents |
| [02:20–03:10](https://youtu.be/D7b7hVvOBeI?t=140) | Task dialog, task list, completed result, activity timeline and files | Assignment, results and execution history |
| [03:20–04:20](https://youtu.be/D7b7hVvOBeI?t=200) | OpenRouter, Browserbase and CodeRabbit pages | Products presented, with roles described below |
| [01:07:30](https://youtu.be/D7b7hVvOBeI?t=4050) | Mongoose file-record schema with task and user references | MongoDB metadata for generated files |
| [02:22:30](https://youtu.be/D7b7hVvOBeI?t=8550) | Browserbase search helper and Stagehand import | Browser integration code |
| [03:37:30–03:46:30](https://youtu.be/D7b7hVvOBeI?t=13050) | Completion handler, background runner, task lookup, running state, agent loop, activity callbacks and failure path | A task progresses through application-level execution states |
| [04:45:00](https://youtu.be/D7b7hVvOBeI?t=17100) | Express setup, cookies, routes and database initialization | API boundary |
| [05:43:30–05:45:00](https://youtu.be/D7b7hVvOBeI?t=20610) | Chat page code and rendered conversation | Per-bot chat UI |
| [05:48:00](https://youtu.be/D7b7hVvOBeI?t=20880) | Output with an image and files view | Media presentation |

**Creator-stated features.** The description names MongoDB, Express, React and Node, OpenRouter for text and images, Browserbase for search and browser sessions, Stagehand for browser interaction, and CodeRabbit for development review. It advertises background work, live logs, reports, files and chat. CodeRabbit belongs to the development workflow.

## How autonomy appears to work

The [runner samples](https://youtu.be/D7b7hVvOBeI?t=13230) show a task and user identifier entering a background runner, loading the associated bot and user, setting a running state, constructing instructions, invoking a bounded agent loop, appending activity, then completing or failing the task. Browser cleanup and final result persistence appear in adjacent samples. This supports an execution loop that can progress without a person approving each read.

**Inference.** The dashboard likely reads stored task state while execution proceeds. The samples do not establish how the client gets updates, what process launches the runner, whether work survives a restart, or whether different agents collaborate.

**Open questions.** No verified evidence establishes recurring cron schedules, distributed queues, exact retry behavior, durable cross-session memory, LangChain usage, production isolation or uptime. Multiple configurable bots alone do not establish autonomous delegation.

## What to borrow

Preserve the short path from selecting a bot to reading its output and timeline. Replace open-ended browsing in the first build with one bounded public GitHub integration. Add durable dispatch, recurrence, per-owner access checks and visible partial results. These are GreatBot design choices. Use original UI, code and sample content, and credit the tutorial in the repository.

---

[Guide index](../README.md) · [Next](02-product-requirements.md)
