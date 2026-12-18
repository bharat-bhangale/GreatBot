import { useRun } from "./useRun.ts";

const local = (date: string | null) => date ? new Date(date).toLocaleString() : "—";

export function RunView({ id, recheck }: { id: string; recheck: () => void }) {
  const { run, events, error, busy, refresh } = useRun(id, recheck);
  const duration = run?.startedAt ? Math.max(0,
    (run.finishedAt ? Date.parse(run.finishedAt) : Date.now()) - Date.parse(run.startedAt)) : null;
  return <section className="workspace-panel" aria-label="Selected run">
    <a href="#/dashboard">Back to dashboard</a>
    <h2>Run {id}</h2>
    {error && <p role="alert">{error}</p>}
    {!error && !run && <p role="status">Loading run…</p>}
    {run && <>
      <p role="status">{run.trigger} · {run.status.replace("_", " ")} · Attempt {run.attempt}</p>
      <p>Scheduled {local(run.scheduledFor)} · Started {local(run.startedAt)}</p>
      <p>Duration {duration === null ? "—" : Math.floor(duration / 1000) + " s"}
        {run.retryAt && " · Retry " + local(run.retryAt)} {run.errorCode}</p>
      <h3>Activity</h3>
      {!events.length && <p>No activity recorded yet.</p>}
      <ol>{events.map(item => <li key={item.seq}>
        <time dateTime={item.createdAt}>{local(item.createdAt)}</time> · {item.message}
      </li>)}</ol>
    </>}
    <button disabled={busy} onClick={refresh}>Refresh run</button>
  </section>;
}
