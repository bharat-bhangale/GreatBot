import { currentUserSchema } from "@greatbot/shared";
import request from "supertest";
import type { createApp } from "../src/app.ts";

export const origin = "http://localhost:5173";
export const github: typeof fetch = async (url, init) => {
  if (url === "https://github.com/login/oauth/access_token") {
    const code = new URLSearchParams(String(init?.body)).get("code");
    return Response.json({ access_token: "fixture-" + code, scope: "" });
  }
  if (url !== "https://api.github.com/user") throw new Error("Unexpected endpoint");
  const token = new Headers(init?.headers).get("Authorization");
  if (token === "Bearer fixture-alice") return Response.json({ id: 101, login: "Alice" });
  if (token === "Bearer fixture-bob") return Response.json({ id: 202, login: "Bob" });
  throw new Error("Unknown test account");
};

export async function signIn(app: ReturnType<typeof createApp>, code: "alice" | "bob") {
  const client = request.agent(app);
  const start = await client.get("/api/auth/github").expect(302);
  if (!start.headers.location) throw new Error("Missing GitHub redirect");
  const state = new URL(start.headers.location).searchParams.get("state");
  await client.get("/api/auth/github/callback").query({ state, code })
    .expect(302).expect("Location", origin + "/#/dashboard");
  const me = await client.get("/api/auth/me").expect(200);
  const user = currentUserSchema.parse(me.body);
  return { client, user, headers: { Origin: origin, "X-CSRF-Token": user.csrfToken } };
}
