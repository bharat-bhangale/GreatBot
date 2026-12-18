import { expect, it } from "vitest";
import { nextDaily } from "../src/modules/tasks/schedule.ts";

it.each([
  ["Asia/Kolkata", "09:00", "2026-12-20T03:29", "2026-12-20T03:30"],
  ["Asia/Kolkata", "09:00", "2026-12-20T03:30", "2026-12-21T03:30"],
  ["America/New_York", "02:30", "2026-03-08T05:00", "2026-03-08T07:00"],
  ["America/New_York", "01:30", "2026-11-01T04:00", "2026-11-01T05:30"],
  ["America/New_York", "01:30", "2026-11-01T05:30", "2026-11-02T06:30"],
  // Lord Howe advances only half an hour. The first valid minute is 02:30.
  ["Australia/Lord_Howe", "02:10", "2026-10-03T14:00", "2026-10-03T15:30"],
  ["Asia/Kolkata", "00:00", "2026-12-31T18:30", "2027-01-01T18:30"],
])("resolves %s at %s strictly after %s", (zone, time, after, expected) => {
  expect(nextDaily(new Date(after + ":00Z"), time, zone)).toEqual(new Date(expected + ":00Z"));
});
