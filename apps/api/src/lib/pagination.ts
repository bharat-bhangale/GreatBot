import { objectIdSchema } from "@greatbot/shared";
import type { Types } from "mongoose";
import { z } from "zod";

export const listQuery = z.strictObject({
  limit: z.string().regex(/^(?:[1-9]|[1-4][0-9]|50)$/).transform(Number).default(20),
  cursor: z.base64url().min(1).max(128)
    .transform(value => Buffer.from(value, "base64url").toString("utf8").split("|"))
    .pipe(z.tuple([z.iso.datetime(), objectIdSchema])).optional(),
});

export function beforeCursor(cursor: z.infer<typeof listQuery>["cursor"]) {
  if (!cursor) return {};
  const [timestamp, id] = cursor;
  const createdAt = new Date(timestamp);
  return { $or: [{ createdAt: { $lt: createdAt } }, { createdAt, _id: { $lt: id } }] };
}

export function pageOf<T extends { createdAt: Date; _id: Types.ObjectId }, U>(
  records: T[], limit: number, serialize: (record: T) => U,
) {
  const page = records.slice(0, limit);
  const last = page.at(-1);
  const nextCursor = last && records.length > limit
    ? Buffer.from(last.createdAt.toISOString() + "|" + last._id.toHexString()).toString("base64url")
    : null;
  return { items: page.map(serialize), nextCursor };
}
