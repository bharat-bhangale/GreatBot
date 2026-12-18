import { runStageSchema, runStatusSchema } from "@greatbot/shared";
import { Schema } from "mongoose";

export const runSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  taskId: { type: Schema.Types.ObjectId, ref: "Task", required: true, immutable: true },
  agentId: { type: Schema.Types.ObjectId, ref: "Agent", required: true, immutable: true },
  key: { type: String, required: true, immutable: true },
  trigger: { type: String, enum: ["manual", "daily"], required: true },
  scheduledFor: { type: Date, required: true },
  skipped: { type: Number, min: 0 },
  snapshot: {
    taskVersion: { type: Number, required: true, min: 1 },
    repo: { type: String, required: true },
    goal: { type: String, required: true, maxlength: 400 },
    instructions: { type: String, required: true, maxlength: 800 },
  },
  status: {
    type: String,
    enum: runStatusSchema.options,
    required: true,
    default: "queued",
  },
  attempt: { type: Number, default: 0, min: 0 },
  dispatchGeneration: { type: Number, default: 0, min: 0 },
  eventSeq: { type: Number, default: 0, min: 0 },
  stage: { type: String, enum: runStageSchema.options },
  dispatchAt: Date,
  dispatchReservedAt: Date,
  retryAt: Date,
  leaseUntil: Date,
  claimId: String,
  startedAt: Date,
  finishedAt: Date,
  report: { type: new Schema({
    mode: { type: String, enum: ["fixture", "ai", "empty", "source_list"], required: true },
    reason: String,
    missing: { type: String, enum: ["issues", "releases"] },
    markdown: { type: String, required: true, maxlength: 4000 },
    windowStart: Date,
    windowEnd: { type: Date, required: true },
    truncated: { type: Boolean, default: false },
    sources: [new Schema({
      id: { type: String, required: true }, url: { type: String, required: true },
      timestamp: { type: String, required: true },
    }, { _id: false, strict: "throw" })],
  }, { _id: false, strict: "throw" }) },
  usage: { model: String, elapsedMs: Number },
  errorCode: String,
  expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + 30 * 86_400_000) },
}, { timestamps: true, strict: "throw", versionKey: false });

runSchema.index({ ownerId: 1, key: 1 }, { unique: true });
runSchema.index({ ownerId: 1, createdAt: -1, _id: -1 });
runSchema.index({ status: 1, leaseUntil: 1 });
runSchema.index({ status: 1, dispatchAt: 1 });
runSchema.index({ status: 1, retryAt: 1 });
runSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
