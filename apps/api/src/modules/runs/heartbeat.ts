import type { Database } from "../../lib/database.ts";

export type Heartbeat = {
  _id: "dispatcher";
  lastDispatchAt?: Date;
  lastScanCount?: number;
  errorCode?: "SCAN_FAILED";
};

export async function trackScan(db: Database, scan: () => Promise<number>, clock = () => new Date()) {
  const filter = { _id: "dispatcher" as const };
  try {
    const count = await scan();
    await db.operations.updateOne(filter, {
      $max: { lastDispatchAt: clock() }, $set: { lastScanCount: count }, $unset: { errorCode: 1 },
    }, { upsert: true });
    return count;
  } catch {
    await db.operations.updateOne(filter, { $set: { errorCode: "SCAN_FAILED" } }, { upsert: true });
    throw new Error("Dispatch scan failed");
  }
}
