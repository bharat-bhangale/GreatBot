import { randomUUID } from "node:crypto";
import { Types, mongo } from "mongoose";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import {
  enableWithSlot, LimitExceeded, reserveChat, reserveDaily, reserveGitHub, reserveModel,
  reserveRolling, serviceDisabled,
} from "../src/modules/usage/allowance.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";
import { github, origin, signIn } from "./workspace-client.ts";

const name = `allowance_${randomUUID()}_test`;
let server: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
const off = loadConfig({});
const on = { ...off, AI_ENABLED: true, SCHEDULES_ENABLED: true };
beforeAll(async () => {
  server = await startIsolatedServer(name);
  db = await connectDatabase(server.getUri(name));
}, 120_000);
afterEach(() => { vi.restoreAllMocks(); });
afterAll(async () => {
  await disconnectDatabase();
  await server?.stop();
}, 30_000);

it("enforces distinct daily chat, model and rolling GitHub budgets and switches", async () => {
  expect(() => reserveModel(db, off)).toThrow();
  expect(() => reserveChat(db, off, "a", "one")).toThrow();
  for (let i = 0; i < 5; i++) await reserveChat(db, on, "a", String(i));
  await reserveChat(db, on, "a", "0");
  await expect(reserveChat(db, on, "a", "new")).rejects.toBeInstanceOf(LimitExceeded);
  await reserveChat(db, on, "b", "new");
  const low = { ...on, AI_DAILY_LIMIT: 1, GITHUB_HOURLY_LIMIT: 1 };
  for (const reserve of [reserveModel, reserveGitHub]) {
    const results = await Promise.allSettled([reserve(db, low), reserve(db, low)]);
    expect(results.map(r => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    const denied = results.find(r => r.status === "rejected");
    expect(denied?.reason).toBeInstanceOf(LimitExceeded);
  }
});

it("uses exact rolling and UTC reset boundaries with a deterministic clock", async () => {
  const now = Date.UTC(2099, 0, 1, 23, 59, 58);
  await reserveDaily(db, "day", 1, "a", now);
  await expect(reserveDaily(db, "day", 1, "b", now)).rejects.toMatchObject({ retryAfter: 2 });
  await reserveDaily(db, "day", 1, "b", now + 2000);
  await reserveRolling(db, "window", 2, 60_000, now);
  await reserveRolling(db, "window", 2, 60_000, now + 2000);
  await expect(reserveRolling(db, "window", 2, 60_000, now + 59_999)).rejects.toMatchObject({ retryAfter: 1 });
  await reserveRolling(db, "window", 2, 60_000, now + 60_000);
  await expect(reserveRolling(db, "window", 2, 60_000, now + 60_000)).rejects.toMatchObject({ retryAfter: 2 });
});

it("allocates three active slots, at most one per owner and frees a paused slot", async () => {
  const schedule = { time: "09:00", timeZone: "UTC", nextRunAt: new Date() };
  const task = (ownerId = new Types.ObjectId()) => db.Task.create({
    ownerId, agentId: new Types.ObjectId(), title: "Test", goal: "Test", repo: "example/repo",
  });
  const first = await task();
  const enable = (row: typeof first) => enableWithSlot(db, on, row.ownerId.toHexString(), row.id, 1, schedule);
  await expect(enableWithSlot(db, off, first.ownerId.toHexString(), first.id, 1, schedule)).rejects.toBe(serviceDisabled);
  await enable(first);
  await expect(enable(await task(first.ownerId))).rejects.toBeInstanceOf(LimitExceeded);
  await enable(await task());
  const candidates = await Promise.all([task(), task()]);
  const results = await Promise.allSettled(candidates.map(enable));
  expect(results.map(r => r.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect(await db.Task.countDocuments({ "schedule.enabled": true })).toBe(3);
  await first.updateOne({ "schedule.enabled": false });
  await enable(await task());
});

it("enforces read limits, fails closed on storage errors and keeps report reads independent of AI usage", async () => {
  const app = createApp(loadConfig({
    APP_ORIGIN: origin, MONGODB_URI: server.getUri(name), GITHUB_CLIENT_ID: "fixture",
    GITHUB_CLIENT_SECRET: "fixture", SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101",
  }), github);
  const { user, client } = await signIn(app, "alice");
  const run = await db.Run.create({
    ownerId: user.id, taskId: new Types.ObjectId(), agentId: new Types.ObjectId(), trigger: "manual",
    snapshot: { taskVersion: 1, repo: "example/repo", goal: "Read", instructions: "Read" },
    key: randomUUID(), scheduledFor: new Date(), status: "succeeded",
    report: { mode: "fixture", markdown: "Fixture", windowEnd: new Date() },
  });
  await client.get("/api/runs/" + run.id + "/report").expect(200);
  vi.spyOn(db.usage, "updateOne").mockRejectedValueOnce(new mongo.MongoNetworkError("private"));
  await client.get("/api/runs").expect(503);
  await db.usage.updateOne({ _id: "read:" + user.id }, { $set: { times: Array(119).fill(new Date()) } });
  await client.get("/api/runs").expect(200);
  const response = await client.get("/api/runs").expect(429);
  expect(Number(response.headers["retry-after"])).toBeGreaterThan(0);
});
