import {
  agentSchema, apiErrorSchema, createAgentSchema, objectIdSchema, runStatusSchema,
  taskSchema, taskWriteSchemas, timeZoneSchema, updateAgentSchema, updateScheduleSchema,
  type CreateAgent, type CreateTask,
} from "@greatbot/shared";
import { expect, it } from "vitest";
import { loadConfig } from "../src/config/env.ts";

const id = "694000000000000000000002";
const agent: CreateAgent = { name: "Scout", instructions: "Group releases." };
const repo = "langchain-ai/langchainjs";
const task: CreateTask = { agentId: id, title: "Digest", goal: "List changes.", repo };
const config = loadConfig({ ALLOWED_REPOS: repo + ",example/repo.js" });
const tasks = taskWriteSchemas(config.ALLOWED_REPOS ?? []);

it.each([" Scout ", "नमस्ते", "a".repeat(60)])("trims valid agent name %j", name => {
  expect(createAgentSchema.parse({ ...agent, name }).name).toBe(name.trim());
});

it.each(["", " \t\n", "a".repeat(61), 123, null])("rejects invalid name %j", name => {
  expect(createAgentSchema.safeParse({ ...agent, name }).success).toBe(false);
  expect(updateAgentSchema.safeParse({ name }).success).toBe(false);
});

it.each(["", "0".repeat(23), "0".repeat(25), "g".repeat(24), id + " ", { $ne: null }, 123])(
  "rejects malformed IDs %j", agentId => {
    expect(objectIdSchema.safeParse(agentId).success).toBe(false);
    expect(tasks.create.safeParse({ ...task, agentId }).success).toBe(false);
  },
);

it("enforces trimmed string boundaries and explicit, versioned edits", () => {
  for (const [schema, input, key, max] of [
    [createAgentSchema, agent, "instructions", 800],
    [tasks.create, task, "title", 100],
    [tasks.create, task, "goal", 400],
  ] as const) {
    expect(schema.safeParse({ ...input, [key]: "x".repeat(max) }).success).toBe(true);
    expect(schema.safeParse({ ...input, [key]: "x".repeat(max + 1) }).success).toBe(false);
    expect(schema.safeParse({ ...input, [key]: "  " }).success).toBe(false);
  }
  expect(updateAgentSchema.parse({ enabled: false })).toEqual({ enabled: false });
  expect(updateAgentSchema.safeParse({}).success).toBe(false);
  expect(tasks.update.parse({ version: 2, title: " New " })).toEqual({ version: 2, title: "New" });
  for (const input of [{ version: 1 }, { title: "New" }, { version: 1.5, title: "New" }]) {
    expect(tasks.update.safeParse(input).success).toBe(false);
  }
});

const daily = { version: 1, enabled: true, time: "09:05", timeZone: "Asia/Kolkata" };
it.each(["ownerId", "status", "$set", "$where", "schedule.enabled", "unknown", "__proto__"])(
  "rejects extra field %s on every write", key => {
    const extra = { [key]: "injected" };
    expect(createAgentSchema.safeParse({ ...agent, ...extra }).success).toBe(false);
    expect(updateAgentSchema.safeParse({ ...agent, ...extra }).success).toBe(false);
    expect(tasks.create.safeParse({ ...task, ...extra }).success).toBe(false);
    expect(tasks.update.safeParse({ version: 1, goal: "Test", ...extra }).success).toBe(false);
    expect(updateScheduleSchema.safeParse({ ...daily, ...extra }).success).toBe(false);
  },
);

it("keeps server fields out of writes and private fields out of resource DTOs", () => {
  const profile = { id, ...agent, enabled: true, tools: ["github.read"] };
  const resource = { id, ...task, version: 1, schedule: { enabled: false, nextRunAt: null } };
  expect(agentSchema.parse(profile)).toEqual(profile);
  expect(taskSchema.parse(resource)).toEqual(resource);
  expect(agentSchema.safeParse({ ...profile, ownerId: id }).success).toBe(false);
  expect(taskSchema.safeParse({ ...resource, ownerId: id }).success).toBe(false);
  expect(createAgentSchema.safeParse({ ...agent, enabled: true }).success).toBe(false);
  expect(updateAgentSchema.safeParse({ ...agent, tools: [] }).success).toBe(false);
  expect(tasks.create.safeParse({ ...task, version: 1 }).success).toBe(false);
  expect(tasks.update.safeParse({ version: 1, title: "New", agentId: id }).success).toBe(false);
  expect(updateScheduleSchema.safeParse({ ...daily, nextRunAt: null }).success).toBe(false);
});

it.each(["https://github.com/a/b", "a/b/c", "a/..", "a//b", "a/b?x", "a/b#x", "a/b%2Fc",
  "-bad/repo", "a--b/c", "A/b", " a/b", "a/b ", "*/*", "a/", ""])(
  "refuses invalid repository syntax even if configured %j", repo => {
    expect(() => loadConfig({ ALLOWED_REPOS: repo })).toThrow("ALLOWED_REPOS");
    expect(taskWriteSchemas([repo]).create.safeParse({ ...task, repo }).success).toBe(false);
  },
);

it("requires an exact repository match and denies an empty approval list", () => {
  expect(tasks.create.parse(task)).toEqual(task);
  expect(tasks.update.parse({ version: 1, repo: "example/repo.js" }).repo).toBe("example/repo.js");
  expect(tasks.create.safeParse({ ...task, repo: repo + "-other" }).success).toBe(false);
  expect(tasks.update.safeParse({ version: 1, repo: "example/repo" }).success).toBe(false);
  expect(taskWriteSchemas([]).create.safeParse(task).success).toBe(false);
});

it.each(["", "Mars/Olympus", "+05:30", "UTC+5", "Asia/Kolkata ", "PST", "IST"])("rejects zone %j", timeZone => {
  expect(updateScheduleSchema.safeParse({ ...daily, timeZone }).success).toBe(false);
});

it("accepts named zones, five-minute boundaries and an explicit pause", () => {
  for (const zone of ["Asia/Kolkata", "America/New_York", "UTC"]) expect(timeZoneSchema.parse(zone)).toBe(zone);
  expect(updateScheduleSchema.parse(daily)).toEqual(daily);
  expect(updateScheduleSchema.safeParse({ version: 2, enabled: false }).success).toBe(true);
  for (const time of ["09:03", "24:00", "9:00"]) {
    expect(updateScheduleSchema.safeParse({ ...daily, time }).success).toBe(false);
  }
});

it("has exactly seven run states", () => {
  expect(runStatusSchema.options).toEqual([
    "queued", "running", "retry_wait", "succeeded", "partial", "failed", "cancelled",
  ]);
});

it.each(["pending", "canceled", "complete", "RUNNING", "", null])("rejects state %j", state => {
  expect(runStatusSchema.safeParse(state).success).toBe(false);
});

it("rejects internal details in an API error", () => {
  const error = { code: "RATE_LIMITED", message: "Daily demo limit reached.", retryable: false, requestId: "req_demo_01" };
  expect(apiErrorSchema.parse({ error })).toEqual({ error });
  expect(apiErrorSchema.safeParse({ error: { ...error, stack: "private" } }).success).toBe(false);
});
