import { useCallback, useContext, useEffect, useState } from "react";
import { apiRequest, WorkspaceSession } from "./api.ts";

type Page<T> = { items: T[]; nextCursor: string | null };

export function usePagedList<T>(
  path: string, schema: { parse(value: unknown): Page<T> }, recheck: () => void, refreshKey = "",
) {
  const session = useContext(WorkspaceSession);
  const [page, setPage] = useState<Page<T>>({ items: [], nextCursor: null });
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");

  const load = useCallback(async (cursor: string | null, signal?: AbortSignal) => {
    setLoadState("loading");
    try {
      const response = await apiRequest(cursor ? path + "?cursor=" + encodeURIComponent(cursor) : path, {
        session, signal: signal && AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      });
      if (signal?.aborted) return;
      if (response.status === 401 || response.status === 403) return recheck();
      if (!response.ok) throw new Error();
      const next = schema.parse(await response.json());
      if (signal?.aborted) return;
      setPage(previous => cursor ? { ...next, items: [...previous.items, ...next.items] } : next);
      setLoadState("ready");
    } catch {
      if (!signal?.aborted) setLoadState("error");
    }
  }, [path, schema, recheck, session]);

  useEffect(() => {
    const controller = new AbortController();
    void load(null, controller.signal);
    return () => controller.abort();
  }, [load, refreshKey]);

  return { page, setPage, loadState, loadNext: () => load(page.nextCursor) };
}
