import { existsSync } from "node:fs";
import { resolve } from "node:path";
import express, { type Express } from "express";

// Attach after the protected API and its JSON 404 handler. Hash routes need no wildcard.
export function serveWeb(app: Express) {
  const root = resolve(import.meta.dirname, "../../web/dist");
  if (!existsSync(resolve(root, "index.html"))) throw new Error("Missing web assets. Run npm run build first.");
  app.use("/assets", express.static(resolve(root, "assets"), { immutable: true, maxAge: "1y" }));
  app.use(express.static(root, { maxAge: 0, redirect: false }));
  return app;
}
