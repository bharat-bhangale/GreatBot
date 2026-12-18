import { activityPageSchema, runDetailSchema, type RunActivity, type RunDetail } from "@greatbot/shared";
import { useContext, useEffect, useRef, useState } from "react";
import { apiRequest, WorkspaceSession } from "../../services/api.ts";

export function useRun(id: string, recheck: () => void) {
  const [run, setRun] = useState<RunDetail>();
  const session = useContext(WorkspaceSession);
  const [events, setEvents] = useState<RunActivity[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const refresh = useRef(() => {});
  useEffect(() => {
    const path = "/api/runs/" + id;
    const controller = new AbortController();
    const { signal } = controller;
    const timeline = new Map<number, RunActivity>();
    let cursor = 0;
    let terminal = false;
    let stopped = false;
    let loading = false;
    let resumeAt = 0;
    let delay = 3000;
    let timer: ReturnType<typeof setTimeout>;

    async function read(url: string) {
      const response = await apiRequest(url, { session, signal: AbortSignal.any([signal, AbortSignal.timeout(10_000)]) });
      signal.throwIfAborted();
      if ([401, 403, 404].includes(response.status)) {
        stopped = true;
        setRun(undefined);
        setEvents([]);
        setError("Run unavailable or expired.");
        if (response.status !== 404) recheck();
        return;
      }
      if (response.status === 429) {
        const header = response.headers.get("Retry-After") ?? "";
        resumeAt = Math.max(Date.now() + 1000, /^\d+$/.test(header) ?
          Date.now() + Number(header) * 1000 : Date.parse(header) || Date.now() + 60_000);
        setError("Rate limited. Waiting before refreshing.");
        return;
      }
      if (!response.ok) throw new Error();
      return response.json();
    }

    async function poll(manual = false) {
      if (signal.aborted || stopped || loading || document.hidden || (terminal && !manual)) return;
      clearTimeout(timer);
      if (resumeAt > Date.now()) {
        timer = setTimeout(wake, Math.min(2_147_483_647, resumeAt - Date.now()));
        return;
      }
      loading = true;
      setBusy(true);
      try {
        const body = await read(path);
        if (!body || signal.aborted) return;
        const detail = runDetailSchema.parse(body);
        if (detail.id !== id) throw new Error();
        setRun(detail);
        const final = !["running", "queued", "retry_wait"].includes(detail.status);
        delay = detail.status === "retry_wait" ? 15_000 : 3000;
        if (document.hidden) return;
        const page = await read(path + "/events?after=" + (final ? 0 : cursor));
        if (!page || signal.aborted) return;
        const { items } = activityPageSchema.parse(page);
        terminal = final;
        for (const event of items) {
          timeline.set(event.seq, event);
          cursor = Math.max(cursor, event.seq);
        }
        setEvents([...timeline.values()].sort((a, b) => a.seq - b.seq));
        setError("");
      } catch {
        if (!signal.aborted) setError("Connection interrupted. The worker may still be running.");
      } finally {
        loading = false;
        if (!signal.aborted) {
          setBusy(false);
          if (!stopped && !terminal && !document.hidden) timer = setTimeout(wake, delay);
        }
      }
    }

    function wake() {
      clearTimeout(timer);
      void poll();
    }
    refresh.current = () => void poll(true);
    window.addEventListener("focus", wake);
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("focus", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [id, recheck, session]);
  return { run, events, error, busy, refresh: () => refresh.current() };
}
