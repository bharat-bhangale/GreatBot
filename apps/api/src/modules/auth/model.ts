import { Schema } from "mongoose";

export const userSchema = new Schema({
  githubId: { type: String, required: true, immutable: true, match: /^[1-9][0-9]*$/ },
  displayName: { type: String, required: true, maxlength: 100 },
  lastLoginAt: { type: Date, required: true },
}, { timestamps: true, strict: "throw", versionKey: false });

userSchema.index({ githubId: 1 }, { unique: true });
