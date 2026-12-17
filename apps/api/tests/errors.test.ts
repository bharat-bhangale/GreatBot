import { once } from "node:events";
import { createServer } from "node:http";
import { apiErrorSchema, createAgentSchema } from "@greatbot/shared";
import express from "express";
import { Error as MongooseError, mongo } from "mongoose";
import { afterAll, beforeAll, expect, it } from "vitest";
import app from "../src/app.ts";
import { apiErrorHandler, requestId } from "../src/middleware/errors.ts";

const marker = "private-fixture-marker";
const failures = [
  [new MongooseError.CastError("ObjectId", marker, "ownerId"), 400, "VALIDATION_ERROR", false],
  [new mongo.MongoServerError({ code: 11000, errmsg: marker }), 409, "CONFLICT", false],
  [new mongo.MongoNetworkError(marker), 503, "STORAGE_UNAVAILABLE", true],
  [new MongooseError.MongooseServerSelectionError(marker), 503, "STORAGE_UNAVAILABLE", true],
  [new mongo.MongoServerError({ code: 13, errmsg: marker }), 500, "INTERNAL_ERROR", false],
  [new Error(marker), 500, "INTERNAL_ERROR", false],
] as const;

// Exercise the same middleware with disposable routes, keeping the real API read-only.
const fixtures = express();
fixtures.use("/fixtures", requestId, express.json());
fixtures.post("/fixtures/agent", (request, response) => {
  response.json(createAgentSchema.parse(request.body));
});
for (const [index, [failure]] of failures.entries()) {
  fixtures.get(`/fixtures/${index}`, async () => { throw failure; });
}
fixtures.use(apiErrorHandler);
fixtures.use(app);

const server = createServer(fixtures);
let origin: string;
beforeAll(async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");
  origin = `http://127.0.0.1:${address.port}`;
});
afterAll(async () => {
  await server[Symbol.asyncDispose]();
});

async function expectError(response: Response, status: number, code: string, retryable = false) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toContain("application/json");
  const body = await response.text();
  expect(body).not.toContain(marker);
  const { error } = apiErrorSchema.parse(JSON.parse(body));
  expect(error).toMatchObject({ code, retryable, requestId: response.headers.get("x-request-id") });
  return error.requestId;
}

it("replaces client request IDs and preserves the health response", async () => {
  const headers = { "X-Request-Id": marker };
  const response = await fetch(origin + "/api/health", { headers });
  const id = response.headers.get("x-request-id");
  expect(id).toBeTruthy();
  expect(id).not.toBe(marker);
  expect(await response.text()).toBe('{"ok":true}');
  const missing = await fetch(origin + "/api/" + marker, { headers });
  expect(await expectError(missing, 404, "NOT_FOUND")).not.toBe(id);
});

it.each([
  ["/api/agents", '{"name":"' + marker, 400, "INVALID_REQUEST"],
  ["/api/agents", JSON.stringify({ name: marker.repeat(1000) }), 413, "PAYLOAD_TOO_LARGE"],
  ["/fixtures/agent", JSON.stringify({ name: "Scout", instructions: "Read", ownerId: marker }), 400, "VALIDATION_ERROR"],
] as const)("maps POST %s to a safe response (case %#)", async (path, body, status, code) => {
  const response = await fetch(origin + path, {
    method: "POST", headers: { "Content-Type": "application/json" }, body,
  });
  await expectError(response, status, code);
});

it.each(failures.map(([, status, code, retryable], index) => ({ index, status, code, retryable })))(
  "maps failure $index to $code without exposing details", async ({ index, status, code, retryable }) => {
    await expectError(await fetch(origin + "/fixtures/" + index), status, code, retryable);
  },
);
