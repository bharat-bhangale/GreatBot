import { promisify } from "node:util";
import { currentUserSchema } from "@greatbot/shared";
import { Router, type Request, type Response } from "express";
import session from "express-session";
import MongoStore from "connect-mongo";
import type { AuthConfig } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { authUnavailable } from "../../middleware/errors.ts";
import { matches, protectWorkspace, workspaceContext } from "../../middleware/workspace.ts";
import { githubOAuth, nonce } from "./github.ts";
import { reserveLogin } from "../usage/allowance.ts";

const tenMinutes = 10 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;
const cookieName = "greatbot.sid";

declare module "express-session" {
  interface SessionData {
    pending?: { state: string; verifier: string; expiresAt: number };
    login?: { userId: string; csrfToken: string; expiresAt: number };
  }
}

export function browserRoutes(
  db: Database, auth: AuthConfig, origin: string, repos: string[], request: typeof fetch, workspace: Router,
  schedulesEnabled: boolean,
) {
  const router = Router();
  const github = githubOAuth(auth, origin, request);
  const cookie = { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https://") } as const;
  const failed = origin + "/#/login/failed";
  const store = MongoStore.create({
    client: db.connection.getClient(),
    dbName: db.connection.name,
    collectionName: db.sessions.collectionName,
    autoRemove: "disabled", // The database initializer owns the TTL index.
    touchAfter: day / 1000,
  });
  router.use((req, _res, next) => next(cookie.secure && !req.secure ? authUnavailable : undefined));
  router.use(session({
    name: cookieName, secret: auth.SESSION_SECRET, store,
    resave: false, saveUninitialized: false,
    cookie: { ...cookie, maxAge: day },
  }));

  async function clear(req: Request, res: Response) {
    await promisify(req.session.destroy.bind(req.session))();
    res.clearCookie(cookieName, cookie);
  }

  router.get("/auth/github", async (req, res) => {
    // A navigation to sign-in must not log out an already authenticated browser.
    if (req.session.login && req.session.login.expiresAt > Date.now()) {
      return res.redirect(origin + "/#/dashboard");
    }
    if (!req.ip) throw authUnavailable;
    await reserveLogin(db, req.ip, auth.SESSION_SECRET);
    await promisify(req.session.regenerate.bind(req.session))();
    const state = nonce();
    const verifier = nonce();
    req.session.pending = { state, verifier, expiresAt: Date.now() + tenMinutes };
    req.session.cookie.maxAge = tenMinutes;
    await promisify(req.session.save.bind(req.session))();
    res.redirect(github.authorize(state, verifier));
  });

  router.get("/auth/github/callback", async (req, res) => {
    const pending = req.session.pending;
    const { state, code, error } = req.query;
    if (!pending || !matches(state, pending.state)) return res.redirect(failed);

    // Each start gets its own session ID. Only one concurrent callback can consume it.
    const claim = await db.sessions.deleteOne({ _id: req.sessionID });
    if (!claim.deletedCount) return res.redirect(failed);
    if (pending.expiresAt <= Date.now() || error !== undefined ||
        typeof code !== "string" || !code.trim() || code.length > 512) {
      await clear(req, res);
      return res.redirect(error === "access_denied" ? origin + "/#/login/cancelled" : failed);
    }

    const identity = await github.identify(code, pending.verifier).catch(() => null);
    if (!identity || !auth.ALLOWED_GITHUB_IDS.includes(identity.id)) {
      await clear(req, res);
      return res.redirect(identity ? origin + "/#/login/denied" : failed);
    }
    const user = await db.User.findOneAndUpdate(
      { githubId: identity.id },
      { $set: { displayName: identity.login, lastLoginAt: new Date() } },
      { upsert: true, returnDocument: "after", runValidators: true },
    );
    await promisify(req.session.regenerate.bind(req.session))();
    req.session.login = { userId: user.id, csrfToken: nonce(), expiresAt: Date.now() + day };
    await promisify(req.session.save.bind(req.session))();
    res.redirect(origin + "/#/dashboard");
  });

  router.use(protectWorkspace(db, auth, origin, clear));

  router.get("/auth/me", async (_req, res) => {
    const { ownerId, displayName, csrfToken } = workspaceContext(res);
    const heartbeat = await db.operations.findOne({ _id: "dispatcher" });
    res.json(currentUserSchema.parse({
      id: ownerId, displayName, csrfToken,
      allowedRepos: repos, schedulesEnabled, lastDispatchAt: heartbeat?.lastDispatchAt?.toISOString() ?? null,
    }));
  });

  router.post("/auth/logout", async (req, res) => {
    await clear(req, res);
    res.sendStatus(204);
  });
  router.use(workspace);
  return router;
}
