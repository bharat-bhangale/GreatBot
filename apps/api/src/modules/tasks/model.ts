import { Schema } from "mongoose";

export const taskSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  agentId: { type: Schema.Types.ObjectId, ref: "Agent", required: true },
  title: { type: String, required: true, trim: true, maxlength: 100 },
  repo: { type: String, required: true, trim: true },
  goal: { type: String, required: true, trim: true, maxlength: 400 },
  version: { type: Number, required: true, default: 1, min: 1 },
  schedule: {
    enabled: { type: Boolean, default: false },
    time: String,
    timeZone: String,
    nextRunAt: { type: Date, default: null },
  },
}, { timestamps: true, strict: "throw", versionKey: false });

taskSchema.index({ ownerId: 1, agentId: 1 });
taskSchema.index({ ownerId: 1, createdAt: -1, _id: -1 });
taskSchema.index({ "schedule.enabled": 1, "schedule.nextRunAt": 1 });
