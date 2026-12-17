import express from "express";
import "./config/env.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  // Process liveness only. No database, model or scheduler checks.
  app.get("/api/health", (_request, response) => {
    response.json({ ok: true });
  });
  return app;
}

export default createApp();
