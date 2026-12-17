import { repositorySchema } from "@greatbot/shared";
import { z } from "zod";

const flag = z.enum(["true", "false"]).default("false").transform(value => value === "true");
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
  SCHEDULES_ENABLED: flag,
  GOOGLE_API_KEY: z.string().trim().optional(),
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

export type Config = z.infer<typeof schema>;

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const production = env.NODE_ENV === "production";
  const result = schema.safeParse({
    ...env,
    APP_ORIGIN: env.APP_ORIGIN ?? (production ? undefined : "http://localhost:5173"),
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
  return result.data;
}

export const config = loadConfig(process.env);
