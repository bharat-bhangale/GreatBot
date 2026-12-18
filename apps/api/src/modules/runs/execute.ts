import { randomUUID } from "node:crypto";
import { objectIdSchema } from "@greatbot/shared";
import type { Config } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { recordStage } from "./activity.ts";
import { digest, type DigestInputs } from "../ai/digest.ts";
import { SourceError } from "../ai/policy.ts";

type Claim = ReturnType<Database["Run"]["hydrate"]>;
export type Runner = (run: Claim, signal: AbortSignal) => Promise<string>;
const fixture: Runner = async () => "Fixture digest. No GitHub or AI requests were made.";

async function eligible(db: Database, config: Config, run: Claim) {
  const { ownerId, agentId, taskId, snapshot } = run;
  if (!snapshot || !config.auth || !config.ALLOWED_REPOS?.includes(snapshot.repo)) return false;
  const daily = run.trigger === "daily";
  if (daily && !config.SCHEDULES_ENABLED) return false;
  const [user, agent, task] = await Promise.all([
    db.User.exists({ _id: ownerId, githubId: { $in: config.auth.ALLOWED_GITHUB_IDS } }),
    db.Agent.exists({ _id: agentId, ownerId, enabled: true, tools: "github.read" }),
    db.Task.exists({ _id: taskId, ownerId, agentId, ...(daily && {
      version: snapshot.taskVersion, "schedule.enabled": true, "schedule.slot": { $in: [0, 1, 2] },
    }) }),
  ]);
  return Boolean(user && agent && task);
}

export async function executeAttempt(db: Database, config: Config, id: string, runner: Runner = fixture, inputs?: DigestInputs) {
  const now = new Date();
  const claimId = randomUUID();
  const run = await db.Run.findOneAndUpdate({
    _id: objectIdSchema.parse(id), status: "queued", expiresAt: { $gt: now }, attempt: { $lt: 3 },
  }, {
    $inc: { attempt: 1 },
    $set: { status: "running", stage: "claimed", claimId, startedAt: now, leaseUntil: new Date(now.getTime() + 120_000) },
  }, { returnDocument: "after" });
  if (!run) return { status: "ignored" };
  const { attempt } = run;
  await recordStage(db, id, attempt, "claimed", claimId);

  async function finish(status: "succeeded" | "partial" | "failed" | "cancelled", fields: object = {}) {
    const finishedAt = new Date();
    const result = await db.Run.updateOne({
      _id: id, claimId, attempt, status: "running", leaseUntil: { $gt: finishedAt },
      expiresAt: { $gt: finishedAt },
    }, {
      $set: { status, finishedAt, ...fields }, $unset: { claimId: 1, leaseUntil: 1 },
    }, { runValidators: true });
    if (!result.modifiedCount) return { status: "stale" };
    await recordStage(db, id, attempt, status === "succeeded" ? "completed" : status);
    return { status };
  }

  const signal = AbortSignal.timeout(90_000);
  try {
    if (!await eligible(db, config, run)) return finish("cancelled");
    const deadline = new Promise<never>((_, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason), { once: true });
    });
    signal.throwIfAborted();
    const work = config.DIGEST_MODE === "github"
      ? digest(db, config, run, signal, async () => {
        signal.throwIfAborted();
        const active = await db.Run.exists({ _id: id, claimId, attempt, status: "running", leaseUntil: { $gt: new Date() } });
        if (!active || !await eligible(db, config, run)) throw new Error("Claim no longer eligible");
      }, inputs)
      : runner(run, signal).then(markdown => ({ report: { mode: "fixture", markdown, windowEnd: run.scheduledFor } }));
    const result = await Promise.race([work, deadline]);
    if (!await eligible(db, config, run)) return finish("cancelled");
    signal.throwIfAborted();
    return finish(result.report.mode === "source_list" ? "partial" : "succeeded", result);
  } catch (error) {
    if (error instanceof SourceError) return finish("failed", { errorCode: error.code });
    return finish("failed", { errorCode: signal.aborted ? "DEADLINE" : "EXECUTION_FAILED" });
  }
}
