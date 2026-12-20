import { expect, it } from "vitest";
import { loadConfig } from "../src/config/env.ts";

const production = {
  NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production", VERCEL_URL: "demo.example",
};

const database = "mongodb+srv://fixture.mongodb.net/greatbot_production";

it("accepts the assigned Vercel domain for a sample with services disabled", () => {
  const settings = loadConfig({ ...production, MONGODB_URI: database + "?retryWrites=true&w=majority" });
  expect(settings.APP_ORIGIN).toBe("https://demo.example");
  expect(settings.AI_ENABLED).toBe(false);
  expect(settings.SCHEDULES_ENABLED).toBe(false);
});

it.each([
  { VERCEL_ENV: "preview", MONGODB_URI: database }, { INNGEST_DEV: "1" },
  { VERCEL_ENV: "preview", GOOGLE_API_KEY: "fixture" },
  { MONGODB_URI: database + "?tls=false" }, { MONGODB_URI: database + "?ssl=false" },
  { MONGODB_URI: database + "?tlsInsecure=true" }, { MONGODB_URI: database + "_test" },
  { MONGODB_URI: "mongodb://localhost/example_test" }, { APP_ORIGIN: "http://demo.example" },
])("rejects mixed production and development settings %#", override => {
  const env = { ...production, ...override };
  expect(() => loadConfig(env)).toThrow();
});

it("requires a fixed HTTPS origin for production OAuth", () => {
  const env = { ...production, GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture",
    SESSION_SECRET: "x".repeat(32), ALLOWED_GITHUB_IDS: "101", MONGODB_URI: database };
  expect(() => loadConfig(env)).toThrow("APP_ORIGIN");
  expect(loadConfig({ ...env, APP_ORIGIN: "https://app.example" }).auth).toBeDefined();
});
