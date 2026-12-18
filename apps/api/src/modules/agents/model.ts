import { Schema } from "mongoose";

export const agentProfileSchema = new Schema({
  ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true, immutable: true },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  instructions: { type: String, required: true, trim: true, maxlength: 800 },
  enabled: { type: Boolean, required: true, default: true },
  memories: [{ text: { type: String, trim: true, required: true, maxlength: 200 } }],
  tools: {
    type: [String], enum: ["github.read"], default: ["github.read"], immutable: true,
    validate: (tools: string[]) => tools.length === 1,
  },
}, { timestamps: true, strict: "throw", versionKey: false });

agentProfileSchema.index({ ownerId: 1, enabled: 1 });
agentProfileSchema.index({ ownerId: 1, createdAt: -1, _id: -1 });
