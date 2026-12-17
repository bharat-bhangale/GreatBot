import { healthSchema } from "@greatbot/shared";
import express from "express";
import { config, type Config } from "./config/env.ts";
import { connectDatabase } from "./lib/database.ts";
import { apiErrorHandler, authUnavailable, requestId, routeNotFound } from "./middleware/errors.ts";
import { authRoutes } from "./modules/auth/routes.ts";

export function createApp(settings: Config = config, githubRequest: typeof fetch = fetch) {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", requestId, express.json({ limit: "16kb" }));
  // Process liveness only. No database, model or scheduler checks.
  app.get("/api/health", (_request, response) => {
    response.json(healthSchema.parse({ ok: true }));
  });
  let authRouter: express.Router | undefined;
  app.use("/api/auth", async (req, res, next) => {
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    const auth = settings.auth;
    if (!auth) throw authUnavailable;
    if (!authRouter) {
      const db = await connectDatabase(auth.MONGODB_URI);
      authRouter ??= authRoutes(db, auth, settings.APP_ORIGIN, settings.ALLOWED_REPOS ?? [], githubRequest);
    }
    authRouter(req, res, next);
  });
  app.use("/api", (_request, _response, next) => next(routeNotFound));
  app.use(apiErrorHandler);
  return app;
}

export default createApp();
