import { randomUUID } from "node:crypto";
import { demoQuestion, messageInput, messagePair, messagePage, type Report } from "@greatbot/shared";
import { Router } from "express";
import type { Config } from "../../config/env.ts";
import type { Database } from "../../lib/database.ts";
import { ownedResource, requireOwned } from "../../lib/ownership.ts";
import { beforeCursor, listQuery, pageOf } from "../../lib/pagination.ts";
import { agentDisabled, authForbidden, chatBusy, reportNotReady, routeNotFound } from "../../middleware/errors.ts";
import { workspaceContext } from "../../middleware/workspace.ts";
import { currentPreferences } from "../agents/memories.ts";
import { safeSummary } from "../ai/digest.ts";
import { createWriter, ModelError, type Invoke } from "../ai/model.ts";
import { reserveChat, reserveModel, serviceDisabled } from "../usage/allowance.ts";

type Exchange = ReturnType<Database["Exchange"]["hydrate"]>;
function pair(row: Exchange) {
  const sources = row.sources.map(({ id, timestamp, url }) => ({ id, timestamp, url }));
  return messagePair.parse({ items: [
    { role: "user", text: row.question }, { role: "assistant", text: row.answer, sources },
  ] });
}

export function chatRoutes(db: Database, config: Config, invoke?: Invoke) {
  const router = Router();
  const path = "/:id/messages";
  router.get(path, async (req, res) => {
    const { cursor, limit } = listQuery.parse(req.query);
    const owner = ownedResource(workspaceContext(res), req.params.id);
    requireOwned(await db.Agent.exists(owner));
    const rows = await db.Exchange.find({
      ownerId: owner.ownerId, agentId: owner._id, expiresAt: { $gt: new Date() }, answer: { $exists: true },
      ...beforeCursor(cursor),
    }).sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
    const page = pageOf(rows, limit, pair);
    res.json(messagePage.parse({ ...page, items: page.items.flatMap(item => item.items) }));
  });

  router.post(path, async (req, res) => {
    const { text, requestKey } = messageInput.parse(req.body);
    demoQuestion.parse(text);
    const owner = ownedResource(workspaceContext(res), req.params.id);
    const agent = requireOwned(await db.Agent.findOne(owner));
    if (!agent.enabled) throw agentDisabled;
    const scope = { ownerId: agent.ownerId, agentId: agent._id };
    const identity = { ...scope, requestKey };
    const now = new Date();
    const previous = await db.Exchange.findOne(identity);
    if (previous) {
      if (previous.question !== text || previous.expiresAt <= now) throw chatBusy;
      if (previous.answer) return res.status(201).json(pair(previous));
      if (previous.leaseUntil && previous.leaseUntil > now) throw chatBusy;
    }
    if (!config.AI_ENABLED || !config.AI_ELIGIBILITY_CONFIRMED || !config.GOOGLE_API_KEY) throw serviceDisabled;
    const run = await db.Run.findOne({
      ...scope, expiresAt: { $gt: now }, report: { $exists: true }, status: { $in: ["succeeded", "partial"] },
    }).sort({ finishedAt: -1, _id: -1 });
    if (!run?.report) throw reportNotReady;
    const report = run.report;
    const claimId = randomUUID();
    await reserveChat(db, config, owner.ownerId, agent.id + ":" + requestKey);
    const claim = await db.Exchange.findOneAndUpdate({
      ...identity, answer: { $exists: false }, leaseUntil: { $lte: now }, question: text,
    }, {
      $set: { leaseUntil: new Date(now.getTime() + 45_000), claimId, runId: run._id },
      $setOnInsert: { expiresAt: new Date(now.getTime() + 7 * 86_400_000) },
    }, { upsert: true, returnDocument: "after" }).orFail();
    const guard = { ...identity, _id: claim._id, claimId };
    const authorize = async () => {
      const login = req.session.login;
      if (!login || login.expiresAt <= Date.now() || !config.auth ||
          !await db.sessions.findOne({ _id: req.sessionID }, { projection: { _id: 1 } }) ||
          !await db.User.exists({ _id: owner.ownerId, githubId: { $in: config.auth.ALLOWED_GITHUB_IDS } })) {
        throw authForbidden;
      }
      if (!run.snapshot || !config.ALLOWED_REPOS?.includes(run.snapshot.repo)) throw reportNotReady;
      if (!await db.Agent.exists({ ...owner, enabled: true })) throw agentDisabled;
    };
    try {
      const history = await db.Exchange.find({
        ...scope, expiresAt: { $gt: now }, answer: { $exists: true },
      }).sort({ createdAt: -1, _id: -1 }).limit(3);
      const preferences = await currentPreferences(db, agent.ownerId, agent._id);
      const writer = createWriter(config, () => reserveModel(db, config), invoke, authorize);
      const answer = await writer({
        question: text, preferences,
        report: { mode: report.mode, truncated: report.truncated, missing: report.missing,
          windowEnd: report.windowEnd.toISOString(), items: report.sources.map(({ id, timestamp }) => ({ id, timestamp })) },
        history: history.reverse().flatMap(item => [
          { role: "user", question: item.question },
          { role: "assistant", sourceIds: item.sources.map(source => source.id) },
        ]),
      }, AbortSignal.timeout(35_000));
      const sources: Report["sources"] = [];
      const lines = answer.items.map(({ sourceId, summary }) => {
        if (!safeSummary(summary)) throw new ModelError("INVALID_OUTPUT");
        if (sourceId === "report") return summary;
        const source = report.sources.find(item => item.id === sourceId);
        if (!source) throw new ModelError("INVALID_OUTPUT");
        sources.push({ id: source.id, url: source.url, timestamp: source.timestamp });
        return summary + " [" + sources.length + "]";
      });
      await authorize();
      const saved = await db.Exchange.findOneAndUpdate({ ...guard, leaseUntil: { $gt: new Date() } }, {
        $set: { answer: lines.join("\n"), sources }, $unset: { claimId: 1, leaseUntil: 1 },
      }, { runValidators: true, returnDocument: "after" });
      if (!saved) throw routeNotFound;
      res.status(201).json(pair(saved));
    } catch (error) {
      await db.Exchange.deleteOne({ ...guard, answer: { $exists: false } });
      throw error;
    }
  });
  return router;
}
