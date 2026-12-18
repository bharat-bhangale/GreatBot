import { randomUUID } from "node:crypto";
import { agentSchema, taskPageSchema, taskSchema, type CreateTask } from "@greatbot/shared";
import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";
import { github, origin, signIn } from "./workspace-client.ts";

const path = "/api/tasks";
const name = `tasks_${randomUUID()}_test`;
const provider = vi.fn(github);
let mongo: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let app: ReturnType<typeof createApp>;
let alice: Awaited<ReturnType<typeof signIn>>;
let bob: typeof alice;
let input: CreateTask;

async function addAgent(owner: typeof alice) {
  const response = await owner.client.post("/api/agents").set(owner.headers)
    .send({ name: "Scout", instructions: "Group releases." }).expect(201);
  return agentSchema.parse(response.body).id;
}

async function create(task = input) {
  const response = await alice.client.post(path).set(alice.headers).send(task).expect(201);
  return taskSchema.parse(response.body);
}

beforeAll(async () => {
  mongo = await startIsolatedServer(name);
  const uri = mongo.getUri(name);
  db = await connectDatabase(uri);
  app = createApp(loadConfig({
    APP_ORIGIN: origin, MONGODB_URI: uri, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101,202", ALLOWED_REPOS: "example/repo,example/releases",
    SCHEDULES_ENABLED: "true", INNGEST_EVENT_KEY: "fixture", INNGEST_SIGNING_KEY: "fixture",
  }), provider, undefined, vi.fn());
  alice = await signIn(app, "alice");
  bob = await signIn(app, "bob");
  input = { agentId: await addAgent(alice), title: "Digest", repo: "example/repo", goal: "List changes." };
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
}, 30_000);

it("saves a trimmed assignment, edits it and reloads in a fresh session without executing", async () => {
  const fresh = await signIn(app, "alice");
  provider.mockClear();
  const network = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Unexpected network call"));
  try {
    const saved = await create({ ...input, title: " Digest ", goal: " List changes. " });
    expect(saved).toEqual({ ...input, id: saved.id, version: 1, schedule: { enabled: false, nextRunAt: null } });
    const url = path + "/" + saved.id;
    await fresh.client.get(url).expect(200, saved);
    const edited = { ...saved, title: "Weekly", repo: "example/releases", version: 2 };
    await fresh.client.patch(url).set(fresh.headers)
      .send({ title: "Weekly", version: 1, repo: "example/releases" }).expect(200, edited);
    await alice.client.get(url).expect(200, edited);
    expect(await db.Run.countDocuments()).toBe(0);
    expect(await db.Event.countDocuments()).toBe(0);
    expect(provider).not.toHaveBeenCalled();
    expect(network).not.toHaveBeenCalled();
  } finally {
    network.mockRestore();
  }
});

it("checks sessions, CSRF, exact repository approvals, lengths and forbidden fields", async () => {
  await request(app).get(path).expect(401);
  await alice.client.post(path).send(input).expect(403);
  const task = await create();
  const url = path + "/" + task.id;
  await alice.client.patch(url).set(bob.headers).send({ title: "Fake", version: 1 }).expect(403);
  for (const invalid of [
    { title: " " }, { title: "a".repeat(101) }, { goal: "" }, { goal: "a".repeat(401) },
    { repo: "example/repo-fork" }, { repo: "Example/repo" }, { ownerId: bob.user.id }, { schedule: { enabled: true } },
  ]) {
    await alice.client.post(path).set(alice.headers).send({ ...input, ...invalid }).expect(400);
    await alice.client.patch(url).set(alice.headers).send({ version: 1, ...invalid }).expect(400);
  }
  await alice.client.post(path).set(alice.headers).send({ ...input, version: 3 }).expect(400);
  await alice.client.patch(url).set(alice.headers).send({ title: "No version" }).expect(400);
  await alice.client.patch(url).set(alice.headers).send({ version: 1, agentId: input.agentId }).expect(400);
  await alice.client.get(url).expect(200, task);
});

it("hides foreign resources and rejects disabled agents on both create and edit", async () => {
  const foreignId = await addAgent(bob);
  await alice.client.post(path).set(alice.headers).send({ ...input, agentId: foreignId }).expect(404);
  await alice.client.get(path).query({ agentId: foreignId }).expect(404);
  const agentId = await addAgent(alice);
  const task = await create({ ...input, agentId });
  const url = path + "/" + task.id;
  await bob.client.get(url).expect(404);
  await bob.client.patch(url).set(bob.headers).send({ title: "Foreign", version: 1 }).expect(404);
  await bob.client.get(path).expect(200, { items: [], nextCursor: null });
  await alice.client.patch("/api/agents/" + agentId).set(alice.headers).send({ enabled: false }).expect(200);
  const blocked = await alice.client.post(path).set(alice.headers).send({ ...input, agentId }).expect(409);
  expect(blocked.body.error.code).toBe("AGENT_DISABLED");
  await alice.client.patch(url).set(alice.headers).send({ title: "Blocked", version: 1 }).expect(409);
  await alice.client.get(url).expect(200, task);
});

it("commits one concurrent edit and rejects stale retries without overwriting it", async () => {
  const task = await create();
  const url = path + "/" + task.id;
  const edit = (goal: string) => alice.client.patch(url).set(alice.headers).send({ version: 1, goal });
  const results = await Promise.all([edit("One"), edit("Two")]);
  expect(results.map(result => result.status).sort()).toEqual([200, 409]);
  const winner = taskSchema.parse(results.find(result => result.status === 200)?.body);
  expect(winner.version).toBe(2);
  const stale = await edit("Stale").expect(409);
  expect(stale.body.error.code).toBe("VERSION_CONFLICT");
  await alice.client.get(url).expect(200, winner);
});

it("guards daily edits, pauses on disable, resumes explicitly and allows paused manual runs", async () => {
  const agentId = await addAgent(alice);
  const task = await create({ ...input, agentId });
  const url = path + "/" + task.id;
  const daily = { version: 1, enabled: true, time: "09:00", timeZone: "Asia/Kolkata" };
  const patch = (body: object) => alice.client.patch(url + "/schedule").set(alice.headers).send(body);
  await bob.client.patch(url + "/schedule").set(bob.headers).send(daily).expect(404);
  await patch({ ...daily, timeZone: "Invalid/Zone" }).expect(400);
  const result = await patch(daily).expect(200);
  expect(taskSchema.parse(result.body).schedule.nextRunAt).toMatch(/T03:30:00.000Z$/);
  await patch(daily).expect(409);
  const pause = await patch({ version: 2, enabled: false }).expect(200);
  expect(pause.body.schedule.nextRunAt).toBeNull();
  await alice.client.post(url + "/runs").set(alice.headers).set("Idempotency-Key", randomUUID()).send({}).expect(202);
  await patch({ ...daily, version: 3 }).expect(200);
  const toggle = (enabled: boolean) => alice.client.patch("/api/agents/" + agentId).set(alice.headers).send({ enabled });
  await toggle(false).expect(200);
  await patch({ ...daily, version: 5 }).expect(409);
  await toggle(true).expect(200);
  expect((await alice.client.get(url)).body.schedule.enabled).toBe(false);
  expect((await db.Task.findById(task.id))?.schedule?.slot).toBeUndefined();
});

it("filters and paginates the owner's assignments without leaking other tasks", async () => {
  const agentId = await addAgent(alice);
  const first = await create({ ...input, agentId });
  const second = await create({ ...input, agentId, title: "Second" });
  const page = taskPageSchema.parse((await alice.client.get(path).query({ agentId, limit: 1 }).expect(200)).body);
  expect(page.items).toEqual([second]);
  const next = await alice.client.get(path).query({ agentId, cursor: page.nextCursor }).expect(200);
  expect(next.body).toEqual({ items: [first], nextCursor: null });
  await alice.client.get(path).query({ agentId: "bad" }).expect(400);
  await alice.client.get(path).query({ cursor: "bad" }).expect(400);
});
