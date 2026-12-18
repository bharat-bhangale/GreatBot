import { randomUUID } from "node:crypto";
import { agentPageSchema, agentSchema } from "@greatbot/shared";
import { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";
import { github, origin, signIn } from "./workspace-client.ts";

const path = "/api/agents";
const name = `agents_${randomUUID()}_test`;
let mongo: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let app: ReturnType<typeof createApp>;
let alice: Awaited<ReturnType<typeof signIn>>;
let bob: typeof alice;

beforeAll(async () => {
  mongo = await startIsolatedServer(name);
  const uri = mongo.getUri(name);
  db = await connectDatabase(uri);
  app = createApp(loadConfig({
    APP_ORIGIN: origin, MONGODB_URI: uri, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101,202",
  }), github);
  alice = await signIn(app, "alice");
  bob = await signIn(app, "bob");
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
}, 30_000);

async function create(name: string, instructions: string) {
  const response = await alice.client.post(path).set(alice.headers).send({ name, instructions }).expect(201);
  return agentSchema.parse(response.body);
}

it("guards preferences by owner and agent, including the last available slot", async () => {
  const first = await create("Prefs", "Group releases.");
  const second = await create("Other", "List issues.");
  const endpoint = (id: string) => path + "/" + id + "/memories";
  const base = endpoint(first.id);
  const post = (text: string) => alice.client.post(base).set(alice.headers).send({ text });
  await post(" ").expect(400);
  await post("a".repeat(201)).expect(400);
  const saved = await post("  Use short bullets. ").expect(201);
  expect(saved.body.text).toBe("Use short bullets.");
  const fresh = await signIn(app, "alice");
  await fresh.client.get(base).expect(200, { items: [saved.body], nextCursor: null });
  await alice.client.get(endpoint(second.id)).expect(200, { items: [], nextCursor: null });
  await bob.client.get(base).expect(404);
  await bob.client.post(base).set(bob.headers).send({ text: "Other" }).expect(404);
  await bob.client.delete(base + "/" + saved.body.id).set(bob.headers).expect(404);
  await alice.client.delete(endpoint(second.id) + "/" + saved.body.id).set(alice.headers).expect(404);
  for (let i = 0; i < 3; i++) await post("Local " + i).expect(201);
  const [a, b] = await Promise.all([post("One"), post("Two")]);
  expect([a.status, b.status].sort()).toEqual([201, 409]);
  expect((await alice.client.get(base)).body.items).toHaveLength(5);
  await alice.client.delete(base + "/" + saved.body.id).set(alice.headers).expect(204);
  expect((await alice.client.get(base)).body.items).toHaveLength(4);
});

it("persists separate profiles across sessions and edits only the selected profile", async () => {
  const scout = await create(" Release Scout ", " List public releases. ");
  const triage = await create("Issue Triage", "Group public issues by label.");
  expect(scout).toMatchObject({
    name: "Release Scout", instructions: "List public releases.", enabled: true, tools: ["github.read"],
  });
  expect(triage.id).not.toBe(scout.id);
  const fresh = await signIn(app, "alice");
  const page = agentPageSchema.parse((await fresh.client.get(path).expect(200)).body);
  expect(page.items).toEqual(expect.arrayContaining([scout, triage]));
  const edit = { ...scout, instructions: "Highlight breaking changes." };
  await fresh.client.patch(path + "/" + scout.id).set(fresh.headers)
    .send({ instructions: edit.instructions }).expect(200, edit);
  await alice.client.get(path + "/" + scout.id).expect(200, edit);
  await alice.client.get(path + "/" + triage.id).expect(200, triage);
});

it("enforces the session, write guard, owner scope and server-only tool policy", async () => {
  const agent = await create("Private", "Summarize public release notes.");
  const url = path + "/" + agent.id;
  await request(app).get(path).expect(401);
  await alice.client.post(path).send({}).expect(403);
  await alice.client.patch(url).set(bob.headers).send({ enabled: false }).expect(403);
  await bob.client.get(path).expect(200, { items: [], nextCursor: null });
  await bob.client.get(url).expect(404);
  await bob.client.patch(url).set(bob.headers).send({ enabled: false }).expect(404);
  await alice.client.get(path + "/invalid").expect(400);
  for (const invalid of [{ tools: ["github.read"] }, { tools: ["github.write"] }, { ownerId: bob.user.id },
    { name: " " }, { name: "a".repeat(61) }, { instructions: "" }, { instructions: "a".repeat(801) }]) {
    await alice.client.post(path).set(alice.headers).send({ name: "Test", instructions: "Read", ...invalid }).expect(400);
    await alice.client.patch(url).set(alice.headers).send(invalid).expect(400);
  }
  await alice.client.get(url).expect(200, agent);
});

it("pauses only active owned schedules once and never resumes them on re-enable", async () => {
  const agent = await create("Daily", "Group releases.");
  const url = path + "/" + agent.id;
  const task = {
    ownerId: new Types.ObjectId(alice.user.id), agentId: new Types.ObjectId(agent.id),
    title: "Digest", goal: "List changes.", repo: "example/repo",
    schedule: { enabled: true, time: "09:00", timeZone: "Asia/Kolkata", nextRunAt: new Date() },
  };
  const owned = await db.Task.create(task);
  const other = await db.Task.create({ ...task, agentId: new Types.ObjectId() });
  const foreign = await db.Task.create({ ...task, ownerId: new Types.ObjectId(bob.user.id) });
  for (const enabled of [false, false, true]) {
    await alice.client.patch(url).set(alice.headers).send({ enabled }).expect(200, { ...agent, enabled });
    await alice.client.get(url).expect(200, { ...agent, enabled });
    expect(await db.Task.findById(owned._id)).toMatchObject({
      version: 2, schedule: { ...task.schedule, enabled: false, nextRunAt: null },
    });
  }
  for (const record of [other, foreign]) {
    expect(await db.Task.findById(record._id)).toMatchObject({ version: 1, schedule: task.schedule });
  }
});

it("paginates by creation time and ID and rejects malformed list queries", async () => {
  const indexes = await db.Agent.listIndexes();
  expect(indexes).toContainEqual(expect.objectContaining({ key: { ownerId: 1, enabled: 1 } }));
  expect(indexes).toContainEqual(expect.objectContaining({ key: { ownerId: 1, createdAt: -1, _id: -1 } }));
  await create("First", "List releases.");
  await create("Second", "Group issues.");
  const first = agentPageSchema.parse((await alice.client.get(path).query({ limit: 1 }).expect(200)).body);
  expect(first.nextCursor).toBeTruthy();
  const next = agentPageSchema.parse((await alice.client.get(path).query({ limit: 1, cursor: first.nextCursor }).expect(200)).body);
  expect(next.items).toHaveLength(1);
  expect(next.items[0]?.id).not.toBe(first.items[0]?.id);
  for (const invalid of [{ limit: 51 }, { cursor: "bad" }, { ownerId: alice.user.id }]) {
    await alice.client.get(path).query(invalid).expect(400);
  }
});
