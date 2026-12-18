import { expect, it } from "vitest";
import { loadConfig } from "../src/config/env.ts";
import { deploymentHost } from "../src/site.ts";

const production = {
  NODE_ENV: "production", RENDER: "true", PORT: "10000", APP_ORIGIN: "https://demo.example",
};

it("isolates local preview and accepts a production Render configuration with features off", () => {
  expect(deploymentHost(loadConfig({}), {})).toBe("127.0.0.1");
  const settings = loadConfig({ ...production, MONGODB_URI: "mongodb+srv://fixture.example/greatbot_production" });
  expect(deploymentHost(settings, production)).toBe("0.0.0.0");
  expect(settings.AI_ENABLED).toBe(false);
  expect(settings.SCHEDULES_ENABLED).toBe(false);
});

it.each([
  { RENDER: "false" }, { NODE_ENV: "development" }, { INNGEST_DEV: "1" }, { PORT: undefined },
  { MONGODB_URI: "mongodb://localhost/example_test" },
])("rejects mixed production and development settings %#", override => {
  const env = { ...production, ...override };
  expect(() => deploymentHost(loadConfig(env), env)).toThrow(/Render/);
});
