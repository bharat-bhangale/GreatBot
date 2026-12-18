import { DateTime } from "luxon";

// Resolve a wall-clock minute once per local date, including folds and gaps.
export function nextDaily(after: Date, time: string, zone: string): Date {
  const from = DateTime.fromJSDate(after, { zone });
  const start = Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  for (let offset = 0; offset < 3; offset++) {
    const { year, month, day } = from.plus({ days: offset });
    for (let target = start; target < 1440; target++) {
      const hour = Math.floor(target / 60);
      const minute = target % 60;
      const local = DateTime.fromObject({ year, month, day, hour, minute }, { zone });
      if (!local.isValid || local.day !== day || local.hour !== hour || local.minute !== minute) continue;
      const first = Math.min(...local.getPossibleOffsets().map(value => value.toMillis()));
      if (first > after.getTime()) return new Date(first);
      break;
    }
  }
  throw new RangeError("Unable to resolve daily time");
}
