import { expect, it } from "vitest";
import { loadConfig } from "../src/config/env.ts";

it("defaults to a local, key-free process and ignores unrelated settings", () => {
  expect(loadConfig({ UNRELATED_SECRET: "fixture-only" })).toEqual({
    APP_ORIGIN: "http://localhost:5173",
    PORT: 3000,
    AI_ENABLED: false,
    SCHEDULES_ENABLED: false,
  });
});

it("parses explicit false and a port override without enabling services", () => {
  expect(loadConfig({
    APP_ORIGIN: "https://greatbot.example/",
    PORT: "3001",
    AI_ENABLED: "false",
    SCHEDULES_ENABLED: "false",
  })).toMatchObject({
    APP_ORIGIN: "https://greatbot.example",
    PORT: 3001,
    AI_ENABLED: false,
    SCHEDULES_ENABLED: false,
  });
});

it.each(["", "localhost:5173", "https://", "ftp://example.com", "https://user:pass@example.com",
  "https://example.com/path", "https://example.com?key=unsafe", "https://example.com#fragment",
  "http://localhost:70000"])("rejects invalid APP_ORIGIN %j", APP_ORIGIN => {
  expect(() => loadConfig({ APP_ORIGIN })).toThrow("APP_ORIGIN");
});

it("requires an explicit HTTPS origin in production", () => {
  const env = { NODE_ENV: "production" };
  expect(() => loadConfig(env)).toThrow("APP_ORIGIN");
  expect(() => loadConfig({ ...env, APP_ORIGIN: "http://localhost" })).toThrow("HTTPS");
  expect(loadConfig({ ...env, APP_ORIGIN: "https://greatbot.example" }).PORT).toBe(3000);
});

it.each(["mongodb://127.0.0.1:27017/greatbot_dev", "mongodb+srv://cluster.example/greatbot?retryWrites=true"])(
  "accepts a named MongoDB database at %s",
  MONGODB_URI => {
    expect(loadConfig({ MONGODB_URI }).MONGODB_URI).toBe(MONGODB_URI);
  },
);

it.each(["", "https://example.org/db", "mongodb://localhost:27017/", "mongodb+srv://cluster.example"])(
  "rejects invalid or unnamed MongoDB configuration %j",
  MONGODB_URI => {
    expect(() => loadConfig({ MONGODB_URI })).toThrow("MONGODB_URI");
  },
);

it.each(["", "0", "65536", "3e3", "-1", "1.5", "3000junk"])("rejects PORT %j", PORT => {
  expect(() => loadConfig({ PORT })).toThrow("PORT");
});

it.each(["", "FALSE", "True", "0", "1", "yes", " false "])("rejects ambiguous flag %j", value => {
  for (const key of ["AI_ENABLED", "SCHEDULES_ENABLED"]) {
    expect(() => loadConfig({ [key]: value })).toThrow(key);
  }
});

it("requires only the AI key when AI alone is enabled", () => {
  const env = { AI_ENABLED: "true" };
  expect(() => loadConfig(env)).toThrow("GOOGLE_API_KEY");
  expect(() => loadConfig({ ...env, GOOGLE_API_KEY: "  " })).toThrow("GOOGLE_API_KEY");
  expect(loadConfig({ ...env, GOOGLE_API_KEY: "fixture" }).AI_ENABLED).toBe(true);
});

it("requires both scheduling keys only when schedules are enabled", () => {
  const env = { SCHEDULES_ENABLED: "true" };
  expect(() => loadConfig({ ...env, INNGEST_EVENT_KEY: "fixture" })).toThrow("INNGEST_SIGNING_KEY");
  expect(() => loadConfig({ ...env, INNGEST_SIGNING_KEY: "fixture" })).toThrow("INNGEST_EVENT_KEY");
  expect(loadConfig({
    ...env,
    INNGEST_EVENT_KEY: "fixture",
    INNGEST_SIGNING_KEY: "fixture",
  }).SCHEDULES_ENABLED).toBe(true);
});
