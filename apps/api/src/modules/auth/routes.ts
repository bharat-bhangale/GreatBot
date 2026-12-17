import { timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { currentUserSchema } from "@greatbot/shared";
import { Router, type Request, type Response } from "express";
import session from "express-session";
import MongoStore from "connect-mongo";
import type { AuthConfig } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { authForbidden, authRequired, authUnavailable } from "../../middleware/errors.ts";
import { githubOAuth, nonce } from "./github.ts";

const tenMinutes = 10 * 60 * 1000;
const day = 24 * 60 * 60 * 1000;
const cookieName = "greatbot.sid";

declare module "express-session" {
  interface SessionData {
    pending?: { state: string; verifier: string; expiresAt: number };
    login?: { userId: string; csrfToken: string; expiresAt: number };
  }
}

function matches(value: unknown, expected: string) {
  return typeof value === "string" && Buffer.byteLength(value) === expected.length &&
    timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

export function authRoutes(db: Database, auth: AuthConfig, origin: string, repos: string[], request: typeof fetch) {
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

  router.get("/github", async (req, res) => {
    // A navigation to sign-in must not log out an already authenticated browser.
    if (req.session.login && req.session.login.expiresAt > Date.now()) {
      return res.redirect(origin + "/#/dashboard");
    }
    await promisify(req.session.regenerate.bind(req.session))();
    const state = nonce();
    const verifier = nonce();
    req.session.pending = { state, verifier, expiresAt: Date.now() + tenMinutes };
    req.session.cookie.maxAge = tenMinutes;
    await promisify(req.session.save.bind(req.session))();
    res.redirect(github.authorize(state, verifier));
  });

  router.get("/github/callback", async (req, res) => {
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

  router.get("/me", async (req, res) => {
    const login = req.session.login;
    if (!login) throw authRequired;
    if (login.expiresAt <= Date.now()) {
      await clear(req, res);
      throw authRequired;
    }
    const user = await db.User.findById(login.userId);
    if (!user || !auth.ALLOWED_GITHUB_IDS.includes(user.githubId)) {
      await clear(req, res);
      throw authForbidden;
    }
    res.json(currentUserSchema.parse({
      id: user.id, displayName: user.displayName, csrfToken: login.csrfToken,
      allowedRepos: repos, lastDispatchAt: null,
    }));
  });

  router.post("/logout", async (req, res) => {
    const login = req.session.login;
    if (!login || login.expiresAt <= Date.now()) throw authRequired;
    if (req.get("Origin") !== origin || !matches(req.get("X-CSRF-Token"), login.csrfToken)) throw authForbidden;
    await clear(req, res);
    res.sendStatus(204);
  });
  return router;
}
