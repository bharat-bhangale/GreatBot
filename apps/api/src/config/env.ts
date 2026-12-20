import { repositorySchema } from "@greatbot/shared";
import { z } from "zod";

const flag = z.enum(["true", "false"]).default("false").transform(value => value === "true");
export const supportedModel = z.enum(["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"]);
const limit = (max: number) => z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(z.int().max(max)).optional();
const authSchema = z.object({
  GITHUB_CLIENT_ID: z.string().trim().min(1),
  GITHUB_CLIENT_SECRET: z.string().trim().min(1),
  SESSION_SECRET: z.string().trim().min(32),
  ALLOWED_GITHUB_IDS: z.string().transform(value => value.split(","))
    .pipe(z.array(z.string().regex(/^[1-9][0-9]*$/))),
  MONGODB_URI: z.string().min(1),
});
const origin = z.string().refine(value =>
  /^https?:\/\/[^/\\?#@\s]+\/?$/i.test(value) && URL.canParse(value)
).transform(value => new URL(value).origin);

const schema = z.object({
  APP_ORIGIN: origin,
  ALLOWED_REPOS: z.string().transform(value => value.split(",")).pipe(z.array(repositorySchema)).optional(),
  MONGODB_URI: z.string().trim()
    .regex(/^mongodb(?:\+srv)?:\/\/[^/?#\s]+\/[^/?#\s]+(?:\?[^#\s]*)?$/)
    .optional(),
  PORT: z.string().regex(/^\d+$/).default("3000").transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
  AI_ENABLED: flag,
  DIGEST_MODE: z.enum(["fixture", "github"]).optional(),
  AI_DAILY_LIMIT: limit(20),
  GITHUB_HOURLY_LIMIT: limit(30),
  SCHEDULES_ENABLED: flag,
  GOOGLE_API_KEY: z.string().trim().optional(),
  GEMINI_MODEL: supportedModel.optional(),
  GEMINI_SECONDARY_MODEL: supportedModel.optional(),
  AI_ELIGIBILITY_CONFIRMED: z.enum(["true", "false"]).optional().transform(value =>
    value === undefined ? undefined : value === "true"),
  INNGEST_EVENT_KEY: z.string().trim().optional(),
  INNGEST_SIGNING_KEY: z.string().trim().optional(),
}).superRefine((config, ctx) => {
  if (config.AI_ENABLED && !config.GOOGLE_API_KEY) {
    ctx.addIssue({ code: "custom", path: ["GOOGLE_API_KEY"], message: "Required for AI" });
  }
  if (config.SCHEDULES_ENABLED) {
    for (const key of ["INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY"] as const) {
      if (!config[key]) {
        ctx.addIssue({ code: "custom", path: [key], message: "Required for schedules" });
      }
    }
  }
});

export type AuthConfig = z.infer<typeof authSchema>;
export type Config = z.infer<typeof schema> & { auth?: AuthConfig };

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const hosted = env.VERCEL === "1";
  const production = hosted || env.NODE_ENV === "production";
  if (hosted && env.INNGEST_DEV !== undefined) throw new Error("Remove INNGEST_DEV on Vercel.");
  if (hosted && env.VERCEL_ENV !== "production" && [
    "MONGODB_URI", "GITHUB_CLIENT_ID", "GITHUB_CLIENT_SECRET", "SESSION_SECRET", "GOOGLE_API_KEY",
    "INNGEST_EVENT_KEY", "INNGEST_SIGNING_KEY",
  ].some(key => env[key] !== undefined)) throw new Error("Keep service credentials out of previews.");
  if (hosted && env.MONGODB_URI) {
    const uri = URL.canParse(env.MONGODB_URI) ? new URL(env.MONGODB_URI) : null;
    if (!uri || uri.protocol !== "mongodb+srv:" || !uri.hostname.endsWith(".mongodb.net") ||
        uri.pathname !== "/greatbot_production" ||
        [...uri.searchParams].some(([name, value]) => /^(tls|ssl)$/i.test(name) && value !== "true" ||
          /^(tlsinsecure|tlsallowinvalidcertificates|tlsallowinvalidhostnames)$/i.test(name))) {
      throw new Error("Use the dedicated Atlas SRV database with verified TLS.");
    }
  }
  const assigned = hosted && env.VERCEL_URL && !env.GITHUB_CLIENT_ID ? "https://" + env.VERCEL_URL : undefined;
  const result = schema.safeParse({
    ...env,
    APP_ORIGIN: env.APP_ORIGIN ?? assigned ?? (production ? undefined : "http://localhost:5173"),
  });
  if (!result.success) {
    // Zod diagnostics may include the original input. Only report known field names.
    const fields = new Set(result.error.issues.map(issue => issue.path[0]));
    const portHint = fields.has("PORT") ? " Set PORT to a number between 1 and 65535." : "";
    throw new Error(`Invalid or missing configuration: ${[...fields].join(", ")}.${portHint}`);
  }
  if (production && !result.data.APP_ORIGIN.startsWith("https://")) {
    throw new Error("APP_ORIGIN must use HTTPS in production.");
  }
  if (Object.keys(authSchema.shape).some(key => key !== "MONGODB_URI" && env[key] !== undefined)) {
    const auth = authSchema.safeParse({ ...env, MONGODB_URI: result.data.MONGODB_URI });
    if (!auth.success) {
      const fields = new Set(auth.error.issues.map(issue => issue.path[0]));
      throw new Error(`Invalid or missing sign-in configuration: ${[...fields].join(", ")}.`);
    }
    return { ...result.data, auth: auth.data };
  }
  return result.data;
}

export const config = loadConfig(process.env);
