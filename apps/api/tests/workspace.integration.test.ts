import { randomUUID } from "node:crypto";
import { apiErrorSchema, currentUserSchema } from "@greatbot/shared";
import { Router } from "express";
import { Types } from "mongoose";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig, type AuthConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { ownedResource, ownedScope, requireOwned } from "../src/lib/ownership.ts";
import { workspaceContext } from "../src/middleware/workspace.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";

const origin = "http://localhost:5173";
const name = `workspace_${randomUUID()}_test`;
let mongo: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let auth: AuthConfig;
let app: ReturnType<typeof createApp>;
let alice: Awaited<ReturnType<typeof signIn>>;
let bob: Awaited<ReturnType<typeof signIn>>;
let taskId: string;
let otherTaskId: string;
let runId: string;
let path: string;

// Only these tests register the fixture routes. Both read and write use the same scoped query.
function fixtureRoutes() {
  const router = Router();
  router.get("/tasks", async (_req, res) => {
    const tasks = await db.Task.find(ownedScope(workspaceContext(res))).select("_id");
    res.json(tasks.map(task => task.id));
  });
  router.all("/tasks/:taskId/runs/:runId", async (req, res) => {
    if (req.method === "OPTIONS") return res.sendStatus(204);
    const context = workspaceContext(res);
    const task = requireOwned(await db.Task.findOne(ownedResource(context, req.params.taskId)));
    const filter = ownedResource(context, req.params.runId, {
      taskId: task.id, agentId: task.agentId.toHexString(),
    });
    const run = requireOwned(req.method === "GET" || req.method === "HEAD"
      ? await db.Run.findOne(filter)
      : await db.Run.findOneAndUpdate(filter, { $inc: { attempt: 1 } }, { returnDocument: "after" }));
    res.json({ id: run.id, attempt: run.attempt });
  });
  return router;
}

const github: typeof fetch = async (url, init) => {
  if (url === "https://github.com/login/oauth/access_token") {
    const code = new URLSearchParams(String(init?.body)).get("code");
    return Response.json({ access_token: "fixture-" + code, scope: "" });
  }
  if (url !== "https://api.github.com/user") throw new Error("Unexpected endpoint");
  const token = new Headers(init?.headers).get("Authorization");
  if (token === "Bearer fixture-alice") return Response.json({ id: 101, login: "Alice" });
  if (token === "Bearer fixture-bob") return Response.json({ id: 202, login: "Bob" });
  throw new Error("Unknown test account");
};

async function signIn(code: "alice" | "bob") {
  const client = request.agent(app);
  const start = await client.get("/api/auth/github").expect(302);
  if (!start.headers.location) throw new Error("Missing GitHub redirect");
  const state = new URL(start.headers.location).searchParams.get("state");
  await client.get("/api/auth/github/callback").query({ state, code })
    .expect(302).expect("Location", origin + "/#/dashboard");
  const me = await client.get("/api/auth/me").expect(200);
  const user = currentUserSchema.parse(me.body);
  return { client, user, headers: { Origin: origin, "X-CSRF-Token": user.csrfToken } };
}

beforeAll(async () => {
  mongo = await startIsolatedServer(name);
  const uri = mongo.getUri(name);
  db = await connectDatabase(uri);
  const settings = loadConfig({
    MONGODB_URI: uri, APP_ORIGIN: origin, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: randomUUID(), ALLOWED_GITHUB_IDS: "101,202",
  });
  if (!settings.auth) throw new Error("Missing test configuration");
  auth = settings.auth;
  app = createApp(settings, github, fixtureRoutes());
  alice = await signIn("alice");
  bob = await signIn("bob");
  const agentId = new Types.ObjectId();
  const ownerId = new Types.ObjectId(alice.user.id);
  const task = { agentId, ownerId, title: "Private", repo: "example/repo", goal: "Group releases" };
  taskId = (await db.Task.create(task)).id;
  otherTaskId = (await db.Task.create({ ...task, title: "Second" })).id;
  runId = (await db.Run.create({
    agentId, ownerId, taskId: new Types.ObjectId(taskId), key: "fixture", trigger: "manual",
    scheduledFor: new Date(), snapshot: { taskVersion: 1, repo: task.repo, goal: task.goal, instructions: "Summarize" },
  })).id;
  path = `/api/tasks/${taskId}/runs/${runId}`;
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
}, 30_000);

it("keeps health public, signed routes separate and workspace requests authenticated", async () => {
  await request(app).get("/api/health").expect(200, { ok: true });
  await request(app).post("/api/inngest").expect(404);
  await request(app).get("/sample.json").expect(404);
  for (const resource of [path, "/api/agents", "/api/runs", "/api/auth/me"]) {
    const response = await request(app).get(resource).expect(401);
    expect(apiErrorSchema.parse(response.body).error.code).toBe("AUTH_REQUIRED");
  }
  await request(app).patch(path).set(alice.headers).expect(401);
});

it("isolates lists and hides inaccessible and mismatched parent records", async () => {
  expect(alice.user.id).not.toBe(bob.user.id);
  expect(alice.user.csrfToken).not.toBe(bob.user.csrfToken);
  const list = await alice.client.get("/api/tasks").expect(200);
  expect(list.body).toEqual(expect.arrayContaining([taskId, otherTaskId]));
  await bob.client.get("/api/tasks").query({ ownerId: alice.user.id }).expect(200, []);
  const foreign = await bob.client.get(path).query({ ownerId: alice.user.id }).expect(404);
  const missing = await alice.client.get(path.replace(runId, new Types.ObjectId().toHexString())).expect(404);
  const mismatch = await alice.client.get(path.replace(taskId, otherTaskId)).expect(404);
  for (const response of [foreign, missing, mismatch]) {
    expect(apiErrorSchema.parse(response.body).error).toEqual({
      code: "NOT_FOUND", message: "Resource not found.", retryable: false, requestId: response.headers["x-request-id"],
    });
  }
  await alice.client.get(path.replace(runId, "invalid")).expect(400);
  await alice.client.get(path.replace(taskId, "invalid")).expect(400);
});

it.each(["post", "put", "patch", "delete"] as const)("checks origin and token for %s", async method => {
  await alice.client[method](path).set("Origin", origin).expect(403);
  await alice.client[method](path).set("X-CSRF-Token", alice.user.csrfToken).expect(403);
  await alice.client[method](path).set({ ...alice.headers, Origin: origin + ".invalid" }).expect(403);
  await alice.client[method](path).set(bob.headers).expect(403);
});

it("scopes writes by owner and parent in MongoDB and allows the legitimate owner", async () => {
  const before = await alice.client.get(path).expect(200).expect("Cache-Control", "no-store");
  expect(before.body).toEqual({ id: runId, attempt: 0 });
  await bob.client.patch(path).set(bob.headers).send({ ownerId: alice.user.id }).expect(404);
  await alice.client.patch(path.replace(taskId, otherTaskId)).set(alice.headers).expect(404);
  await alice.client.patch(path).set(alice.headers).expect(200, { id: runId, attempt: 1 });
  await alice.client.get(path).expect(200, { id: runId, attempt: 1 });
});

it("rechecks invitations on reads, writes and logout and clears revoked logins", async () => {
  const revoked = await signIn("bob");
  const reader = await signIn("bob");
  const signingOut = await signIn("bob");
  const allowed = auth.ALLOWED_GITHUB_IDS;
  auth.ALLOWED_GITHUB_IDS = ["101"];
  try {
    await revoked.client.patch(path).set(revoked.headers).expect(403);
    await revoked.client.get("/api/auth/me").expect(401);
    await reader.client.get("/api/tasks").expect(403);
    await signingOut.client.post("/api/auth/logout").set(signingOut.headers).expect(403);
    await alice.client.get(path).expect(200);
  } finally {
    auth.ALLOWED_GITHUB_IDS = allowed;
  }
});
