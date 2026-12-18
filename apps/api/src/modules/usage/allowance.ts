import { createHmac, randomUUID } from "node:crypto";
import { mongo } from "mongoose";
import type { Config } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";

export type UsageBucket = { _id: string; expiresAt: Date; times?: Date[]; keys?: string[] };
export const serviceDisabled = Symbol("serviceDisabled");

export function reserveRead(db: Database, owner: string) {
  return reserveRolling(db, "read:" + owner, 120, 60_000);
}

export function reserveManual(db: Database, owner: string, key: string, now: number) {
  return reserveDaily(db, "manual:" + owner, 5, key, now);
}

export function reserveChat(db: Database, config: Config, owner: string, key: string) {
  if (!config.AI_ENABLED) throw serviceDisabled;
  return reserveDaily(db, "chat:" + owner, 5, key);
}

export function reserveModel(db: Database, config: Config) {
  if (!config.AI_ENABLED) throw serviceDisabled;
  return reserveDaily(db, "model", config.AI_DAILY_LIMIT ?? 20, randomUUID());
}

export function reserveGitHub(db: Database, config: Config) {
  return reserveRolling(db, "github", config.GITHUB_HOURLY_LIMIT ?? 30, 3_600_000);
}

// The enabled task owns its slot. Pausing frees the slot in the same write.
export async function enableWithSlot(
  db: Database, config: Config, ownerId: string, taskId: string, version: number,
  schedule: { time: string; timeZone: string; nextRunAt: Date },
) {
  if (!config.SCHEDULES_ENABLED) throw serviceDisabled;
  for (let slot = 0; slot < 3; slot++) {
    try {
      return await db.Task.findOneAndUpdate({ _id: taskId, ownerId, version }, {
        $set: { schedule: { ...schedule, enabled: true, slot } }, $inc: { version: 1 },
      }, { runValidators: true, returnDocument: "after" });
    } catch (error) {
      if (!(error instanceof mongo.MongoServerError && error.code === 11000)) throw error;
    }
  }
  throw new LimitExceeded();
}

export class LimitExceeded extends Error {
  readonly retryAfter?: number;
  constructor(retryAfter?: number) {
    super("Request limit reached");
    this.retryAfter = retryAfter;
  }
}

// The unique bucket ID serializes first writers. A full bucket does not match
// the reservation predicate, so an attempted upsert encounters the same ID.
async function reserve(
  db: Database, filter: mongo.Filter<UsageBucket>, update: mongo.UpdateFilter<UsageBucket>,
) {
  try {
    await db.usage.updateOne(filter, update, { upsert: true });
    return true;
  } catch (error) {
    if (!(error instanceof mongo.MongoServerError && error.code === 11000)) throw error;
    return (await db.usage.updateOne(filter, update)).matchedCount === 1;
  }
}

export async function reserveRolling(db: Database, id: string, limit: number, windowMs: number, now = Date.now()) {
  const cutoff = new Date(now - windowMs);
  const last = `times.${limit - 1}`;
  const accepted = await reserve(db, {
    _id: id, $or: [{ [last]: { $exists: false } }, { [last]: { $lte: cutoff } }],
  }, {
    $push: { times: { $each: [new Date(now)], $sort: -1, $slice: limit } },
    $max: { expiresAt: new Date(now + windowMs) },
  });
  if (!accepted) {
    const oldest = (await db.usage.findOne({ _id: id }))?.times?.[limit - 1]?.getTime() ?? now;
    throw new LimitExceeded(Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)));
  }
}

export function reserveLogin(db: Database, ip: string, secret: string) {
  const digest = createHmac("sha256", secret).update("login:" + ip).digest("hex");
  return reserveRolling(db, "login:" + digest, 10, 15 * 60_000);
}

export async function reserveDaily(db: Database, scope: string, limit: number, key: string, now = Date.now()) {
  const day = Math.floor(now / 86_400_000);
  const reset = (day + 1) * 86_400_000;
  const accepted = await reserve(db, {
    _id: scope + ":" + day,
    $or: [{ keys: key }, { [`keys.${limit - 1}`]: { $exists: false } }],
  }, { $addToSet: { keys: key }, $setOnInsert: { expiresAt: new Date(reset) } });
  if (!accepted) throw new LimitExceeded(Math.ceil((reset - now) / 1000));
}
