import { execFile } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, it } from "vitest";
import app from "../src/app.ts";

const listener = fileURLToPath(new URL("../src/dev.ts", import.meta.url));

function startWithPort(port: string) {
  return promisify(execFile)(process.execPath, [listener], {
    env: { ...process.env, PORT: port },
    timeout: 4000,
  });
}

it("serves the exported app on a caller-selected port and rejects unknown routes", async () => {
  await using server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");

  const response = await fetch(`http://127.0.0.1:${address.port}/unregistered`);
  expect(response.status).toBe(404);
  expect(response.headers.has("x-powered-by")).toBe(false);
});

it("rejects an invalid PORT before binding", async () => {
  await expect(startWithPort("3000oops")).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining("between 1 and 65535"),
  });
});

it("exits with a useful error when the API port is occupied", async () => {
  await using blocker = createServer();
  blocker.listen(0, "localhost");
  await once(blocker, "listening");
  const address = blocker.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");

  await expect(startWithPort(String(address.port))).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining(`API port ${address.port} is in use. Stop its listener or set PORT`),
  });
});
