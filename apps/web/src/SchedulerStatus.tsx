import { currentUserSchema, type CurrentUser } from "@greatbot/shared";
import { useEffect, useState } from "react";
import { apiRequest } from "./services/api.ts";

type Health = Pick<CurrentUser, "lastDispatchAt" | "schedulesEnabled">;

export function schedulerMessage(state: Health, now: number, offline: boolean) {
  const last = state.lastDispatchAt;
  if (!offline && !state.schedulesEnabled) return "Daily scheduling disabled";
  const status = !last ? "Scheduler never synced" :
    now - Date.parse(last) > 900_000 ? "Scheduler delayed" : "Scheduler checked";
  return [offline && "API unavailable", status, last && new Date(last).toLocaleString()].filter(Boolean).join(" · ");
}

export function SchedulerStatus({ initial, recheck }: { initial: CurrentUser; recheck: () => void }) {
  const [health, setHealth] = useState<Health>(initial);
  const [offline, setOffline] = useState(false);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const controller = new AbortController();
    async function refresh() {
      if (document.hidden) return;
      setNow(Date.now());
      try {
        const result = await apiRequest("/api/auth/me", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
        });
        if (controller.signal.aborted) return;
        if ([401, 403].includes(result.status)) return recheck();
        if (!result.ok) throw new Error();
        const next = currentUserSchema.parse(await result.json());
        if (controller.signal.aborted) return;
        if (next.id !== initial.id || next.csrfToken !== initial.csrfToken) return recheck();
        setHealth(next);
        setOffline(false);
      } catch {
        if (!controller.signal.aborted) setOffline(true);
      }
    }
    const timer = setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [initial, recheck]);
  return <p role="status">{schedulerMessage(health, now, offline)}</p>;
}
