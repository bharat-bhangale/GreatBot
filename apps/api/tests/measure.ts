import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { connectDatabase, disconnectDatabase } from "../src/lib/database.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";

const name = "measure_" + randomUUID() + "_test";
const mongo = await startIsolatedServer(name);

async function measure(label: string, read: () => Promise<unknown[]>, plan: Promise<unknown>, limit: number) {
  const { executionStats: stats } = await plan as {
    executionStats: { nReturned: number; totalKeysExamined: number; totalDocsExamined: number };
  };
  const rows = await read();
  assert.equal(rows.length, limit);
  assert.equal(stats.nReturned, limit);
  const times: number[] = [];
  for (let i = 0; i < 30; i++) {
    const start = performance.now();
    const result = await read();
    times.push(performance.now() - start);
    assert.equal(result.length, limit);
  }
  times.sort((a, b) => a - b);
  console.log(label, {
    rows: limit, docs: stats.totalDocsExamined, keys: stats.totalKeysExamined,
    bytes: Buffer.byteLength(JSON.stringify(rows)), medianMs: ((times[14]! + times[15]!) / 2).toFixed(3),
    p95Ms: times[28]!.toFixed(3),
  });
}

try {
  const db = await connectDatabase(mongo.getUri(name));
  assert.equal(db.connection.name, name);
  const now = new Date();
  const ownerId = new Types.ObjectId();
  const agentId = new Types.ObjectId();
  const tasks = await db.Task.insertMany(Array.from({ length: 200 }, (_, i) => ({
    ownerId: i === 1 || i === 2 ? new Types.ObjectId() : ownerId, agentId,
    title: "Daily digest", repo: "example/repo", goal: "List changes.",
    schedule: i < 3 ? { enabled: true, slot: i, time: "09:00", timeZone: "Asia/Kolkata", nextRunAt: now } : undefined,
  })));
  const runs = await db.Run.insertMany(Array.from({ length: 1000 }, (_, i) => ({
    ownerId, agentId, taskId: tasks[3 + i % 197]!._id, key: "fixture-" + i, trigger: "manual",
    status: "succeeded", scheduledFor: now, createdAt: new Date(now.getTime() - Math.floor(i / 5) * 1000),
    snapshot: { taskVersion: 1, repo: "example/repo", goal: "List changes.", instructions: "Use short bullets." },
  })));
  const runId = runs[0]!._id;
  await db.Event.insertMany(Array.from({ length: 1100 }, (_, i) => ({
    ownerId, runId: i < 100 ? runId : runs[1 + i % 999]!._id, attempt: 1, stage: "fetching",
    seq: i + 1, ordinal: i, message: "Reading public activity",
  })));
  const due = () => db.Task.find({
    "schedule.enabled": true, "schedule.nextRunAt": { $type: "date", $lte: now },
  }).sort({ "schedule.nextRunAt": 1 }).limit(20);
  const history = () => db.Run.find({ ownerId, expiresAt: { $gt: now } })
    .select("agentId taskId status scheduledFor trigger createdAt").sort({ createdAt: -1, _id: -1 }).limit(21);
  const events = () => db.Event.find({ ownerId, runId, expiresAt: { $gt: now }, seq: { $gt: 30 } })
    .sort({ seq: 1 }).limit(50);
  await measure("due", () => due().exec(), due().explain("executionStats").exec(), 3);
  await measure("history", () => history().exec(), history().explain("executionStats").exec(), 21);
  await measure("events", () => events().exec(), events().explain("executionStats").exec(), 50);
} finally {
  await disconnectDatabase();
  await mongo.stop();
}
