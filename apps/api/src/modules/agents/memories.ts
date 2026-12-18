import { demoPreference, objectIdSchema, preferenceInput, preferenceSchema } from "@greatbot/shared";
import { Router } from "express";
import { Types } from "mongoose";
import type { Database } from "../../lib/database.ts";
import { ownedResource, requireOwned } from "../../lib/ownership.ts";
import { memoryFull, routeNotFound } from "../../middleware/errors.ts";
import { workspaceContext } from "../../middleware/workspace.ts";

export async function currentPreferences(db: Database, ownerId: Types.ObjectId, agentId: Types.ObjectId) {
  const agent = requireOwned(await db.Agent.findOne({ ownerId, _id: agentId }).select("memories"));
  return agent.memories.map(item => item.text).filter(text => demoPreference.safeParse(text).success);
}

export function memoryRoutes(db: Database) {
  const router = Router();
  const path = "/:id/memories";
  router.get(path, async (req, res) => {
    const agent = requireOwned(await db.Agent.findOne(ownedResource(workspaceContext(res), req.params.id)).select("memories"));
    res.json({ items: agent.memories.map(item => ({ id: item._id.toHexString(), text: item.text })), nextCursor: null });
  });
  router.post(path, async (req, res) => {
    const filter = ownedResource(workspaceContext(res), req.params.id);
    const { text } = preferenceInput.parse(req.body);
    const id = new Types.ObjectId();
    const result = await db.Agent.updateOne({ ...filter, "memories.4": { $exists: false } },
      { $push: { memories: { _id: id, text } } }, { runValidators: true });
    if (!result.matchedCount) {
      requireOwned(await db.Agent.exists(filter));
      throw memoryFull;
    }
    res.status(201).json(preferenceSchema.parse({ id: id.toHexString(), text }));
  });
  router.delete("/:id/memories/:memoryId", async (req, res) => {
    const filter = ownedResource(workspaceContext(res), req.params.id);
    const id = objectIdSchema.parse(req.params.memoryId);
    const result = await db.Agent.updateOne({ ...filter, "memories._id": id }, { $pull: { memories: { _id: id } } });
    if (!result.modifiedCount) throw routeNotFound;
    res.sendStatus(204);
  });
  return router;
}
