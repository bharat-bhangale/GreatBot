import type { RunReceipt } from "@greatbot/shared";
import { mongo, type InferSchemaType } from "mongoose";
import type { Database } from "../../lib/database.ts";
import { ownedScope } from "../../lib/ownership.ts";
import type { WorkspaceContext } from "../../middleware/workspace.ts";
import type { runSchema } from "./model.ts";
import { publishRun, type RunPublisher } from "./publisher.ts";
import { reserveDaily } from "../usage/allowance.ts";
import { recordStage } from "./activity.ts";

type ManualRun = {
  taskId: string;
  agentId: string;
  uuid: string;
  snapshot: NonNullable<InferSchemaType<typeof runSchema>["snapshot"]>;
};

export async function enqueueManualRun(
  db: Database, context: WorkspaceContext, input: ManualRun, publish?: RunPublisher,
): Promise<RunReceipt> {
  const { taskId, agentId, uuid, snapshot } = input;
  const filter = { ...ownedScope(context, { taskId, agentId }), key: `manual:${taskId}:${uuid}` };
  const now = new Date();
  // Replays from earlier UTC days should still return their original receipt.
  const prior = await db.Run.findOne(filter).select("status");
  if (prior) return { runId: prior._id.toHexString(), status: prior.status };
  await reserveDaily(db, "manual:" + context.ownerId, 5, filter.key, now.getTime());
  const result = await db.Run.findOneAndUpdate(filter, {
    $setOnInsert: {
      trigger: "manual", scheduledFor: now, status: "queued", snapshot,
      createdAt: now, updatedAt: now,
    },
  }, {
    upsert: true, returnDocument: "after", includeResultMetadata: true, writeConcern: { w: "majority" },
    runValidators: true, timestamps: false, // A replay must not change even updatedAt.
  }).catch(async (error: unknown) => {
    if (!(error instanceof mongo.MongoServerError && error.code === 11000)) throw error;
    const existing = await db.Run.findOne(filter);
    if (!existing) throw error;
    return { value: existing, lastErrorObject: undefined };
  });
  const run = result.value;
  if (!run) throw new Error("Missing run after upsert");
  const runId = run._id.toHexString();
  if (result.lastErrorObject?.upserted) await recordStage(db, runId, 0, "queued");
  if (result.lastErrorObject?.upserted && publish) {
    try {
      await publishRun(publish, runId, run.dispatchGeneration);
      await db.Run.updateOne(
        { ...filter, _id: run._id, dispatchGeneration: run.dispatchGeneration },
        { $set: { dispatchAt: new Date() } },
      );
    } catch {
      // The insert already succeeded. A missing acknowledgement leaves the run eligible for recovery.
    }
  }
  return { runId, status: run.status };
}
