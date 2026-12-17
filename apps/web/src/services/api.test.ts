import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { apiRequest } from "./api.ts";

const send = vi.fn<typeof fetch>();
const session = { csrfToken: "fixture-session" };

beforeEach(() => {
  vi.stubGlobal("location", { origin: "https://greatbot.example" });
  vi.stubGlobal("fetch", send.mockReset().mockResolvedValue(new Response(null, { status: 204 })));
});
afterEach(() => { vi.unstubAllGlobals(); });

it.each(["POST", "PUT", "PATCH", "DELETE"] as const)("attaches the current token on %s", async method => {
  await apiRequest("/api/tasks", { method, session, headers: { "X-CSRF-Token": "stale" } });
  const options = send.mock.calls[0]?.[1];
  expect(options).toMatchObject({ method, credentials: "same-origin", mode: "same-origin", redirect: "error" });
  expect(new Headers(options?.headers).get("X-CSRF-Token")).toBe(session.csrfToken);
});

it("omits the token on reads and requires it for writes", async () => {
  await apiRequest("/api/auth/me", { headers: { "X-CSRF-Token": "stale" } });
  expect(new Headers(send.mock.calls[0]?.[1]?.headers).has("X-CSRF-Token")).toBe(false);
  await expect(apiRequest("/api/auth/logout", { method: "POST", session: { csrfToken: "" } })).rejects.toThrow();
  expect(send).toHaveBeenCalledTimes(1);
});

it.each(["https://other.example/api/tasks", "//other.example/api/tasks", "/api/../outside"])(
  "refuses to send credentials to %s", async url => {
    await expect(apiRequest(url, { method: "POST", session })).rejects.toThrow("same-origin");
    expect(send).not.toHaveBeenCalled();
  },
);
