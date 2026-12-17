import { healthSchema } from "@greatbot/shared";
import express from "express";
import "./config/env.ts";
import { apiErrorHandler, requestId, routeNotFound } from "./middleware/errors.ts";

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", requestId, express.json({ limit: "16kb" }));
  // Process liveness only. No database, model or scheduler checks.
  app.get("/api/health", (_request, response) => {
    response.json(healthSchema.parse({ ok: true }));
  });
  app.use("/api", (_request, _response, next) => next(routeNotFound));
  app.use(apiErrorHandler);
  return app;
}

export default createApp();
