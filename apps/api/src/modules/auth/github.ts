import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";
import type { AuthConfig } from "../../config/env.ts";

export const nonce = () => randomBytes(32).toString("base64url");

const tokenSchema = z.object({
  access_token: z.string().min(1),
  // A dedicated sign-in app must never rely on previously granted scopes.
  scope: z.literal("").optional(),
});
const profileSchema = z.object({
  id: z.int().positive().transform(String),
  login: z.string().trim().min(1).max(100),
});

export function githubOAuth(config: AuthConfig, origin: string, request: typeof fetch) {
  const redirectUri = origin + "/api/auth/github/callback";
  return {
    authorize(state: string, verifier: string) {
      const query = new URLSearchParams({
        client_id: config.GITHUB_CLIENT_ID,
        redirect_uri: redirectUri,
        scope: "",
        state,
        code_challenge: createHash("sha256").update(verifier).digest("base64url"),
        code_challenge_method: "S256",
      });
      return "https://github.com/login/oauth/authorize?" + query;
    },

    async identify(code: string, verifier: string) {
      const signal = AbortSignal.timeout(10_000);
      const exchange = await request("https://github.com/login/oauth/access_token", {
        method: "POST", redirect: "error", signal,
        headers: { Accept: "application/json" },
        body: new URLSearchParams({
          client_id: config.GITHUB_CLIENT_ID,
          client_secret: config.GITHUB_CLIENT_SECRET,
          redirect_uri: redirectUri,
          code, code_verifier: verifier,
        }),
      });
      if (!exchange.ok) throw new Error("Code exchange failed.");
      const token = tokenSchema.parse(await exchange.json());
      const profile = await request("https://api.github.com/user", {
        redirect: "error", signal,
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: "Bearer " + token.access_token,
          "User-Agent": "GreatBot",
        },
      });
      if (!profile.ok) throw new Error("Identity lookup failed.");
      return profileSchema.parse(await profile.json());
    },
  };
}
