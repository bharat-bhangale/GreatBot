import { objectIdSchema } from "@greatbot/shared";
import { z } from "zod";
import { routeNotFound } from "../middleware/errors.ts";
import type { WorkspaceContext } from "../middleware/workspace.ts";

const parentIds = z.partialRecord(z.enum(["agentId", "taskId", "runId"]), objectIdSchema);
type Parents = z.infer<typeof parentIds>;

// Accept only named parent IDs. Never merge a request body or query into the filter.
export function ownedScope(context: WorkspaceContext, parents: Parents = {}) {
  return { ...parentIds.parse(parents), ownerId: objectIdSchema.parse(context.ownerId) };
}

export function ownedResource(context: WorkspaceContext, id: string, parents: Parents = {}) {
  return { ...ownedScope(context, parents), _id: objectIdSchema.parse(id) };
}

export function requireOwned<T>(record: T): NonNullable<T> {
  if (record == null) throw routeNotFound;
  return record;
}
