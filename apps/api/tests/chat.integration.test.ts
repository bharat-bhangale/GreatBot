import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import type { Invoke } from "../src/modules/ai/model.ts";
import * as memories from "../src/modules/agents/memories.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";
import { github, origin, signIn } from "./workspace-client.ts";

const name = `chat_${randomUUID()}_test`;
const invoke = vi.fn<Invoke>(async () => ({ items: [{ sourceId: "issue-1", summary: "Issue one." }] }));
const text = "Which updates should I read first?";
let db: Database;
let server: Awaited<ReturnType<typeof startIsolatedServer>>;
let alice: Awaited<ReturnType<typeof signIn>>;
let bob: typeof alice;
let app: ReturnType<typeof createApp>;
beforeAll(async () => {
  server = await startIsolatedServer(name);
  const uri = server.getUri(name);
  db = await connectDatabase(uri);
  app = createApp(loadConfig({
    APP_ORIGIN: origin, MONGODB_URI: uri, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101,202", ALLOWED_REPOS: "example/repo",
    AI_ENABLED: "true", GOOGLE_API_KEY: "fixture-only", AI_ELIGIBILITY_CONFIRMED: "true",
  }), github, undefined, undefined, invoke);
  alice = await signIn(app, "alice");
  bob = await signIn(app, "bob");
}, 120_000);
afterAll(async () => {
  await disconnectDatabase();
  await server?.stop();
}, 30_000);

async function fixture(user: typeof alice) {
  const ownerId = user.user.id;
  const agent = await db.Agent.create({ ownerId, name: "Scout", instructions: "Private" });
  const url = "/api/agents/" + agent.id + "/messages";
  const post = (requestKey = randomUUID()) => user.client.post(url).set(user.headers).send({ text, requestKey });
  const report = async () => db.Run.create({
    ownerId, agentId: agent._id, taskId: new Types.ObjectId(), status: "succeeded", trigger: "manual",
    key: randomUUID(), scheduledFor: new Date(), finishedAt: new Date(),
    snapshot: { taskVersion: 1, repo: "example/repo", instructions: "Private", goal: "Private" },
    report: { mode: "fixture", markdown: "Private", windowEnd: new Date(),
      sources: [{ id: "issue-1", url: "https://github.com/example/repo/issues/1", timestamp: new Date().toISOString() }] },
  });
  return { agent, url, post, report };
}

it("uses only the owned report, deduplicates requests, expires history and never calls tools", async () => {
  const { agent, url, post, report } = await fixture(alice);
  await post().expect(409);
  await bob.client.get(url).expect(404);
  await bob.client.post(url).set(bob.headers).send({ text, requestKey: randomUUID() }).expect(404);
  await alice.client.post(url).set(alice.headers).send({ text: "private", requestKey: randomUUID() }).expect(400);
  expect(invoke).not.toHaveBeenCalled();
  await report();
  const key = randomUUID();
  const network = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected request"));
  try {
    const attempts = await Promise.all([post(key), post(key)]);
    expect(attempts.some(r => r.status === 201)).toBe(true);
    expect(attempts.every(r => [201, 409].includes(r.status))).toBe(true);
    const saved = await post(key).expect(201);
    expect(invoke).toHaveBeenCalledOnce();
    expect(invoke.mock.calls[0]![0].input).not.toMatch(/Private|github.com|fixture-only/);
    expect(saved.body.items[1].sources[0].url).toBe("https://github.com/example/repo/issues/1");
    expect(network).not.toHaveBeenCalled();
    const fresh = await signIn(app, "alice");
    await fresh.client.get(url).expect(200, { items: saved.body.items, nextCursor: null });
    expect(await db.Exchange.countDocuments({ agentId: agent.id })).toBe(1);
    await db.Exchange.updateOne({ agentId: agent.id }, { expiresAt: new Date(0) });
    await fresh.client.get(url).expect(200, { items: [], nextCursor: null });
  } finally {
    network.mockRestore();
  }
});

it("keeps failed replies out of history, skips unsafe citations and limits recent context and usage", async () => {
  const { url, post, report } = await fixture(bob);
  await report();
  const key = randomUUID();
  invoke.mockResolvedValueOnce({ items: [{ sourceId: "issue-2", summary: "Unknown" }] });
  await post(key).expect(503);
  await bob.client.get(url).expect(200, { items: [], nextCursor: null });
  for (let n = 0; n < 5; n++) await post(n === 0 ? key : randomUUID()).expect(201);
  const context = invoke.mock.calls.at(-1)![0].input;
  expect(JSON.parse(context).history).toHaveLength(6);
  expect(context.length).toBeLessThanOrEqual(12000);
  const count = invoke.mock.calls.length;
  await post().expect(429);
  expect(invoke).toHaveBeenCalledTimes(count);
});

it("blocks a disable during chat preparation before any model call", async () => {
  const { agent, post, report } = await fixture(alice);
  await report();
  const before = invoke.mock.calls.length;
  const preferences = vi.spyOn(memories, "currentPreferences").mockImplementationOnce(async () => {
    await agent.updateOne({ enabled: false });
    return [];
  });
  try {
    await post().expect(409);
    expect(invoke).toHaveBeenCalledTimes(before);
    expect(await db.Exchange.countDocuments({ agentId: agent.id })).toBe(0);
  } finally {
    preferences.mockRestore();
  }
});

it("discards an in-flight reply after logout", async () => {
  const session = await signIn(app, "alice");
  const { agent, post, report } = await fixture(session);
  await report();
  invoke.mockImplementationOnce(async () => {
    await session.client.post("/api/auth/logout").set(session.headers).expect(204);
    return { items: [{ sourceId: "report", summary: "Discard this." }] };
  });
  await post().expect(403);
  expect(await db.Exchange.countDocuments({ agentId: agent.id })).toBe(0);
});

it("does not send a report from a removed repository", async () => {
  const { post, report } = await fixture(alice);
  const run = await report();
  await run.updateOne({ "snapshot.repo": "removed/repo" });
  const before = invoke.mock.calls.length;
  await post().expect(409);
  expect(invoke).toHaveBeenCalledTimes(before);
});
