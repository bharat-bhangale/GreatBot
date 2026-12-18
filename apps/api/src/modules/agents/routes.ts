import { agentSchema, createAgentSchema, updateAgentSchema } from "@greatbot/shared";
import { Router } from "express";
import type { InferSchemaType, Types } from "mongoose";
import type { Database } from "../../lib/database.ts";
import { ownedResource, ownedScope, requireOwned } from "../../lib/ownership.ts";
import { beforeCursor, listQuery, pageOf } from "../../lib/pagination.ts";
import { workspaceContext } from "../../middleware/workspace.ts";
import { pauseAgentSchedules } from "../tasks/pause.ts";
import type { agentProfileSchema } from "./model.ts";
import { memoryRoutes } from "./memories.ts";

function profile(agent: InferSchemaType<typeof agentProfileSchema> & { _id: Types.ObjectId }) {
  const { _id, name, instructions, enabled, tools } = agent;
  return agentSchema.parse({ id: _id.toHexString(), name, instructions, enabled, tools });
}

export function agentRoutes(db: Database) {
  const router = Router();
  router.use(memoryRoutes(db));

  router.get("/", async (req, res) => {
    const { cursor, limit } = listQuery.parse(req.query);
    const records = await db.Agent.find({ ...ownedScope(workspaceContext(res)), ...beforeCursor(cursor) })
      .sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    res.json(pageOf(records, limit, profile));
  });

  router.post("/", async (req, res) => {
    const input = createAgentSchema.parse(req.body);
    const agent = await db.Agent.create({ ...ownedScope(workspaceContext(res)), ...input });
    res.status(201).json(profile(agent));
  });

  router.get("/:id", async (req, res) => {
    const filter = ownedResource(workspaceContext(res), req.params.id);
    res.json(profile(requireOwned(await db.Agent.findOne(filter))));
  });

  router.patch("/:id", async (req, res) => {
    const context = workspaceContext(res);
    const filter = ownedResource(context, req.params.id);
    const changes = updateAgentSchema.parse(req.body);
    if (changes.enabled === false) {
      // Pause first so a failed pause cannot leave a disabled profile with active schedules.
      requireOwned(await db.Agent.exists(filter));
      await pauseAgentSchedules(db, context, filter._id);
    }
    const agent = await db.Agent.findOneAndUpdate(filter, { $set: changes }, {
      runValidators: true, returnDocument: "after",
    });
    // Catch schedule saves racing the first pause and the profile write.
    if (changes.enabled === false) await pauseAgentSchedules(db, context, filter._id);
    res.json(profile(requireOwned(agent)));
  });
  return router;
}
