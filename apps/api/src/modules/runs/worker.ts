import { objectIdSchema } from "@greatbot/shared";
import { Inngest } from "inngest";
import { serve } from "inngest/express";
import { z } from "zod";
import type { Config } from "../../config/env.ts";
import { connectDatabase } from "../../lib/database.ts";
import { executeAttempt } from "./execute.ts";

const payload = z.strictObject({ runId: objectIdSchema });

export function signedWorker(config: Config) {
  const { auth, INNGEST_SIGNING_KEY: signingKey } = config;
  if (!auth || !signingKey) return;
  const client = new Inngest({ id: "greatbot", isDev: false, signingKey });
  const executor = client.createFunction({
    id: "execute", triggers: { event: "greatbot/run.requested" }, retries: 0, concurrency: { limit: 2 },
  }, async ({ event, step }) => {
    const parsed = payload.safeParse(event.data);
    if (!parsed.success || event.name !== "greatbot/run.requested") return { status: "invalid" };
    return step.run("execute-attempt", async () => {
      try {
        return await executeAttempt(await connectDatabase(auth.MONGODB_URI), config, parsed.data.runId);
      } catch {
        throw new Error("Worker storage unavailable");
      }
    });
  });
  return serve({ client, functions: [executor] });
}
