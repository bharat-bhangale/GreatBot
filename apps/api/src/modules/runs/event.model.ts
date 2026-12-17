import { Schema } from "mongoose";

export const eventSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  runId: { type: Schema.Types.ObjectId, ref: "Run", required: true, immutable: true },
  seq: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  stage: { type: String, required: true },
  ordinal: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  level: { type: String, enum: ["info", "warn", "error"], default: "info" },
  message: { type: String, required: true, maxlength: 500 },
  attempt: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  expiresAt: { type: Date, required: true, default: () => new Date(Date.now() + 30 * 86_400_000) },
}, { timestamps: true, strict: "throw", versionKey: false });

eventSchema.index({ ownerId: 1, runId: 1, seq: 1 });
eventSchema.index({ runId: 1, seq: 1 }, { unique: true });
eventSchema.index({ runId: 1, attempt: 1, stage: 1, ordinal: 1 }, { unique: true });
eventSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
