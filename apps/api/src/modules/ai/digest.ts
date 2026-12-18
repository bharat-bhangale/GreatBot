import { reportSchema, type Report } from "@greatbot/shared";
import type { Config } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { modelEvidence, readGitHub, type Evidence } from "../github/reader.ts";
import { recordStage } from "../runs/activity.ts";
import { reserveGitHub, reserveModel } from "../usage/allowance.ts";
import { createWriter, ModelError, type Invoke } from "./model.ts";
import { sourceReport } from "./policy.ts";
import { currentPreferences } from "../agents/memories.ts";

type Draft = Awaited<ReturnType<ReturnType<typeof createWriter>>>;
export type DigestResult = { report: Report; usage: { model?: string; elapsedMs: number } };
export type DigestInputs = { request?: typeof fetch; invoke?: Invoke };

export function safeSummary(summary: string) {
  return !/[<>[\]\r\n]|\/\/|(?:data|javascript|mailto):|www\.|\b[a-z0-9-]+\.[a-z]{2,}\b/i.test(summary);
}

export function buildReport(evidence: Evidence, draft: Draft, sample: boolean): Report {
  const known = new Map([...evidence.releases.items, ...evidence.issues.items].map(item => [item.id, item]));
  const sources: Report["sources"] = [];
  const lines: string[] = [];
  for (const { sourceId, summary } of draft.items) {
    const source = known.get(sourceId);
    if (!source || !safeSummary(summary)) {
      throw new ModelError("INVALID_OUTPUT");
    }
    if (sources.some(item => item.id === sourceId)) continue;
    const { id, url, timestamp } = source;
    sources.push({ id, url, timestamp });
    lines.push(`- ${summary} [${sources.length}]`);
  }
  return reportSchema.parse({
    mode: sample ? "fixture" : "ai", markdown: lines.join("\n"), sources,
    windowStart: evidence.start, windowEnd: evidence.end,
    truncated: evidence.releases.truncated || evidence.issues.truncated || sources.length < known.size,
  });
}

export async function digest(
  db: Database, config: Config, run: ReturnType<Database["Run"]["hydrate"]>, signal: AbortSignal,
  recheck: () => Promise<void>, injected: DigestInputs = {},
): Promise<DigestResult> {
  const started = Date.now();
  const { snapshot, attempt, claimId } = run;
  if (!snapshot || !claimId) throw new Error("Incomplete claim");
  await recordStage(db, run.id, attempt, "fetching", claimId);
  const evidence = await readGitHub(config.ALLOWED_REPOS ?? [], snapshot.repo, run.scheduledFor, signal,
    async () => { await recheck(); await reserveGitHub(db, config); }, injected.request);
  const fallback = (reason?: string) => ({
    report: sourceReport(evidence, reason), usage: { elapsedMs: Date.now() - started },
  });
  if (evidence.issues.failure || evidence.releases.failure ||
      !evidence.releases.items.length && !evidence.issues.items.length) return fallback();
  const writer = createWriter(config, async () => {
    await recheck();
    await reserveModel(db, config);
    await recordStage(db, run.id, attempt, "summarizing", claimId);
  }, injected.invoke);
  const primary = config.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
  const secondary = config.GEMINI_SECONDARY_MODEL;
  const input = { instructions: snapshot.instructions, goal: snapshot.goal, evidence: modelEvidence(evidence) };
  const generate = async (model: typeof primary) => {
    const preferences = await currentPreferences(db, run.ownerId, run.agentId);
    const draft = await writer({ ...input, preferences }, signal, model);
    const sample = Boolean(injected.invoke || injected.request);
    return {
      report: buildReport(evidence, draft, sample),
      usage: { model: sample ? "fixture" : model, elapsedMs: Date.now() - started },
    };
  };
  try {
    try {
      return await generate(primary);
    } catch (error) {
      if (!(error instanceof ModelError) || error.code !== "MODEL_UNAVAILABLE" || !secondary || secondary === primary) {
        throw error;
      }
      return await generate(secondary);
    }
  } catch (error) {
    signal.throwIfAborted();
    if (!(error instanceof ModelError)) throw error;
    return fallback(error.code);
  }
}
