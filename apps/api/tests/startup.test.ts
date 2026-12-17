import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer, type Server } from "node:http";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, it } from "vitest";
import app from "../src/app.ts";

const listener = fileURLToPath(new URL("../src/dev.ts", import.meta.url));

function startWith(env: NodeJS.ProcessEnv) {
  return promisify(execFile)(process.execPath, ["--conditions=development", listener], {
    env: {
      ...process.env, MONGODB_URI: undefined, GITHUB_CLIENT_ID: undefined, GITHUB_CLIENT_SECRET: undefined,
      SESSION_SECRET: undefined, ALLOWED_GITHUB_IDS: undefined, ...env,
    },
    timeout: 4000,
  });
}

async function listenOnFreePort(server: Server, host = "127.0.0.1") {
  server.listen(0, host);
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");
  return address.port;
}

it("serves the exported app on a caller-selected port and rejects unknown routes", async () => {
  await using server = createServer(app);
  const port = await listenOnFreePort(server);
  const response = await fetch(`http://127.0.0.1:${port}/unregistered`);
  expect(response.status).toBe(404);
  expect(response.headers.has("x-powered-by")).toBe(false);
});

it("returns only process liveness, independent of provider availability", async () => {
  await using server = createServer(app);
  const port = await listenOnFreePort(server);
  const response = await fetch(`http://127.0.0.1:${port}/api/health`);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.text()).toBe('{"ok":true}');
});

it("rejects invalid startup settings without printing values or credentials", async () => {
  const marker = "private-fixture-marker";
  const startup = startWith({
    APP_ORIGIN: `http://user:${marker}@localhost:5173`,
    AI_ENABLED: marker,
    GOOGLE_API_KEY: marker,
  });
  await expect(startup).rejects.toMatchObject({
    code: 1,
    stdout: "",
    stderr: expect.not.stringContaining(marker),
  });
  await expect(startup).rejects.toHaveProperty("stderr", expect.stringContaining("APP_ORIGIN"));
  await expect(startup).rejects.toHaveProperty("stderr", expect.stringContaining("AI_ENABLED"));
});

it("rejects an invalid PORT before binding", async () => {
  await expect(startWith({ PORT: "3000oops" })).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining("between 1 and 65535"),
  });
});

it("exits with a useful error when the API port is occupied", async () => {
  await using blocker = createServer();
  const port = await listenOnFreePort(blocker, "localhost");

  await expect(startWith({ PORT: String(port) })).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining(`API port ${port} is in use. Stop its listener or set PORT`),
  });
});
