import { runDetailSchema, type RunDetail } from "@greatbot/shared";
import { useEffect, useState } from "react";
import { apiRequest } from "../../services/api.ts";

export function RunView({ id, recheck }: { id: string; recheck: () => void }) {
  const [run, setRun] = useState<RunDetail>();
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await apiRequest("/api/runs/" + id, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
        });
        if (controller.signal.aborted) return;
        if (response.status === 401 || response.status === 403) return recheck();
        if (response.status === 404) return setError("Run unavailable or expired.");
        if (!response.ok) throw new Error();
        const detail = runDetailSchema.parse(await response.json());
        if (detail.id !== id) throw new Error();
        if (!controller.signal.aborted) setRun(detail);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load this run.");
      }
    }
    void load();
    return () => controller.abort();
  }, [id, recheck, refresh]);

  return <section className="workspace-panel" aria-label="Selected run">
    <a href="#/dashboard">Back to dashboard</a>
    <h2>Run {id}</h2>
    {error && <p role="alert">{error}</p>}
    {!error && !run && <p role="status">Loading run…</p>}
    {run && <p role="status">{run.trigger} · {run.status.replace("_", " ")} · Attempt {run.attempt}</p>}
    {(error || run) && <button onClick={() => { setError(""); setRun(undefined); setRefresh(value => value + 1); }}>Refresh run</button>}
  </section>;
}
