import { Schema } from "mongoose";

// One document owns both roles. A pending request is invisible to history until its answer is committed.
export const exchangeSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  agentId: { type: Schema.Types.ObjectId, ref: "Agent", required: true, immutable: true },
  runId: { type: Schema.Types.ObjectId, ref: "Run", required: true },
  requestKey: { type: String, required: true, immutable: true },
  question: { type: String, maxlength: 1000, required: true },
  answer: { type: String, maxlength: 2500 },
  sources: [new Schema({
    id: { type: String, required: true }, url: { type: String, required: true }, timestamp: { type: String, required: true },
  }, { _id: false, strict: "throw" })],
  claimId: String, leaseUntil: Date, expiresAt: { type: Date, required: true },
}, { timestamps: true, strict: "throw", versionKey: false });
exchangeSchema.index({ ownerId: 1, agentId: 1, requestKey: 1 }, { unique: true });
exchangeSchema.index({ ownerId: 1, agentId: 1, createdAt: -1, _id: -1 });
exchangeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
