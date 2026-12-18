import { expect, it } from "vitest";
import { schedulerMessage } from "./SchedulerStatus.tsx";

it("distinguishes disabled, unsynced, stale and unavailable from a fresh scan", () => {
  const start = Date.now();
  const enabled = { schedulesEnabled: true, lastDispatchAt: null };
  const synced = { ...enabled, lastDispatchAt: new Date(start).toISOString() };
  expect(schedulerMessage({ ...enabled, schedulesEnabled: false }, start, false)).toContain("disabled");
  expect(schedulerMessage(enabled, start, false)).toContain("never synced");
  expect(schedulerMessage(synced, start + 900_000, false)).toContain("checked");
  expect(schedulerMessage(synced, start + 900_001, true)).toContain("API unavailable · Scheduler delayed");
  expect(schedulerMessage(synced, start + 900_001, false)).toContain("delayed");
  expect(schedulerMessage({ ...synced, lastDispatchAt: new Date(start + 900_001).toISOString() },
    start + 900_001, false)).toContain("checked");
});
