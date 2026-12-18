import { existsSync } from "node:fs";
import { resolve } from "node:path";
import express, { type Express } from "express";
import type { Config } from "./config/env.ts";

export function deploymentHost(settings: Config, env: NodeJS.ProcessEnv) {
  if (env.RENDER === "true") {
    if (env.NODE_ENV !== "production" || !env.PORT || env.INNGEST_DEV !== undefined ||
        !settings.APP_ORIGIN.startsWith("https://")) {
      throw new Error("Render requires production mode, HTTPS, PORT and no INNGEST_DEV.");
    }
    if (settings.MONGODB_URI && !settings.MONGODB_URI.split("?")[0]?.endsWith("/greatbot_production")) {
      throw new Error("Set a dedicated greatbot_production database for Render.");
    }
    return "0.0.0.0";
  }
  if (env.NODE_ENV === "production") throw new Error("This production listener requires Render.");
  return "127.0.0.1";
}

// Attach after the protected API and its JSON 404 handler. Hash routes need no wildcard.
export function serveWeb(app: Express) {
  const root = resolve(import.meta.dirname, "../../web/dist");
  if (!existsSync(resolve(root, "index.html"))) throw new Error("Missing web assets. Run npm run build first.");
  app.use("/assets", express.static(resolve(root, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(root, { maxAge: 0, redirect: false }));
  return app;
}
