import { healthSchema } from "@greatbot/shared";
import express from "express";
import helmet from "helmet";
import { config, type Config } from "./config/env.ts";
import { connectDatabase } from "./lib/database.ts";
import { apiErrorHandler, authUnavailable, requestId, routeNotFound } from "./middleware/errors.ts";
import { agentRoutes } from "./modules/agents/routes.ts";
import { browserRoutes } from "./modules/auth/routes.ts";
import { inngestPublisher, type RunPublisher } from "./modules/runs/publisher.ts";
import { signedWorker } from "./modules/runs/worker.ts";
import { chatRoutes } from "./modules/chat/routes.ts";
import type { Invoke } from "./modules/ai/model.ts";
import { runRoutes } from "./modules/runs/routes.ts";
import { taskRoutes } from "./modules/tasks/routes.ts";

export function createApp(
  settings: Config = config, githubRequest: typeof fetch = fetch, workspace = express.Router(),
  publish?: RunPublisher, invoke?: Invoke,
) {
  const app = express();
  app.use(helmet({
    contentSecurityPolicy: { directives: {
      defaultSrc: ["'self'"], frameAncestors: ["'none'"], formAction: ["'self'"], objectSrc: ["'none'"],
      upgradeInsecureRequests: settings.APP_ORIGIN.startsWith("https://") ? [] : null,
    } },
    strictTransportSecurity: settings.APP_ORIGIN.startsWith("https://"),
    xFrameOptions: { action: "deny" },
  }));
  app.use("/api", requestId);
  app.use("/api", (_req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  const worker = signedWorker(settings);
  if (worker) app.all("/api/inngest", express.json({ limit: "1mb" }), worker);
  app.use("/api", express.json({ limit: "16kb" }));
  // Process liveness only. No database, model or scheduler checks.
  app.get("/api/health", (_request, response) => {
    response.json(healthSchema.parse({ ok: true }));
  });
  let browserRouter: express.Router | undefined;
  app.use("/api", async (req, res, next) => {
    // Only browser API namespaces use sessions. Inngest verifies its own signatures.
    if (!/^\/(auth|agents|tasks|runs)(?:\/|$)/i.test(req.path)) return next();
    const auth = settings.auth;
    if (!auth) throw authUnavailable;
    if (!browserRouter) {
      const db = await connectDatabase(auth.MONGODB_URI);
      const resources = express.Router();
      const repos = settings.ALLOWED_REPOS ?? [];
      resources.use("/agents", agentRoutes(db));
      resources.use("/agents", chatRoutes(db, settings, invoke));
      const publisher = publish ?? (settings.INNGEST_EVENT_KEY ? inngestPublisher(settings.INNGEST_EVENT_KEY) : undefined);
      resources.use("/tasks", taskRoutes(db, settings, publisher));
      resources.use("/runs", runRoutes(db));
      resources.use(workspace);
      browserRouter ??= browserRoutes(db, auth, settings.APP_ORIGIN, repos, githubRequest, resources, settings.SCHEDULES_ENABLED);
    }
    browserRouter(req, res, next);
  });
  app.use("/api", (_request, _response, next) => next(routeNotFound));
  app.use(apiErrorHandler);
  return app;
}

export default createApp();
