import { updateScheduleSchema } from "@greatbot/shared";
import { DateTime } from "luxon";
import { mongo } from "mongoose";
import type { Config } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { nextDaily } from "../tasks/schedule.ts";
import { recordStage } from "./activity.ts";
import { publishRun, type RunPublisher } from "./publisher.ts";

function occurrence(now: Date, due: Date, time: string, zone: string) {
  const today = DateTime.fromJSDate(now, { zone }).startOf("day");
  const on = (day: DateTime) => nextDaily(new Date(day.toMillis() - 1), time, zone);
  const candidate = on(today);
  const scheduledFor = candidate <= now ? candidate : on(today.minus({ days: 1 }));
  const firstDay = DateTime.fromJSDate(due, { zone }).startOf("day");
  const lastDay = DateTime.fromJSDate(scheduledFor, { zone }).startOf("day");
  return { scheduledFor, skipped: Math.round(lastDay.diff(firstDay, "days").days) };
}

export async function dispatchDue(db: Database, config: Config, publish: RunPublisher, now = new Date()) {
  if (!config.SCHEDULES_ENABLED || !config.auth) return 0;
  const tasks = await db.Task.find({
    "schedule.enabled": true, "schedule.nextRunAt": { $type: "date", $lte: now },
  }).sort({ "schedule.nextRunAt": 1 }).limit(20);
  let advanced = 0;
  for (const task of tasks) {
    const { _id: taskId, ownerId, agentId, version, schedule, repo, goal } = task;
    const due = schedule?.nextRunAt;
    const parsed = updateScheduleSchema.safeParse({
      enabled: true, version, time: schedule?.time, timeZone: schedule?.timeZone,
    });
    if (!due || !parsed.success || !parsed.data.enabled) continue;
    const { time, timeZone } = parsed.data;
    const guard = { _id: taskId, ownerId, version, agentId, "schedule.enabled": true, "schedule.nextRunAt": due };
    const agent = await db.Agent.findOne({ _id: agentId, ownerId, enabled: true, tools: "github.read" });
    if (!agent || !config.ALLOWED_REPOS?.includes(repo) ||
      !await db.User.exists({ _id: ownerId, githubId: { $in: config.auth.ALLOWED_GITHUB_IDS } }) ||
      !await db.Task.exists(guard)) continue;
    const { scheduledFor, skipped } = occurrence(now, due, time, timeZone);
    if (scheduledFor < due || scheduledFor > now) continue;
    const filter = { ownerId, key: `daily:${taskId}:${scheduledFor.toISOString()}` };
    const capacity = [0, 1, 2].includes(schedule.slot ?? -1);
    const run = await db.Run.findOneAndUpdate(filter, {
      $setOnInsert: {
        taskId, agentId, trigger: "daily", scheduledFor, skipped,
        snapshot: { repo, goal, instructions: agent.instructions, taskVersion: version },
        createdAt: now, updatedAt: now,
        ...(capacity ? { status: "queued" } : { status: "failed", finishedAt: now, errorCode: "DAILY_LIMIT" }),
      },
    }, {
      upsert: true, returnDocument: "after", writeConcern: { w: "majority" }, runValidators: true, timestamps: false,
    }).catch(async (error: unknown) => {
      if (!(error instanceof mongo.MongoServerError && error.code === 11000)) throw error;
      return db.Run.findOne(filter).orFail();
    });
    const id = run._id.toHexString();
    const moved = await db.Task.updateOne(guard, {
      $set: { "schedule.nextRunAt": nextDaily(now, time, timeZone) },
    });
    if (!moved.modifiedCount) {
      if (!await db.Task.exists({ _id: taskId, ownerId, version, "schedule.enabled": true })) {
        await db.Run.updateOne({ _id: run._id, ownerId, status: "queued" },
          { $set: { status: "cancelled", finishedAt: now } });
      }
      continue;
    }
    advanced++;
    if (run.status === "failed") await recordStage(db, id, 0, "failed");
    if (run.status !== "queued" || run.dispatchAt) continue;
    await recordStage(db, id, 0, "queued");
    try {
      await publishRun(publish, id, run.dispatchGeneration);
    } catch {
      continue; // Durable occurrence remains discoverable for recovery.
    }
    await db.Run.updateOne({ _id: run._id, ownerId, dispatchGeneration: run.dispatchGeneration },
      { $set: { dispatchAt: new Date() } });
  }
  return advanced;
}
