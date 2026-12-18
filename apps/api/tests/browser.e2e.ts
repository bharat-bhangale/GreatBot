import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import express from "express";
import { chromium, type Page } from "playwright";
import { createApp } from "../src/app.ts";
import { serveWeb } from "../src/site.ts";
import { loadConfig } from "../src/config/env.ts";
import { connectDatabase, disconnectDatabase } from "../src/lib/database.ts";
import { executeAttempt } from "../src/modules/runs/execute.ts";
import { github } from "./workspace-client.ts";
import { startIsolatedServer } from "./isolated-mongo.ts";

const steps: string[] = [];
const issue = "https://github.com/example/repo/issues/1";
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).click();

async function startFixture() {
  if (process.env.NODE_ENV === "production") throw new Error("Test-only server");
  const name = "browser_" + randomUUID() + "_test";
  const mongo = await startIsolatedServer(name);
  const host = express();
  const server = host.listen(0, "127.0.0.1");
  async function close() {
    server.close();
    server.closeAllConnections();
    await disconnectDatabase();
    await mongo.stop();
  }
  try {
    await once(server, "listening");
    const address = server.address();
    assert(address && typeof address !== "string");
    const origin = "http://127.0.0.1:" + address.port;
    const uri = mongo.getUri(name);
    const db = await connectDatabase(uri);
    assert.equal(db.connection.name, name);
    const config = loadConfig({
      APP_ORIGIN: origin, MONGODB_URI: uri, SESSION_SECRET: randomUUID(),
      GITHUB_CLIENT_ID: "fixture", GITHUB_CLIENT_SECRET: "fixture", ALLOWED_GITHUB_IDS: "101",
      ALLOWED_REPOS: "example/repo", DIGEST_MODE: "github", AI_ENABLED: "true",
      AI_ELIGIBILITY_CONFIRMED: "true", GOOGLE_API_KEY: "fixture-only",
      SCHEDULES_ENABLED: "true", INNGEST_EVENT_KEY: "fixture", INNGEST_SIGNING_KEY: "fixture",
    });
    const recorded: string[] = [];
    host.use(serveWeb(createApp(config, github, undefined, async event => { recorded.push(event.data.runId); },
      async () => ({ items: [{ sourceId: "issue-1", summary: "Review the issue." }] }))));
    async function deliver(degraded: boolean) {
      const id = recorded.shift();
      assert(id);
      const run = await db.Run.findById(id).orFail();
      const updated_at = new Date(run.scheduledFor.getTime() - 1000).toISOString();
      const result = await executeAttempt(db, config, id, undefined, {
        request: async url => Response.json(String(url).includes("/issues?") ?
          [{ number: 1, updated_at, html_url: issue, labels: [] }] : []),
        invoke: async () => {
          if (degraded) throw Object.assign(new Error("offline"), { status: 429 });
          return { items: [{ sourceId: "issue-1", summary: "A new issue." }] };
        },
      });
      assert.equal(result.status, degraded ? "partial" : "succeeded");
    }
    return { origin, db, deliver, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function check() {
  steps.push("isolated server");
  const { origin, db, deliver, close } = await startFixture();
  try {
    const browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: "chrome" });
    try {
      const context = await browser.newContext({ viewport: { width: 360, height: 800 } });
      context.setDefaultTimeout(8000);
      let apiCalls = 0;
      let external = false;
      await context.route("**/*", async route => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) {
          external = true;
          return route.abort();
        }
        if (url.pathname.startsWith("/api/")) apiCalls++;
        if (url.pathname !== "/api/auth/github") return route.continue();
        // Exercise the real state, PKCE and callback. Replace only the remote consent screen.
        const response = await route.fetch({ maxRedirects: 0 });
        const authorization = new URL(response.headers().location!);
        assert.equal(authorization.origin, "https://github.com");
        const callback = new URL(authorization.searchParams.get("redirect_uri")!);
        assert.equal(callback.origin, origin);
        callback.searchParams.set("state", authorization.searchParams.get("state")!);
        callback.searchParams.set("code", "alice");
        await route.fulfill({ response, headers: { ...response.headers(), location: callback.href } });
      });
      let page = await context.newPage();
      steps.push("mobile sample");
      const home = await context.request.get(origin);
      assert.equal(home.status(), 200);
      const asset = (await home.text()).match(/src="(\/assets\/index-[\w-]+\.js)"/)?.[1];
      assert(asset);
      const script = await context.request.get(origin + asset);
      assert.equal(script.status(), 200);
      assert.match(script.headers()["cache-control"] ?? "", /immutable/);
      assert.deepEqual(await (await context.request.get(origin + "/api/health")).json(), { ok: true });
      assert.equal((await context.request.get(origin + "/api/runs")).status(), 401);
      assert.equal((await context.request.get(origin + "/api/missing")).status(), 404);
      await page.goto(origin + "/#/");
      await button(page, "Issues");
      await page.getByText("2 of 3 updates").waitFor();
      assert.equal(apiCalls, 0);
      steps.push("invited OAuth");
      await page.getByRole("link", { name: /Sign in/ }).click();
      await page.getByText("Sign in with GitHub").click();
      await page.getByText(/No agents yet/).waitFor();
      await page.setViewportSize({ width: 1280, height: 860 });
      steps.push("create agent");
      await button(page, "+ New agent");
      await button(page, "Create agent");
      await page.getByText("Profile saved.").waitFor();
      steps.push("create task");
      await button(page, "+ New task");
      await page.getByLabel("Title", { exact: true }).fill("Digest");
      await page.locator("#task-agent").selectOption({ label: "Release Scout" });
      await page.locator("#task-repo").selectOption("example/repo");
      await page.locator("#task-goal").fill("List changes.");
      await button(page, "Create task");
      await page.getByText(/Task saved/).waitFor();
      assert.equal(await db.Run.countDocuments(), 0);
      steps.push("daily schedule");
      await button(page, "Schedule");
      await button(page, "Enable daily");
      await page.getByText(/Next daily run/).waitFor();
      await button(page, "Schedule");
      await page.getByLabel("Daily time").fill("10:15");
      await button(page, "Update daily");
      await page.getByText(/10:15 \(Asia\/Kolkata\)/).waitFor();
      await button(page, "Schedule");
      await button(page, "Pause");
      await page.getByText(/Schedule off/).waitFor();
      assert.equal((await db.Task.findOne().orFail()).schedule?.enabled, false);
      for (const degraded of [false, true]) {
        steps.push(degraded ? "degraded workflow" : "closed browser delivery");
        await button(page, "Run Now");
        await page.getByText(/manual .*queued/).waitFor();
        const selected = page.url();
        await page.close();
        await deliver(degraded);
        page = await context.newPage();
        await page.goto(selected);
        await page.getByRole("heading", { name: degraded ? "Source list only" : "Sample data" }).waitFor();
        assert.equal(await page.getByRole("link", { name: "issue-1" }).getAttribute("href"), issue);
        await page.getByText("Back to dashboard").click();
      }
      steps.push("chat and memory");
      await page.getByText("Open chat").click();
      await page.getByLabel("Question").fill("Which updates should I read first?");
      await button(page, "Ask");
      await page.getByText(/Review the issue/).waitFor();
      await page.getByLabel("New preference").fill("Use short bullets.");
      await button(page, "Save preference");
      await button(page, "Remove Use short bullets.");
      await page.getByText("No preferences saved.").waitFor();
      assert.equal((await db.Agent.findOne().orFail()).memories.length, 0);
      steps.push("logout");
      await button(page, "Sign out");
      await page.getByText("Sample data").waitFor();
      assert.equal((await context.request.get(origin + "/api/auth/me")).status(), 401);
      assert.equal(external, false);
      console.log("Browser workflow passed. Both persisted reports verified, no external requests.");
    } finally {
      await browser.close();
    }
  } finally {
    await close();
  }
}

try {
  await check();
} catch (error) {
  // Browser traces and raw exceptions can contain callback URLs and session headers.
  await mkdir("test-results", { recursive: true });
  await writeFile("test-results/browser-steps.json", JSON.stringify(steps));
  console.error("Browser check failed during", steps.at(-1), error instanceof Error ? error.name : "Error");
  process.exitCode = 1;
}
