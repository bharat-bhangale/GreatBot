import { healthSchema } from "@greatbot/shared";
import express from "express";
import { config, type Config } from "./config/env.ts";
import { connectDatabase } from "./lib/database.ts";
import { apiErrorHandler, authUnavailable, requestId, routeNotFound } from "./middleware/errors.ts";
import { browserRoutes } from "./modules/auth/routes.ts";

export function createApp(settings: Config = config, githubRequest: typeof fetch = fetch, workspace = express.Router()) {
  const app = express();
  app.disable("x-powered-by");
  app.use("/api", requestId, express.json({ limit: "16kb" }));
  // Process liveness only. No database, model or scheduler checks.
  app.get("/api/health", (_request, response) => {
    response.json(healthSchema.parse({ ok: true }));
  });
  let browserRouter: express.Router | undefined;
  app.use("/api", async (req, res, next) => {
    // Only browser API namespaces use sessions. Inngest verifies its own signatures.
    if (!/^\/(auth|agents|tasks|runs)(?:\/|$)/i.test(req.path)) return next();
    res.set({ "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" });
    const auth = settings.auth;
    if (!auth) throw authUnavailable;
    if (!browserRouter) {
      const db = await connectDatabase(auth.MONGODB_URI);
      browserRouter ??= browserRoutes(db, auth, settings.APP_ORIGIN, settings.ALLOWED_REPOS ?? [], githubRequest, workspace);
    }
    browserRouter(req, res, next);
  });
  app.use("/api", (_request, _response, next) => next(routeNotFound));
  app.use(apiErrorHandler);
  return app;
}

export default createApp();
