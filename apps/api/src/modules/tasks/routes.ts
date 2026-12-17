import { objectIdSchema, taskSchema, taskWriteSchemas } from "@greatbot/shared";
import { Router } from "express";
import type { InferSchemaType, Types } from "mongoose";
import type { Database } from "../../lib/database.ts";
import { ownedResource, ownedScope, requireOwned } from "../../lib/ownership.ts";
import { beforeCursor, listQuery, pageOf } from "../../lib/pagination.ts";
import { agentDisabled, versionConflict } from "../../middleware/errors.ts";
import { workspaceContext, type WorkspaceContext } from "../../middleware/workspace.ts";
import type { taskSchema as taskModel } from "./model.ts";

const taskQuery = listQuery.extend({ agentId: objectIdSchema.optional() });

function serialize(task: InferSchemaType<typeof taskModel> & { _id: Types.ObjectId }) {
  const { _id, agentId, title, repo, goal, version, schedule } = task;
  return taskSchema.parse({
    id: _id.toHexString(), agentId: agentId.toHexString(), title, repo, goal, version,
    schedule: {
      enabled: schedule?.enabled ?? false, time: schedule?.time, timeZone: schedule?.timeZone,
      nextRunAt: schedule?.nextRunAt?.toISOString() ?? null,
    },
  });
}

export function taskRoutes(db: Database, allowedRepos: readonly string[]) {
  const router = Router();
  const writes = taskWriteSchemas(allowedRepos);

  async function requireActiveAgent(context: WorkspaceContext, agentId: string) {
    const agent = requireOwned(await db.Agent.findOne(ownedResource(context, agentId)).select("enabled"));
    if (!agent.enabled) throw agentDisabled;
  }

  router.get("/", async (req, res) => {
    const context = workspaceContext(res);
    const { agentId, limit, cursor } = taskQuery.parse(req.query);
    if (agentId) requireOwned(await db.Agent.exists(ownedResource(context, agentId)));
    const scope = ownedScope(context, agentId ? { agentId } : {});
    const records = await db.Task.find({ ...scope, ...beforeCursor(cursor) })
      .sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    res.json(pageOf(records, limit, serialize));
  });

  router.post("/", async (req, res) => {
    const context = workspaceContext(res);
    const input = writes.create.parse(req.body);
    await requireActiveAgent(context, input.agentId);
    const task = await db.Task.create({ ...ownedScope(context), ...input });
    res.status(201).json(serialize(task));
  });

  router.get("/:id", async (req, res) => {
    const filter = ownedResource(workspaceContext(res), req.params.id);
    res.json(serialize(requireOwned(await db.Task.findOne(filter))));
  });

  router.patch("/:id", async (req, res) => {
    const context = workspaceContext(res);
    const filter = ownedResource(context, req.params.id);
    const { version, ...changes } = writes.update.parse(req.body);
    const current = requireOwned(await db.Task.findOne(filter).select("agentId repo version"));
    if (current.version !== version) throw versionConflict;
    await requireActiveAgent(context, current.agentId.toHexString());
    // A previously approved repository may have been removed since the last edit.
    writes.create.shape.repo.parse(changes.repo ?? current.repo);
    const saved = await db.Task.findOneAndUpdate(
      { ...filter, agentId: current.agentId, version },
      { $set: changes, $inc: { version: 1 } },
      { runValidators: true, returnDocument: "after" },
    );
    if (!saved) throw versionConflict;
    res.json(serialize(saved));
  });
  return router;
}
