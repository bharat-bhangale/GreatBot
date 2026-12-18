import { randomUUID } from "node:crypto";
import { apiErrorSchema, runReceiptSchema } from "@greatbot/shared";
import { mongo } from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { inngestPublisher, type RunPublisher } from "../src/modules/runs/publisher.ts";
import { appendStage } from "../src/modules/runs/activity.ts";
import { executeAttempt } from "../src/modules/runs/execute.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";
import { github, origin, signIn } from "./workspace-client.ts";

const name = `enqueue_${randomUUID()}_test`;
const publish = vi.fn<RunPublisher>();
let server: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let config: ReturnType<typeof loadConfig>;
let app: ReturnType<typeof createApp>;
let alice: Awaited<ReturnType<typeof signIn>>;
let bob: typeof alice;

beforeAll(async () => {
  server = await startIsolatedServer(name);
  const uri = server.getUri(name);
  db = await connectDatabase(uri);
  config = loadConfig({
    APP_ORIGIN: origin, MONGODB_URI: uri, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101,202", ALLOWED_REPOS: "example/repo",
  });
  app = createApp(config, github, undefined, publish);
  alice = await signIn(app, "alice");
  bob = await signIn(app, "bob");
}, 120_000);

afterEach(async () => {
  publish.mockReset();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (!db.connection.name.endsWith("_test")) throw new Error("Expected isolated database");
  await db.usage.deleteMany({});
});

afterAll(async () => {
  await disconnectDatabase();
  await server?.stop();
}, 30_000);

async function fixture() {
  const ownerId = alice.user.id;
  const agent = await db.Agent.create({ ownerId, name: "Scout", instructions: "Group releases." });
  const task = await db.Task.create({
    ownerId, agentId: agent._id, title: "Digest", goal: "List changes.", repo: "example/repo",
  });
  const path = `/api/tasks/${task.id}/runs`;
  const post = (key: string, user = alice) =>
    user.client.post(path).set(user.headers).set("Idempotency-Key", key).send({});
  return { task, agent, path, post };
}

it("persists one snapshot before publishing and replays the same key after edits", async () => {
  const { task, agent, post } = await fixture();
  const key = randomUUID();
  let visibleAtSend = false;
  publish.mockImplementationOnce(async event => {
    visibleAtSend = !!await db.Run.exists({ _id: event.data.runId, taskId: task._id, status: "queued" });
  });
  const results = await Promise.all([post(key).expect(202), post(key).expect(202), post(key.toUpperCase()).expect(202)]);
  const receipt = runReceiptSchema.parse(results[0].body);
  expect(results.every(result => result.body.runId === receipt.runId)).toBe(true);
  expect(visibleAtSend).toBe(true);
  expect(publish).toHaveBeenCalledOnce();
  expect(publish.mock.calls[0]?.[0]).toEqual({
    id: `run:${receipt.runId}:0`, name: "greatbot/run.requested", data: { runId: receipt.runId },
  });
  const saved = await db.Run.findById(receipt.runId).lean().orFail();
  expect(saved).toMatchObject({
    ownerId: task.ownerId, agentId: agent._id, taskId: task._id, key: `manual:${task.id}:${key}`,
    trigger: "manual", status: "queued", attempt: 0, dispatchGeneration: 0,
    dispatchAt: expect.any(Date), expiresAt: expect.any(Date), scheduledFor: expect.any(Date),
    snapshot: { taskVersion: 1, repo: task.repo, goal: task.goal, instructions: agent.instructions },
  });
  await task.updateOne({ goal: "Changed.", version: 2 });
  await agent.updateOne({ instructions: "Changed." });
  await post(key).expect(202, receipt);
  expect(await db.Run.countDocuments({ taskId: task._id })).toBe(1);
  expect(await db.Run.findById(receipt.runId).lean()).toEqual(saved);
  expect(publish).toHaveBeenCalledOnce();
  const next = await post(randomUUID()).expect(202);
  expect(next.body.runId).not.toBe(receipt.runId);
  expect((await db.Run.findById(next.body.runId))?.snapshot?.taskVersion).toBe(2);
  const second = await fixture();
  const other = await second.post(key).expect(202);
  expect(other.body.runId).not.toBe(receipt.runId);
});

it("reloads safe history after replay, event gaps and loss of a terminal marker", async () => {
  const { post } = await fixture();
  const { runId } = runReceiptSchema.parse((await post(randomUUID()).expect(202)).body);
  const path = "/api/runs/" + runId;
  const get = (suffix: string) => alice.client.get(path + suffix);
  await get("/report").expect(409);
  await appendStage(db, runId, 0, "queued");
  await db.Run.updateOne({ _id: runId }, { $inc: { eventSeq: 1 } });
  expect(await executeAttempt(db, config, runId)).toEqual({ status: "succeeded" });
  const timeline = await get("/events").expect(200);
  expect(timeline.body.items.map((e: { stage: string }) => e.stage)).toEqual(["queued", "claimed", "completed"]);
  const page = await get("/events?after=1").expect(200);
  expect(page.body.items.map((e: { seq: number }) => e.seq)).toEqual([3, 4]);
  expect(page.body.nextAfter).toBe(4);
  await get("/events?after=4").expect(200, { items: [], nextAfter: 4 });
  await get("/events?after=-1").expect(400);
  const report = await get("/report").expect(200);
  expect(report.body.mode).toBe("fixture");
  await db.Event.updateOne({ runId, stage: "completed" }, { expiresAt: new Date(0) });
  expect((await get("/events").expect(200)).body.items).toHaveLength(2);
  const detail = await get("").expect(200);
  expect(detail.body).toMatchObject({ stage: "completed", reportAvailable: true, attempt: 1 });
  expect(detail.text + report.text + timeline.text).not.toMatch(/claimId|ownerId|snapshot|instructions|List changes/);
  for (const suffix of ["", "/report", "/events"]) await bob.client.get(path + suffix).expect(404);
  await db.Run.updateOne({ _id: runId }, { expiresAt: new Date(0) });
  for (const suffix of ["", "/report", "/events"]) await get(suffix).expect(404);
});

it("paginates filtered history and hides expired or foreign rows", async () => {
  const { task, post } = await fixture();
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) ids.push((await post(randomUUID()).expect(202)).body.runId);
  await db.Run.updateOne({ _id: ids[0] }, { expiresAt: new Date(0) });
  const path = "/api/runs?limit=1&status=queued&taskId=" + task.id;
  const first = await alice.client.get(path).expect(200);
  expect(first.body.items[0].id).toBe(ids[2]);
  const second = await alice.client.get(path + "&cursor=" + first.body.nextCursor).expect(200);
  expect(second.body.items[0].id).toBe(ids[1]);
  expect(second.body.nextCursor).toBeNull();
  await alice.client.get("/api/runs?limit=51").expect(400);
  await bob.client.get(path).expect(404);
  await bob.client.get("/api/runs").expect(200, { items: [], nextCursor: null });
});

it("cancels recorded work when tool access disappears between acceptance and delivery", async () => {
  const { agent, post } = await fixture();
  const response = await post(randomUUID()).expect(202);
  const receipt = runReceiptSchema.parse(response.body);
  const event = publish.mock.calls[0]![0];
  expect(event.data).toEqual({ runId: receipt.runId });
  // The public agent API never permits tool edits. Simulate a policy change only in this fixture.
  if (db.connection.name !== name || !name.endsWith("_test")) throw new Error("Expected isolated fixture");
  await db.Agent.collection.updateOne({ _id: agent._id }, { $set: { tools: [] } });
  const request = vi.fn<typeof fetch>().mockRejectedValue(new Error("Unexpected provider call"));
  const deliver = () => executeAttempt(db, { ...config, DIGEST_MODE: "github" }, event.data.runId, undefined, { request });
  const results = await Promise.all([deliver(), deliver()]);
  expect(results.map(result => result.status).sort()).toEqual(["cancelled", "ignored"]);
  expect(request).not.toHaveBeenCalled();
  const url = "/api/runs/" + receipt.runId;
  await bob.client.get(url).expect(404);
  const detail = await alice.client.get(url).expect(200);
  expect(detail.body).toMatchObject({ status: "cancelled", attempt: 1, reportAvailable: false });
  const events = await alice.client.get(url + "/events?after=0").expect(200);
  expect(events.body.items.map((item: { seq: number; stage: string }) => [item.seq, item.stage]))
    .toEqual([[1, "queued"], [2, "claimed"], [3, "cancelled"]]);
});

it("rejects invalid input, unapproved repositories, foreign and disabled assignments before insertion", async () => {
  const { agent, task, path, post } = await fixture();
  const key = randomUUID();
  await request(app).post(path).send({}).expect(401);
  await alice.client.post(path).send({}).expect(403);
  await alice.client.post(path).set(alice.headers).send({}).expect(400);
  const invalid = await post("invalid-private-marker").expect(400);
  expect(apiErrorSchema.parse(invalid.body).error).toMatchObject({ code: "VALIDATION_ERROR", retryable: false });
  expect(invalid.text).not.toContain("invalid-private-marker");
  await alice.client.post(path).set(alice.headers).set("Idempotency-Key", key).send({ status: "queued" }).expect(400);
  await alice.client.post("/api/tasks/bad/runs").set(alice.headers).set("Idempotency-Key", key).send({}).expect(400);
  await post(key, bob).expect(404);
  await task.updateOne({ repo: "other/repo" });
  await post(key).expect(400);
  await task.updateOne({ repo: task.repo });
  await agent.updateOne({ enabled: false });
  await post(key).expect(409);
  const foreign = await db.Agent.create({ ownerId: bob.user.id, name: "Other", instructions: "Read." });
  await task.updateOne({ agentId: foreign._id });
  await post(key).expect(404);
  expect(await db.Run.countDocuments({ taskId: task._id })).toBe(0);
  expect(publish).not.toHaveBeenCalled();
});

it("reloads the winning run on a duplicate-key race without republishing", async () => {
  const { post } = await fixture();
  const key = randomUUID();
  const first = await post(key).expect(202);
  await db.Run.updateOne({ _id: first.body.runId }, { status: "running" });
  vi.spyOn(db.Run.collection, "findOne").mockResolvedValueOnce(null);
  vi.spyOn(db.Run.collection, "findOneAndUpdate").mockRejectedValueOnce(
    new mongo.MongoServerError({ code: 11000, message: "duplicate" }),
  );
  await post(key).expect(202, { runId: first.body.runId, status: "running" });
  expect(publish).toHaveBeenCalledOnce();
});

it("allows five unique manual keys across tasks, including concurrent requests and free replays", async () => {
  const first = await fixture();
  const second = await fixture();
  const key = randomUUID();
  const receipt = await first.post(key).expect(202);
  for (let i = 0; i < 3; i++) await second.post(randomUUID()).expect(202);
  const results = await Promise.all([first.post(randomUUID()), second.post(randomUUID())]);
  expect(results.map(r => r.status).sort()).toEqual([202, 429]);
  expect(Number(results.find(r => r.status === 429)?.headers["retry-after"])).toBeGreaterThan(0);
  await first.post(key).expect(202, receipt.body);
  expect(publish).toHaveBeenCalledTimes(5);
});

it("never sends on a failed insert and safely retries the original request", async () => {
  const { post, task } = await fixture();
  const key = randomUUID();
  vi.spyOn(db.Run.collection, "findOneAndUpdate").mockRejectedValueOnce(new mongo.MongoNetworkError("private"));
  const failed = await post(key).expect(503);
  expect(failed.text).not.toContain("private");
  expect(publish).not.toHaveBeenCalled();
  expect(await db.Run.countDocuments({ taskId: task._id })).toBe(0);
  await post(key).expect(202);
  expect(publish).toHaveBeenCalledOnce();
});

it("bounds a hung send, aborts the transport and leaves the accepted ID discoverable", async () => {
  const { post } = await fixture();
  const key = randomUUID();
  publish.mockImplementationOnce(() => new Promise(() => {}));
  const result = await post(key).timeout({ deadline: 4000 }).expect(202);
  expect(publish.mock.calls[0]?.[1].aborted).toBe(true);
  const receipt = runReceiptSchema.parse(result.body);
  await post(key).expect(202, receipt);
  expect(publish).toHaveBeenCalledOnce();
  expect(await db.Run.exists({ _id: receipt.runId, status: "queued", dispatchAt: { $exists: false } })).toBeTruthy();
});

it("keeps send and acknowledgement failures recoverable without exposing errors", async () => {
  const { post } = await fixture();
  publish.mockRejectedValueOnce(new Error("sensitive transport error"));
  const first = await post(randomUUID()).expect(202);
  vi.spyOn(db.Run.collection, "updateOne").mockRejectedValueOnce(new mongo.MongoNetworkError("private"));
  const second = await post(randomUUID()).expect(202);
  for (const response of [first, second]) {
    const receipt = runReceiptSchema.parse(response.body);
    expect(await db.Run.exists({ _id: receipt.runId, status: "queued", dispatchAt: { $exists: false } })).toBeTruthy();
  }
});

it("exercises the v4 SDK with a local fetch stub and identifier-only event data", async () => {
  const { post } = await fixture();
  const transport = vi.fn<typeof fetch>().mockResolvedValue(Response.json({ status: 200, ids: ["local"] }));
  vi.stubGlobal("fetch", transport);
  publish.mockImplementationOnce(inngestPublisher("local-fixture"));
  const result = await post(randomUUID()).expect(202);
  expect(transport).toHaveBeenCalledOnce();
  const [event] = JSON.parse(String(transport.mock.calls[0]?.[1]?.body));
  expect(event.name).toBe("greatbot/run.requested");
  expect(event.data).toEqual({ runId: result.body.runId });
  expect((await db.Run.findById(result.body.runId))?.dispatchAt).toBeInstanceOf(Date);
});
