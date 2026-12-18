import { createHmac, randomBytes, randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig, type Config } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { executeAttempt } from "../src/modules/runs/execute.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";

const name = `worker_${randomUUID()}_test`;
const key = randomBytes(32).toString("hex");
let server: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let config: Config;

beforeAll(async () => {
  server = await startIsolatedServer(name);
  const uri = server.getUri(name);
  db = await connectDatabase(uri);
  config = loadConfig({
    NODE_ENV: "production", APP_ORIGIN: "https://demo.example", MONGODB_URI: uri,
    GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture", SESSION_SECRET: randomUUID(),
    ALLOWED_GITHUB_IDS: "101", ALLOWED_REPOS: "example/repo", INNGEST_SIGNING_KEY: "signkey-test-" + key,
  });
  await db.User.create({ githubId: "101", displayName: "Test", lastLoginAt: new Date() });
}, 120_000);
afterAll(async () => {
  await disconnectDatabase();
  await server?.stop();
}, 30_000);

async function fixture() {
  const ownerId = (await db.User.findOne().orFail())._id;
  const agent = await db.Agent.create({ ownerId, name: "Test", instructions: "Private fixture" });
  const task = await db.Task.create({
    ownerId, agentId: agent._id, title: "Test", repo: "example/repo", goal: "Private goal",
  });
  return db.Run.create({
    ownerId, taskId: task._id, agentId: agent._id, trigger: "manual", key: randomUUID(), scheduledFor: new Date(),
    snapshot: { taskVersion: 1, repo: task.repo, goal: task.goal, instructions: agent.instructions },
  });
}

it("verifies signed production HTTP delivery independently of browser sessions and safely replays", async () => {
  const run = await fixture();
  const app = createApp(config);
  // Lexically ordered keys give canonical JSON for this fixed envelope.
  const event = { data: { runId: run.id }, name: "greatbot/run.requested" };
  const body = { ctx: { run_id: "local" }, event, events: [event], steps: {}, version: 1 };
  const post = () => request(app).post("/api/inngest?fnId=greatbot-execute&stepId=step").send(body);
  expect([401, 403]).toContain((await post()).status);
  expect((await db.Run.findById(run.id))?.attempt).toBe(0);
  for (let i = 0; i < 2; i++) {
    const time = String(Math.floor(Date.now() / 1000));
    const digest = createHmac("sha256", key).update(JSON.stringify(body)).update(time).digest("hex");
    const result = await post().set("X-Inngest-Signature", `t=${time}&s=${digest}`);
    expect([200, 206]).toContain(result.status);
    expect(result.text).not.toMatch(/Private|example\/repo|claimId/);
  }
  expect(await db.Run.findById(run.id)).toMatchObject({
    attempt: 1, status: "succeeded", report: { mode: "fixture" },
  });
});

it("claims only once and rejects a stale completion", async () => {
  const run = await fixture();
  const runner = vi.fn(async () => {
    const current = await db.Run.findById(run.id).orFail();
    expect(current.leaseUntil!.getTime() - current.startedAt!.getTime()).toBe(120_000);
    await db.Run.updateOne({ _id: run.id }, { claimId: randomUUID() });
    return "Stale result";
  });
  const results = await Promise.all([executeAttempt(db, config, run.id, runner), executeAttempt(db, config, run.id, runner)]);
  expect(results.map(r => r.status).sort()).toEqual(["ignored", "stale"]);
  expect(runner).toHaveBeenCalledOnce();
  expect((await db.Run.findById(run.id))?.report).toBeUndefined();
});

it("cancels revoked owners, disabled profiles and removed repositories before execution", async () => {
  const runner = vi.fn(async () => "Unexpected");
  const revoked = await fixture();
  const removed = await fixture();
  const disabled = await fixture();
  await db.Agent.updateOne({ _id: disabled.agentId }, { enabled: false });
  expect(await executeAttempt(db, { ...config, auth: undefined }, revoked.id, runner)).toEqual({ status: "cancelled" });
  expect(await executeAttempt(db, { ...config, ALLOWED_REPOS: [] }, removed.id, runner)).toEqual({ status: "cancelled" });
  expect(await executeAttempt(db, config, disabled.id, runner)).toEqual({ status: "cancelled" });
  expect(runner).not.toHaveBeenCalled();
});

it("aborts hung work at the deadline and stores only a safe code", async () => {
  const run = await fixture();
  const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementationOnce(ms => {
    expect(ms).toBe(90_000);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 20);
    return controller.signal;
  });
  try {
    await executeAttempt(db, config, run.id, () => new Promise(() => {}));
    expect(await db.Run.findById(run.id)).toMatchObject({ status: "failed", errorCode: "DEADLINE" });
  } finally {
    timeout.mockRestore();
  }
});
