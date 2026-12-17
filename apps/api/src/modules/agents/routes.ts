import { agentSchema, createAgentSchema, objectIdSchema, updateAgentSchema } from "@greatbot/shared";
import { Router } from "express";
import type { InferSchemaType, Types } from "mongoose";
import { z } from "zod";
import type { Database } from "../../lib/database.ts";
import { ownedResource, ownedScope, requireOwned } from "../../lib/ownership.ts";
import { workspaceContext } from "../../middleware/workspace.ts";
import { pauseAgentSchedules } from "../tasks/pause.ts";
import type { agentProfileSchema } from "./model.ts";

const listQuery = z.strictObject({
  limit: z.string().regex(/^(?:[1-9]|[1-4][0-9]|50)$/).transform(Number).default(20),
  cursor: z.base64url().min(1).max(128)
    .transform(value => Buffer.from(value, "base64url").toString("utf8").split("|"))
    .pipe(z.tuple([z.iso.datetime(), objectIdSchema])).optional(),
});

function profile(agent: InferSchemaType<typeof agentProfileSchema> & { _id: Types.ObjectId }) {
  const { _id, name, instructions, enabled, tools } = agent;
  return agentSchema.parse({ id: _id.toHexString(), name, instructions, enabled, tools });
}

export function agentRoutes(db: Database) {
  const router = Router();

  router.get("/", async (req, res) => {
    const { cursor, limit } = listQuery.parse(req.query);
    const query = db.Agent.find(ownedScope(workspaceContext(res)));
    if (cursor) {
      const [timestamp, id] = cursor;
      const createdAt = new Date(timestamp);
      query.or([{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }]);
    }
    const records = await query.sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    const page = records.slice(0, limit);
    const last = page.at(-1);
    const nextCursor = last && records.length > limit
      ? Buffer.from(last.createdAt.toISOString() + "|" + last.id).toString("base64url")
      : null;
    res.json({ items: page.map(profile), nextCursor });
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
    res.json(profile(requireOwned(agent)));
  });
  return router;
}
