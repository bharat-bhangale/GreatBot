import type { Database } from "../../lib/database.ts";
import { ownedScope } from "../../lib/ownership.ts";
import type { WorkspaceContext } from "../../middleware/workspace.ts";

export async function pauseAgentSchedules(db: Database, context: WorkspaceContext, agentId: string) {
  await db.Task.updateMany(
    { ...ownedScope(context, { agentId }), "schedule.enabled": true },
    { $set: { "schedule.enabled": false, "schedule.nextRunAt": null }, $unset: { "schedule.slot": 1 }, $inc: { version: 1 } },
    { runValidators: true },
  );
}
