import type { RunStage } from "@greatbot/shared";
import type { Database } from "../../lib/database.ts";

const messages: Record<RunStage, string> = {
  queued: "Run accepted", claimed: "Worker claimed run", fetching: "Reading public activity",
  summarizing: "Preparing a summary", completed: "Report saved", failed: "Run failed",
  partial: "Partial report saved", retry_wait: "Waiting to retry", cancelled: "Run cancelled",
};

// The run is authoritative. Missing activity or sequence gaps must not cause re-execution.
export async function appendStage(
  db: Database, id: string, attempt: number, stage: RunStage, claimId?: string, ordinal = 0,
) {
  const active = stage === "claimed" || stage === "fetching" || stage === "summarizing";
  if (active && !claimId) throw new Error("Active stage requires a claim");
  const guard = active ? { status: "running", claimId, leaseUntil: { $gt: new Date() } } as const :
    { status: stage === "completed" ? "succeeded" : stage } as const;
  const identity = { runId: id, attempt, stage, ordinal };
  if (await db.Event.exists(identity)) return;
  const run = await db.Run.findOneAndUpdate(
    { _id: id, attempt, ...guard, expiresAt: { $gt: new Date() } },
    { $inc: { eventSeq: 1 }, $set: { stage } }, { returnDocument: "after" },
  );
  if (!run) return;
  await db.Event.updateOne(identity, { $setOnInsert: {
    ownerId: run.ownerId, seq: run.eventSeq, message: messages[stage], expiresAt: run.expiresAt,
    level: stage === "failed" ? "error" : ["retry_wait", "partial"].includes(stage) ? "warn" : "info",
  } }, { upsert: true });
}

export async function recordStage(...args: Parameters<typeof appendStage>) {
  try {
    await appendStage(...args);
  } catch {
    // Never log user input or database diagnostics.
    console.warn("RUN_ACTIVITY_UNAVAILABLE");
  }
}
