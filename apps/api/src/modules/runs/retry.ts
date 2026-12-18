import type { Database } from "../../lib/database.ts";
import { recordStage } from "./activity.ts";
import { publishRun, type RunPublisher } from "./publisher.ts";

export const retryWindow = 30 * 60_000;

export async function dispatchRetries(db: Database, publish: RunPublisher, now = new Date()) {
  const cutoff = new Date(now.getTime() - retryWindow);
  const stale = new Date(now.getTime() - 600_000);
  const released = new Date(now.getTime() - 120_000);
  const rows = await db.Run.find({
    expiresAt: { $gt: now },
    $or: [
      { status: "running", leaseUntil: { $lte: now } },
      { status: "retry_wait", retryAt: { $lte: now } },
      { status: { $in: ["queued", "retry_wait"] },
        $or: [{ startedAt: { $lte: cutoff } }, { attempt: { $gte: 3 } }] },
      { status: "queued", $and: [
        { $or: [{ dispatchAt: null }, { dispatchAt: { $lt: stale } }] },
        { $or: [{ dispatchReservedAt: null }, { dispatchReservedAt: { $lte: released } }] },
      ] },
    ],
  }).sort({ updatedAt: 1 }).limit(20);
  for (const row of rows) {
    const exhausted = row.attempt >= 3 || (row.startedAt ? row.startedAt <= cutoff : row.attempt > 0);
    const release = { retryAt: 1, claimId: 1, leaseUntil: 1 };
    const next = await db.Run.findOneAndUpdate({
      _id: row._id, status: row.status, attempt: row.attempt, dispatchGeneration: row.dispatchGeneration,
      dispatchAt: row.dispatchAt ?? null, claimId: row.claimId ?? null, leaseUntil: row.leaseUntil ?? null,
    }, exhausted ? {
      $set: { status: "failed", finishedAt: now, errorCode: row.attempt >= 3 ? "ATTEMPTS_EXHAUSTED" : "DEADLINE" },
      $unset: release,
    } : {
      $set: { status: "queued", dispatchReservedAt: now }, $inc: { dispatchGeneration: 1 },
      $unset: { ...release, dispatchAt: 1 },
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
      { $set: { dispatchAt: new Date() }, $unset: { dispatchReservedAt: 1 } });
  }
}
