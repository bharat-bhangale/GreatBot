import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { createServer } from "node:http";
import { currentUserSchema } from "@greatbot/shared";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { createApp } from "../src/app.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase, type Database } from "../src/lib/database.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";

const origin = "http://localhost:5173";
const name = `auth_${randomUUID()}_test`;
const token = "private-provider-token";
const secret = "private-client-secret";
let mongo: Awaited<ReturnType<typeof startIsolatedServer>>;
let db: Database;
let server: ReturnType<typeof createServer>;
let base: string;
const github = vi.fn<typeof fetch>();

beforeAll(async () => {
  mongo = await startIsolatedServer(name);
  db = await connectDatabase(mongo.getUri(name));
}, 120_000);

afterAll(async () => {
  await disconnectDatabase();
  await mongo?.stop();
}, 30_000);

async function listen(secure = false, allowed = "123") {
  const settings = loadConfig({
    NODE_ENV: secure ? "production" : "test",
    APP_ORIGIN: secure ? "https://demo.example" : origin,
    MONGODB_URI: mongo.getUri(name), GITHUB_CLIENT_ID: "fixture",
    GITHUB_CLIENT_SECRET: secret, SESSION_SECRET: "test".repeat(10),
    ALLOWED_GITHUB_IDS: allowed, ALLOWED_REPOS: "example/repo",
  });
  const app = createApp(settings, github);
  if (secure) app.set("trust proxy", "loopback"); // Simulate TLS termination only in this fixture.
  server = createServer(app);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Expected a TCP port");
  base = `http://127.0.0.1:${address.port}/api/auth`;
}

beforeEach(async () => {
  if (!db.connection.name.endsWith("_test")) throw new Error("Expected isolated database");
  await db.usage.deleteMany({});
  github.mockReset().mockImplementation(async url => {
    if (url === "https://github.com/login/oauth/access_token") return Response.json({ access_token: token, scope: "" });
    if (url === "https://api.github.com/user") return Response.json({ id: 123, login: "scout", email: "private-email" });
    throw new Error("Unexpected request");
  });
  await listen();
});

it("limits new login sessions before storage and ignores untrusted forwarded addresses", async () => {
  const starts = () => call("/github", "", { "X-Forwarded-For": "192.0.2.12" });
  for (let i = 0; i < 9; i++) expect((await starts()).status).toBe(302);
  const results = await Promise.all([starts(), call("/github", "", { "X-Forwarded-For": "192.0.2.13" })]);
  expect(results.map(r => r.status).sort()).toEqual([302, 429]);
  expect(results.find(r => r.status === 429)?.setCookie).toBe("");
  expect(JSON.stringify(await db.usage.findOne({}))).not.toContain("127.0.0.1");
});

afterEach(async () => {
  vi.restoreAllMocks();
  await server[Symbol.asyncDispose]();
});

async function call(path: string, cookie = "", headers: Record<string, string> = {}) {
  const response = await fetch(base + path, {
    redirect: "manual", method: path === "/logout" ? "POST" : "GET", headers: { cookie, ...headers },
  });
  expect(response.headers.get("cache-control")).toBe("no-store");
  const body = await response.text();
  const wire = body + JSON.stringify([...response.headers]);
  expect(wire).not.toContain(token);
  expect(wire).not.toContain(secret);
  const setCookie = response.headers.get("set-cookie") ?? "";
  return {
    status: response.status, body, location: response.headers.get("location"), setCookie,
    cookie: setCookie.split(";")[0] ?? "",
  };
}

function checkCookie(value: string, lifetime: number, secure = false) {
  expect(value).toContain("HttpOnly");
  expect(value).toContain("SameSite=Lax");
  expect(value).not.toContain("Domain=");
  expect(value.includes("; Secure")).toBe(secure);
  const expires = Date.parse(/Expires=([^;]+)/.exec(value)?.[1] ?? "");
  expect(Math.abs(expires - Date.now() - lifetime)).toBeLessThan(5000);
}

async function begin() {
  const start = await call("/github?returnTo=https://other.example");
  expect(start.status).toBe(302);
  checkCookie(start.setCookie, 600_000);
  const url = new URL(start.location ?? "");
  expect(url.origin + url.pathname).toBe("https://github.com/login/oauth/authorize");
  const params = url.searchParams;
  expect(params.get("scope")).toBe("");
  expect(params.get("redirect_uri")).toBe(origin + "/api/auth/github/callback");
  expect(params.get("code_challenge_method")).toBe("S256");
  expect(params.has("code_verifier")).toBe(false);
  const state = params.get("state");
  expect(state).toMatch(/^[\w-]{43}$/);
  return { cookie: start.cookie, state, challenge: params.get("code_challenge"),
    path: "/github/callback?state=" + state + "&code=fixture-code" };
}

async function login() {
  const start = await begin();
  const result = await call(start.path, start.cookie);
  expect(result.location).toBe(origin + "/#/dashboard");
  checkCookie(result.setCookie, 86_400_000);
  expect(result.cookie).not.toBe(start.cookie);
  const me = await call("/me", result.cookie);
  expect(me.status).toBe(200);
  const user = currentUserSchema.parse(JSON.parse(me.body));
  return { ...start, session: result.cookie, user };
}

it("exchanges a PKCE code, rotates sessions and keeps GitHub credentials off the wire and out of Mongo", async () => {
  const { session, cookie, path, user, challenge } = await login();
  expect(user).toMatchObject({ displayName: "scout", allowedRepos: ["example/repo"], lastDispatchAt: null });
  expect(github).toHaveBeenCalledTimes(2);
  const exchange = github.mock.calls[0]?.[1];
  expect(exchange).toMatchObject({ method: "POST", redirect: "error" });
  const body = new URLSearchParams(String(exchange?.body));
  expect(body.get("code")).toBe("fixture-code");
  expect(body.get("redirect_uri")).toBe(origin + "/api/auth/github/callback");
  const verifier = body.get("code_verifier") ?? "";
  expect(verifier).toMatch(/^[\w-]{43}$/);
  expect(createHash("sha256").update(verifier).digest("base64url")).toBe(challenge);
  expect(github.mock.calls[1]?.[1]?.headers).toMatchObject({ Authorization: "Bearer " + token });
  expect((await call("/me", cookie)).status).toBe(401);
  expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
  expect((await call("/github", session)).location).toBe(origin + "/#/dashboard");
  expect(github).toHaveBeenCalledTimes(2);
  const records = JSON.stringify([await db.User.find().lean(), await db.sessions.find().toArray()]);
  for (const value of [token, secret, verifier, "fixture-code", "private-email"]) expect(records).not.toContain(value);
  expect(await db.User.countDocuments({ githubId: "123" })).toBe(1);
  expect(await db.sessions.indexes()).toContainEqual(expect.objectContaining({ key: { expires: 1 }, expireAfterSeconds: 0 }));

  const headers = { Origin: origin, "X-CSRF-Token": user.csrfToken };
  const invalidHeaders: Record<string, string>[] = [
    {}, { Origin: origin }, { "X-CSRF-Token": user.csrfToken },
    { ...headers, Origin: "https://other.example" }, { ...headers, "X-CSRF-Token": "x".repeat(43) },
  ];
  for (const bad of invalidHeaders) {
    expect((await call("/logout", session, bad)).status).toBe(403);
  }
  expect((await call("/me", session)).status).toBe(200);
  const logout = await call("/logout", session, headers);
  expect(logout.status).toBe(204);
  expect(logout.setCookie).toContain("Expires=Thu, 01 Jan 1970");
  expect((await call("/me", session)).status).toBe(401);
  expect((await call("/logout", session, headers)).status).toBe(401);
});

it("rejects a different immutable ID even with the same invited login name", async () => {
  github.mockResolvedValueOnce(Response.json({ access_token: token }))
    .mockResolvedValueOnce(Response.json({ id: 1234, login: "scout" }));
  const { path, cookie } = await begin();
  const result = await call(path, cookie);
  expect(result.location).toBe(origin + "/#/login/denied");
  expect((await call("/me", cookie)).status).toBe(401);
  expect(await db.User.exists({ githubId: "1234" })).toBeNull();
});

it("rejects missing sessions, wrong, duplicate and cross-session state, and consumes cancellation", async () => {
  const first = await begin();
  const other = await begin();
  expect(first.state).not.toBe(other.state);
  expect(first.challenge).not.toBe(other.challenge);
  expect((await call("/me")).status).toBe(401);
  expect((await call("/logout")).status).toBe(401);
  for (const [path, cookie] of [[first.path, ""], [first.path, other.cookie],
    [first.path + "&state=extra", first.cookie], ["/github/callback?state=wrong", first.cookie]] as const) {
    expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
  }
  const cancel = await call("/github/callback?error=access_denied&state=" + first.state, first.cookie);
  expect(cancel.location).toBe(origin + "/#/login/cancelled");
  expect((await call(first.path, first.cookie)).location).toBe(origin + "/#/login/failed");
  expect(github).not.toHaveBeenCalled();
});

it("rejects an expired login before exchange", async () => {
  const { cookie, path } = await begin();
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 601_000);
  expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
  expect(github).not.toHaveBeenCalled();
});

it("consumes a callback with missing code and never forwards user-provided redirects", async () => {
  const { cookie, state, path } = await begin();
  const result = await call("/github/callback?state=" + state + "&returnTo=https://other.example", cookie);
  expect(result.location).toBe(origin + "/#/login/failed");
  expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
  expect(github).not.toHaveBeenCalled();
});

it("discards a provider failure and its details", async () => {
  const { cookie, path } = await begin();
  github.mockResolvedValueOnce(Response.json({ access_token: token })).mockRejectedValueOnce(new Error(token));
  expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
  expect((await call("/me", cookie)).status).toBe(401);
});

it("enforces the absolute authenticated lifetime even before MongoDB TTL cleanup", async () => {
  const { session } = await login();
  vi.spyOn(Date, "now").mockReturnValue(Date.now() + 86_401_000);
  expect((await call("/me", session)).status).toBe(401);
});

it("allows exactly one exchange when two callbacks race", async () => {
  const { cookie, path } = await begin();
  const results = await Promise.all([call(path, cookie), call(path, cookie)]);
  expect(results.map(r => r.location).sort()).toEqual([origin + "/#/dashboard", origin + "/#/login/failed"]);
  expect(github).toHaveBeenCalledTimes(2);
});

it.each([{ error: "bad_verification_code" }, { access_token: token, scope: "repo" }])(
  "handles failed or unexpectedly scoped exchanges without creating a login (case %#)", async data => {
    const { cookie, path } = await begin();
    github.mockResolvedValueOnce(Response.json(data));
    expect((await call(path, cookie)).location).toBe(origin + "/#/login/failed");
    expect((await call("/me", cookie)).status).toBe(401);
    expect(github).toHaveBeenCalledTimes(1);
  },
);

it("persists across app instances and invalidates a revoked invitation", async () => {
  const { session } = await login();
  await server[Symbol.asyncDispose]();
  await listen();
  expect((await call("/me", session)).status).toBe(200);
  await server[Symbol.asyncDispose]();
  await listen(false, "456");
  expect((await call("/me", session)).status).toBe(403);
  expect((await call("/me", session)).status).toBe(401);
});

it("requires HTTPS in production and sets Secure on pending and authenticated cookies", async () => {
  await server[Symbol.asyncDispose]();
  await listen(true);
  expect((await call("/github")).status).toBe(503);
  const tls = { "X-Forwarded-Proto": "https" };
  const start = await call("/github", "", tls);
  checkCookie(start.setCookie, 600_000, true);
  const state = new URL(start.location ?? "").searchParams.get("state");
  const result = await call("/github/callback?code=fixture&state=" + state, start.cookie, tls);
  expect(result.location).toBe("https://demo.example/#/dashboard");
  checkCookie(result.setCookie, 86_400_000, true);
});
