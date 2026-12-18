# 10 · Frontend implementation

Use a small React dashboard with hash navigation and same-origin API requests. Start with a functional run detail page. Add visual polish after a persisted successful run.

## Screens and navigation

| Location | Primary action | Required states |
|---|---|---|
| `/#/` | Read the static example, sign in | Sample label, invite and data-use notice |
| `/#/dashboard` | Run a selected task | No agents, no tasks, recent runs, stale dispatcher warning |
| `/#/agents` | Create or edit agent, disable, open chat | Owner-scoped cards, disabled badge, confirmation |
| `/#/tasks` | Create a task, run now, set daily time | Approved repo dropdown, next run, paused, saving, version conflict |
| `/#/runs/:id` | Follow progress and read report | Queued, retry time, running, partial, successful, cancelled, failed |
| `/#/agents/:id/chat` | Ask about current report and manage preferences | Empty conversation, sending, error with draft, delete preference |

## First-run flow

1. Show a synthetic report and static activity on the public route. Include a visible **Sample data** marker. Do not load private queries.
2. After login fetch `/api/auth/me` and show the invitation state. Offer a “Create Release Scout” form with editable instructions.
3. After saving the agent open task creation. Use allowedRepos from the server. Show the selected time and timezone together, for example **09:00 Asia/Kolkata · daily**.
4. Run immediately. Disable duplicate submission and keep the UUID until a definitive response. On 202 open the run page even when dispatch is still pending.
5. Display a concise sequence of safe actions, then the report and source links. Give partial results a visible reason and link to Run again.

## Query behavior

Use TanStack Query for server data. Prefix private query keys with the authenticated user ID. Clear private cache and abort pending requests on logout. This example assumes the API helper checks response status.

```tsx
const terminal = new Set(["succeeded", "partial", "failed", "cancelled"])
const runQuery = useQuery({
  queryKey: [userId, "run", runId],
  queryFn: ({ signal }) => api.getRun(runId, signal),
  enabled: Boolean(userId && runId),
  refetchInterval: query =>
    terminal.has(query.state.data?.status ?? "") ? false : 3000,
  refetchIntervalInBackground: false,
  retry: 1
})
```

Read new events with `after=<lastSeq>` while visible. Merge by sequence number, refresh on focus and perform a final full timeline read after a terminal transition. Slow to 15 seconds while waiting on retries. Stop on 401/403/404 and honor rate-limit responses. Show a disconnected indicator after repeated failures. Polling yields near-live status and survives reloads.

## Layout and accessibility

- Use a slim navigation rail on desktop and a compact menu on mobile. Keep Run Now and schedule state near the task title. Stack the timeline below the report on small screens.
- Show status text and an icon alongside color. Use a polite live region for state changes, not every poll. Keep keyboard focus visible and restore it after dialogs.
- Format dates using `Intl.DateTimeFormat` and label the schedule timezone. Show scheduled, actual start, duration and attempt number separately.
- Render model text as escaped text with application-built headings, bullets and safe GitHub links. Avoid raw HTML and untrusted images. Provide an ordinary copy button for Markdown.
- The visible dashboard checks recent runs every 30 seconds and on return. Notifications cover terminal results among the newest 20 runs. Keep up to 100 acknowledged run IDs per user in local storage so late completions remain visible. If storage is blocked, acknowledgments are temporary. Marking a result seen leaves history intact.
- Test at 360 px and 1280 px widths, keyboard-only navigation and a slow connection. Keep a working manual refresh button.

See [TanStack Query options](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery) and [Tailwind with Vite](https://tailwindcss.com/docs/installation/using-vite).

---

[Guide index](../README.md) · [Previous](09-background-jobs.md) · [Next](11-ai-development-environment.md)
