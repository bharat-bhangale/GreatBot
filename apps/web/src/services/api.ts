import type { CurrentUser } from "@greatbot/shared";
import { createContext } from "react";

export const WorkspaceSession = createContext<Pick<CurrentUser, "csrfToken"> | undefined>(undefined);

type ApiOptions = Pick<RequestInit, "headers" | "signal"> & (
  | { method?: "GET" | "HEAD"; session?: Pick<CurrentUser, "csrfToken">; body?: never }
  | { method: "POST" | "PUT" | "PATCH" | "DELETE"; session: Pick<CurrentUser, "csrfToken">; body?: BodyInit }
);

export async function apiRequest(path: string, options: ApiOptions = {}) {
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin || !url.pathname.startsWith("/api/")) {
    throw new Error("Expected a same-origin API path.");
  }
  const headers = new Headers(options.headers);
  headers.delete("X-CSRF-Token");
  if (options.method && options.method !== "GET" && options.method !== "HEAD") {
    if (!options.session?.csrfToken) throw new Error("Sign in before making changes.");
  }
  if (options.session) headers.set("X-CSRF-Token", options.session.csrfToken);
  return fetch(url, {
    method: options.method ?? "GET", headers, body: options.body,
    credentials: "same-origin", mode: "same-origin", redirect: "error", cache: "no-store",
    signal: options.signal ?? AbortSignal.timeout(10_000),
  });
}
