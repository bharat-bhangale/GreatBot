import { runPageSchema } from "@greatbot/shared";
import { usePagedList } from "../../services/usePagedList.ts";

export function RecentRuns({ recheck }: { recheck: () => void }) {
  const { page, loadState, loadNext } = usePagedList("/api/runs", runPageSchema, recheck);
  return <section className="workspace-panel" aria-labelledby="runs">
    <h2 id="runs">Recent runs</h2>
    {loadState === "loading" && <p role="status">Loading run history…</p>}
    {loadState === "error" && <p role="alert">Couldn’t load history. <button onClick={() => void loadNext()}>Retry history</button></p>}
    {loadState === "ready" && !page.items.length && <p>Start with an agent, assign a repository task and select Run Now. Your first run will appear here.</p>}
    {page.items.map(run => <a className="run-link" key={run.id} href={"#/runs/" + run.id}>
      <strong>{run.trigger === "manual" ? "Manual" : "Daily"} · {run.id.slice(-6)}</strong>
      <time dateTime={run.scheduledFor}>{new Date(run.scheduledFor).toLocaleString()}</time>
      <span>{run.status.replace("_", " ")} →</span>
    </a>)}
    {page.nextCursor && loadState === "ready" && <button onClick={() => void loadNext()}>Load more runs</button>}
  </section>;
}
