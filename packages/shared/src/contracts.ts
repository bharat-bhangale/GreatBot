import { z } from "zod";

export const objectIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const runStatusSchema = z.enum([
  "queued", "running", "retry_wait", "succeeded", "partial", "failed", "cancelled",
]);
export type RunStatus = z.infer<typeof runStatusSchema>;
export const runReceiptSchema = z.strictObject({ runId: objectIdSchema, status: runStatusSchema });
export type RunReceipt = z.infer<typeof runReceiptSchema>;

const text = (limit: number) => z.string().trim().min(1).max(limit);
const version = z.int().positive();
export const createAgentSchema = z.strictObject({
  name: text(60),
  instructions: text(800),
});
export const updateAgentSchema = createAgentSchema.partial().extend({
  enabled: z.boolean().optional(),
}).refine(input => Object.values(input).some(value => value !== undefined), "Provide a change.");
export const agentSchema = createAgentSchema.extend({
  id: objectIdSchema,
  enabled: z.boolean(),
  tools: z.array(z.literal("github.read")).max(1),
});
export type CreateAgent = z.infer<typeof createAgentSchema>;
export type UpdateAgent = z.infer<typeof updateAgentSchema>;
export type Agent = z.infer<typeof agentSchema>;
export const agentPageSchema = z.strictObject({
  items: z.array(agentSchema),
  nextCursor: z.string().min(1).max(128).nullable(),
});
export type AgentPage = z.infer<typeof agentPageSchema>;

// Require the exact lower-case owner/repository pair, never a URL or a path.
export const repositorySchema = z.string().max(140).regex(
  /^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){0,38}\/(?!\.{1,2}$)[a-z0-9._-]{1,100}$/,
);
export const timeZoneSchema = z.string().min(1).max(100).refine(timeZone => {
  // Some runtimes also accept numeric offsets and ambiguous abbreviations like IST.
  if (timeZone === "UTC" || timeZone === "GMT") return true;
  if (!timeZone.includes("/")) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone });
    return true;
  } catch {
    return false;
  }
}, "Use an IANA time zone.");

const dailyTime = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5][05]$/);
const daily = { time: dailyTime, timeZone: timeZoneSchema };
export const updateScheduleSchema = z.discriminatedUnion("enabled", [
  z.strictObject({ version, enabled: z.literal(true), ...daily }),
  z.strictObject({ version, enabled: z.literal(false) }),
]);
export type UpdateSchedule = z.infer<typeof updateScheduleSchema>;

const taskFields = { title: text(100), goal: text(400) };
export function taskWriteSchemas(allowedRepos: readonly string[]) {
  const repo = repositorySchema.refine(value => allowedRepos.includes(value), "Select an approved repository.");
  const fields = z.strictObject({ ...taskFields, repo });
  return {
    create: fields.extend({ agentId: objectIdSchema }),
    update: fields.partial().extend({ version }).refine(
      input => input.title !== undefined || input.goal !== undefined || input.repo !== undefined,
      "Provide a change.",
    ),
  };
}
type TaskWrites = ReturnType<typeof taskWriteSchemas>;
export type CreateTask = z.infer<TaskWrites["create"]>;
export type UpdateTask = z.infer<TaskWrites["update"]>;

export const taskSchema = z.strictObject({
  id: objectIdSchema,
  agentId: objectIdSchema,
  ...taskFields,
  repo: repositorySchema,
  version,
  schedule: z.discriminatedUnion("enabled", [
    z.strictObject({ enabled: z.literal(true), ...daily, nextRunAt: z.iso.datetime() }),
    z.strictObject({
      enabled: z.literal(false), time: dailyTime.optional(), timeZone: timeZoneSchema.optional(), nextRunAt: z.null(),
    }),
  ]),
});
export type Task = z.infer<typeof taskSchema>;
export const taskPageSchema = z.strictObject({
  items: z.array(taskSchema),
  nextCursor: z.string().min(1).max(128).nullable(),
});
export type TaskPage = z.infer<typeof taskPageSchema>;

export const healthSchema = z.strictObject({ ok: z.literal(true) });
export const currentUserSchema = z.strictObject({
  id: objectIdSchema,
  displayName: text(100),
  csrfToken: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
  allowedRepos: z.array(repositorySchema),
  lastDispatchAt: z.iso.datetime().nullable(),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;
export const apiErrorSchema = z.strictObject({
  error: z.strictObject({
    code: z.string().max(64).regex(/^[A-Z][A-Z0-9_]*$/),
    message: text(200),
    retryable: z.boolean(),
    requestId: z.string().max(80).regex(/^[a-zA-Z0-9_-]+$/),
  }),
});
export type ApiError = z.infer<typeof apiErrorSchema>;
