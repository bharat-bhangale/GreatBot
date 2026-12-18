import { runPageSchema } from "@greatbot/shared";
import { usePagedList } from "../../services/usePagedList.ts";
import { useContext, useEffect, useState } from "react";
import { apiRequest, WorkspaceSession } from "../../services/api.ts";
import { Notifications } from "./Notifications.tsx";

export function RecentRuns({ owner, recheck }: { owner: string; recheck: () => void }) {
  const { page, setPage, loadState, loadNext } = usePagedList("/api/runs", runPageSchema, recheck);
  const session = useContext(WorkspaceSession);
  const [stale, setStale] = useState(false);
  useEffect(() => {
    if (loadState !== "ready") return;
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (document.hidden || pending) return;
      pending = true;
      try {
        const response = await apiRequest("/api/runs", {
          session, signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
        });
        if (controller.signal.aborted) return;
        if ([401, 403].includes(response.status)) return recheck();
        if (!response.ok) throw new Error();
        const latest = runPageSchema.parse(await response.json());
        if (controller.signal.aborted) return;
        setPage(previous => {
          const ids = new Set(latest.items.map(item => item.id));
          const older = previous.items.filter(item => !ids.has(item.id));
          if (!older.length || !previous.items.some(item => ids.has(item.id))) return latest;
          return { ...previous, items: [...latest.items, ...older] };
        });
        setStale(false);
      } catch {
        if (!controller.signal.aborted) setStale(true);
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(refresh, 30_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [loadState, recheck, setPage, session]);
  return <section className="workspace-panel" aria-labelledby="runs">
    <h2 id="runs" tabIndex={-1}>Recent runs</h2>
    {loadState === "ready" && <Notifications key={owner} owner={owner} runs={page.items} />}
    {stale && <p role="alert">Updates interrupted. Retrying automatically.</p>}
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
