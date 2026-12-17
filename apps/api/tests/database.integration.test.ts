import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:net";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mongo, Types } from "mongoose";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { connectDatabase, disconnectDatabase } from "../src/lib/database.ts";

// Never accept a URI or data directory from the application environment.
function startIsolatedServer(dbName: string) {
  if (!dbName.endsWith("_test")) throw new Error("Refusing a non-test database.");
  return MongoMemoryServer.create({
    instance: { dbName, ip: "127.0.0.1" },
    spawn: { windowsHide: true },
  });
}

const name = `greatbot_${randomUUID()}_test`;
let server: MongoMemoryServer;
let uri: string;

beforeAll(async () => {
  server = await startIsolatedServer(name);
  uri = server.getUri(name);
}, 120_000);

afterEach(disconnectDatabase);
afterAll(async () => {
  await server?.stop();
}, 30_000);

it("refuses setup for an unsuffixed database", () => {
  expect(() => startIsolatedServer("greatbot")).toThrow("Refusing");
});

it("shares one in-flight promise and pool, then closes it once", async () => {
  const first = connectDatabase(uri);
  expect(connectDatabase(uri)).toBe(first);
  const { connection } = await first;
  expect(connection.name).toBe(name);
  expect(connection.getClient().options).toMatchObject({
    maxPoolSize: 5,
    serverSelectionTimeoutMS: 5000,
  });
  expect((await connectDatabase(uri)).connection).toBe(connection);
  await expect(connectDatabase(server.getUri("other_test"))).rejects.toThrow("Disconnect");
  await Promise.all([disconnectDatabase(), disconnectDatabase()]);
  expect(connection.readyState).toBe(0);
});

it("recovers after a failed connection without exposing the URI", async () => {
  // Own the failing endpoint so the test cannot contact an existing MongoDB service.
  await using unavailable = createServer(socket => socket.destroy());
  unavailable.listen(0, "127.0.0.1");
  await once(unavailable, "listening");
  const address = unavailable.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");
  const failed = connectDatabase(`mongodb://test:fixture-only@127.0.0.1:${address.port}/${name}`);
  await expect(failed).rejects.toThrow(/^MongoDB connection failed\. Check MONGODB_URI and database access\.$/);
  expect((await connectDatabase(uri)).connection.name).toBe(name);
}, 15_000);

it("fails closed on index conflicts without deleting existing records", async () => {
  const conflictUri = server.getUri(`conflict_${name}`);
  await using client = new mongo.MongoClient(conflictUri);
  const runs = client.db().collection("runs");
  const ownerId = new Types.ObjectId();
  await runs.insertMany([{ ownerId, key: "duplicate" }, { ownerId, key: "duplicate" }]);

  await expect(connectDatabase(conflictUri)).rejects.toThrow("MongoDB index initialization failed");
  expect(await runs.countDocuments({ ownerId })).toBe(2);
  expect((await connectDatabase(uri)).connection.name).toBe(name);
});

it("creates the documented indexes before exposing any model", async () => {
  const { Task, Run, Event } = await connectDatabase(uri);
  const tasks = await Task.listIndexes();
  const runs = await Run.listIndexes();
  const events = await Event.listIndexes();
  expect(tasks).toContainEqual(expect.objectContaining({ key: { "schedule.enabled": 1, "schedule.nextRunAt": 1 } }));
  expect(tasks).toContainEqual(expect.objectContaining({ key: { ownerId: 1, agentId: 1 } }));
  expect(runs).toContainEqual(expect.objectContaining({ key: { ownerId: 1, key: 1 }, unique: true }));
  expect(runs).toContainEqual(expect.objectContaining({ key: { ownerId: 1, createdAt: -1 } }));
  for (const field of ["leaseUntil", "dispatchAt", "retryAt"]) {
    expect(runs).toContainEqual(expect.objectContaining({ key: { status: 1, [field]: 1 } }));
  }
  expect(events).toContainEqual(expect.objectContaining({ key: { ownerId: 1, runId: 1, seq: 1 } }));
  expect(events).toContainEqual(expect.objectContaining({ key: { runId: 1, seq: 1 }, unique: true }));
  expect(events).toContainEqual(expect.objectContaining({
    key: { runId: 1, attempt: 1, stage: 1, ordinal: 1 }, unique: true,
  }));
  for (const indexes of [runs, events]) {
    expect(indexes).toContainEqual(expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 }));
  }
});

it("persists owner-scoped fixtures and enforces logical keys and event order across reconnects", async () => {
  const db = await connectDatabase(uri);
  const ownerId = new Types.ObjectId();
  const agentId = new Types.ObjectId();
  const task = await db.Task.create({
    ownerId, agentId, title: "Fixture", repo: "example/repo", goal: "Group releases",
  });
  expect(task.schedule).toMatchObject({ enabled: false, nextRunAt: null });
  const scheduledFor = new Date("2026-12-20T03:30:00Z");
  const input = {
    ownerId, agentId, taskId: task._id, key: `daily:${task.id}:${scheduledFor.toISOString()}`,
    scheduledFor, trigger: "daily" as const,
    snapshot: { taskVersion: 1, repo: task.repo, goal: task.goal, instructions: "Be concise" },
  };
  const run = await db.Run.create(input);
  expect(run.status).toBe("queued");
  const event = { ownerId, runId: run._id, seq: 1, attempt: 0, stage: "queued", message: "Accepted" };
  const saved = await db.Event.create(event);
  for (const doc of [run, saved]) {
    expect(doc.createdAt).toBeInstanceOf(Date);
    expect(doc.updatedAt).toBeInstanceOf(Date);
    expect(Math.abs(doc.expiresAt.getTime() - doc.createdAt.getTime() - 30 * 86_400_000)).toBeLessThan(1000);
  }
  await disconnectDatabase();
  const reopened = await connectDatabase(uri);
  expect(reopened.connection).not.toBe(db.connection);
  expect(await reopened.Task.exists({ ownerId, _id: task._id })).toBeTruthy();
  expect((await reopened.Run.findOne({ ownerId, key: run.key }))?.scheduledFor).toEqual(scheduledFor);
  expect((await reopened.Event.findOne({ ownerId, runId: run._id, seq: 1 }))?.message).toBe("Accepted");
  await expect(reopened.Run.create(input)).rejects.toMatchObject({ code: 11000, keyPattern: { ownerId: 1, key: 1 } });
  await expect(reopened.Event.create({ ...event, stage: "claimed" })).rejects.toMatchObject({ code: 11000 });
  await expect(reopened.Event.create({ ...event, seq: 2 })).rejects.toMatchObject({ code: 11000 });
  expect(await reopened.Run.countDocuments({ ownerId, key: run.key })).toBe(1);
  const otherOwner = new Types.ObjectId();
  expect(await reopened.Run.findOne({ ownerId: otherOwner, key: run.key })).toBeNull();
  await reopened.Run.create({ ...input, ownerId: otherOwner, agentId: new Types.ObjectId(), taskId: new Types.ObjectId() });
});
