import { timingSafeEqual } from "node:crypto";
import type { Request, RequestHandler, Response } from "express";
import type { AuthConfig } from "../config/env.ts";
import type { Database } from "../lib/database.ts";
import { authForbidden, authRequired } from "./errors.ts";
import { reserveRead } from "../modules/usage/allowance.ts";

export function matches(value: unknown, expected: string) {
  return typeof value === "string" && Buffer.byteLength(value) === expected.length &&
    timingSafeEqual(Buffer.from(value), Buffer.from(expected));
}

export type WorkspaceContext = Readonly<{
  ownerId: string;
  displayName: string;
  csrfToken: string;
}>;

export function workspaceContext(res: Response): WorkspaceContext {
  if (!res.locals.workspace) throw authRequired;
  return res.locals.workspace;
}

export function protectWorkspace(
  db: Database,
  auth: Pick<AuthConfig, "ALLOWED_GITHUB_IDS">,
  origin: string,
  clear: (req: Request, res: Response) => Promise<void>,
): RequestHandler {
  return async (req, res, next) => {
    const login = req.session.login;
    if (!login) throw authRequired;
    if (login.expiresAt <= Date.now()) {
      await clear(req, res);
      throw authRequired;
    }
    const user = await db.User.findById(login.userId).select("githubId displayName");
    if (!user || !auth.ALLOWED_GITHUB_IDS.includes(user.githubId)) {
      await clear(req, res);
      throw authForbidden;
    }
    if (req.method === "GET" || req.method === "HEAD") {
      // A different tab may have replaced the browser's session cookie.
      const expected = req.get("X-CSRF-Token");
      if (expected !== undefined && !matches(expected, login.csrfToken)) throw authForbidden;
      await reserveRead(db, login.userId);
    }
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (req.get("Origin") !== origin || !matches(req.get("X-CSRF-Token"), login.csrfToken))) {
      throw authForbidden;
    }
    res.locals.workspace = {
      ownerId: login.userId, displayName: user.displayName, csrfToken: login.csrfToken,
    } satisfies WorkspaceContext;
    next();
  };
}
