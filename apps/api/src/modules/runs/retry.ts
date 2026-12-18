import type { Database } from "../../lib/database.ts";
import { recordStage } from "./activity.ts";
import { publishRun, type RunPublisher } from "./publisher.ts";

export const retryWindow = 30 * 60_000;

export async function dispatchRetries(db: Database, publish: RunPublisher, now = new Date()) {
  const cutoff = new Date(now.getTime() - retryWindow);
  const rows = await db.Run.find({
    status: { $in: ["retry_wait", "queued"] }, expiresAt: { $gt: now },
    $or: [{ startedAt: { $lte: cutoff } }, { attempt: { $gte: 3 } },
      { status: "retry_wait", retryAt: { $lte: now } }],
  }).sort({ retryAt: 1 }).limit(20);
  for (const row of rows) {
    const exhausted = row.attempt >= 3 || !row.startedAt || row.startedAt <= cutoff;
    const next = await db.Run.findOneAndUpdate({
      _id: row._id, status: row.status, attempt: row.attempt, dispatchGeneration: row.dispatchGeneration,
    }, exhausted ? {
      $set: { status: "failed", finishedAt: now, errorCode: row.attempt >= 3 ? "ATTEMPTS_EXHAUSTED" : "DEADLINE" },
      $unset: { retryAt: 1 },
    } : {
      $set: { status: "queued" }, $inc: { dispatchGeneration: 1 }, $unset: { retryAt: 1, dispatchAt: 1 },
    }, { returnDocument: "after" });
    if (!next) continue;
    const id = next._id.toHexString();
    await recordStage(db, id, next.attempt, exhausted ? "failed" : "queued");
    if (exhausted) continue;
    try {
      await publishRun(publish, id, next.dispatchGeneration);
    } catch {
      continue;
    }
    await db.Run.updateOne({ _id: next._id, dispatchGeneration: next.dispatchGeneration },
      { $set: { dispatchAt: new Date() } });
  }
}
