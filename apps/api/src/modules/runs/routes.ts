import {
  activityPageSchema, objectIdSchema, reportSchema, runDetailSchema, runPageSchema, runStatusSchema,
} from "@greatbot/shared";
import { Router } from "express";
import { z } from "zod";
import type { Database } from "../../lib/database.ts";
import { ownedResource, ownedScope, requireOwned } from "../../lib/ownership.ts";
import { beforeCursor, listQuery, pageOf } from "../../lib/pagination.ts";
import { reportNotReady } from "../../middleware/errors.ts";
import { workspaceContext, type WorkspaceContext } from "../../middleware/workspace.ts";

const filters = listQuery.extend({
  taskId: objectIdSchema.optional(), agentId: objectIdSchema.optional(), status: runStatusSchema.optional(),
});
const activityQuery = z.strictObject({
  after: z.string().regex(/^(0|[1-9]\d{0,15})$/).transform(Number).pipe(z.int()).default(0),
});
type Run = ReturnType<Database["Run"]["hydrate"]>;

function summary(run: Run) {
  return {
    id: run._id.toHexString(), taskId: run.taskId.toHexString(), agentId: run.agentId.toHexString(),
    trigger: run.trigger, status: run.status, scheduledFor: run.scheduledFor.toISOString(),
  };
}

export function runRoutes(db: Database) {
  const router = Router();
  async function lookup(context: WorkspaceContext, id: string) {
    return requireOwned(await db.Run.findOne({
      ...ownedResource(context, id), expiresAt: { $gt: new Date() },
    }).select("-snapshot -key -claimId"));
  }

  router.get("/", async (req, res) => {
    const { limit, cursor, taskId, agentId, status } = filters.parse(req.query);
    const scope = ownedScope(workspaceContext(res));
    if (taskId) requireOwned(await db.Task.exists({ ...scope, _id: taskId, ...(agentId && { agentId }) }));
    if (agentId) requireOwned(await db.Agent.exists({ ...scope, _id: agentId }));
    const rows = await db.Run.find({
      ...scope, ...beforeCursor(cursor), expiresAt: { $gt: new Date() },
      ...(status && { status }), ...(taskId && { taskId }), ...(agentId && { agentId }),
    }).select("agentId taskId status scheduledFor trigger createdAt").sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    res.json(runPageSchema.parse(pageOf(rows, limit, summary)));
  });

  router.get("/:id", async (req, res) => {
    const run = await lookup(workspaceContext(res), req.params.id);
    const stage = run.status === "running" ? run.stage ?? "claimed" :
      run.status === "succeeded" ? "completed" : run.status;
    res.json(runDetailSchema.parse({
      ...summary(run), stage, attempt: run.attempt, startedAt: run.startedAt?.toISOString() ?? null,
      finishedAt: run.finishedAt?.toISOString() ?? null, retryAt: run.retryAt?.toISOString() ?? null,
      errorCode: run.errorCode ?? null, reportAvailable: Boolean(run.report),
    }));
  });

  router.get("/:id/events", async (req, res) => {
    const context = workspaceContext(res);
    const { after } = activityQuery.parse(req.query);
    const run = await lookup(context, req.params.id);
    const events = await db.Event.find({
      ...ownedScope(context, { runId: run.id }), expiresAt: { $gt: new Date() }, seq: { $gt: after },
    }).sort({ seq: 1 }).limit(50);
    const items = events.map(({ seq, stage, level, message, attempt, createdAt }) =>
      ({ seq, stage, level, message, attempt, createdAt: createdAt.toISOString() }));
    res.json(activityPageSchema.parse({ items, nextAfter: items.at(-1)?.seq ?? after }));
  });

  router.get("/:id/report", async (req, res) => {
    const { report } = await lookup(workspaceContext(res), req.params.id);
    if (!report) throw reportNotReady;
    res.json(reportSchema.parse({
      mode: report.mode, markdown: report.markdown, windowEnd: report.windowEnd.toISOString(),
      reason: report.reason, missing: report.missing,
      windowStart: report.windowStart?.toISOString(), truncated: report.truncated,
      sources: report.sources.map(({ id, url, timestamp }) => ({ id, url, timestamp })),
    }));
  });
  return router;
}
