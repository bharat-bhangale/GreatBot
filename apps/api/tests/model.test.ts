import { afterEach, expect, it, vi } from "vitest";
import { loadConfig } from "../src/config/env.ts";
import { createWriter, type Invoke } from "../src/modules/ai/model.ts";
import { LimitExceeded } from "../src/modules/usage/allowance.ts";

const config = loadConfig({ AI_ENABLED: "true", AI_ELIGIBILITY_CONFIRMED: "true", GOOGLE_API_KEY: "fixture-marker" });
const input = {
  instructions: "Use short bullets. Separate releases and issues.", goal: "List changes.",
  evidence: { releases: 0, issues: 1, items: [{ id: "issue-1", timestamp: "2026-12-18T10:00:00Z", labels: ["bug"] }] },
};
const output = { items: [{ sourceId: "issue-1", summary: "One bug update." }] };
const signal = new AbortController().signal;
afterEach(() => { vi.restoreAllMocks(); });

it("validates the configured model and explicit eligibility", () => {
  expect(() => loadConfig({ GEMINI_MODEL: "unsupported" })).toThrow("GEMINI_MODEL");
  expect(() => loadConfig({ AI_ELIGIBILITY_CONFIRMED: "yes" })).toThrow("AI_ELIGIBILITY_CONFIRMED");
});

it("passes bounded metadata to the injected model after reserving quota", async () => {
  const reserve = vi.fn(async () => {});
  const invoke = vi.fn<Invoke>(async () => output);
  const writer = createWriter(config, reserve, invoke);
  await expect(writer(input, signal)).resolves.toEqual(output);
  expect(reserve.mock.invocationCallOrder[0]!).toBeLessThan(invoke.mock.invocationCallOrder[0]!);
  const args = invoke.mock.calls[0]![0];
  expect(args).toMatchObject({ maxRetries: 0, maxOutputTokens: 1200, model: "gemini-3.5-flash-lite" });
  expect(JSON.parse(args.input)).toEqual(input);
  expect(JSON.stringify(args)).not.toContain("fixture-marker");
});

it("rejects disabled, unconfirmed, private or over-quota requests before invocation", async () => {
  const invoke = vi.fn<Invoke>();
  const reserve = vi.fn(async () => { throw new LimitExceeded(1); });
  for (const settings of [loadConfig({}), { ...config, AI_ELIGIBILITY_CONFIRMED: undefined }]) {
    await expect(createWriter(settings, reserve, invoke)(input, signal)).rejects.toThrow();
  }
  const writer = createWriter(config, reserve, invoke);
  for (const invalid of [{ ...input, goal: "private" }, { ...input, token: "marker" },
    { ...input, evidence: { ...input.evidence, items: [{ ...input.evidence.items[0], body: "private" }] } }]) {
    await expect(writer(invalid, signal)).rejects.toMatchObject({ code: "INELIGIBLE" });
  }
  await expect(writer(input, AbortSignal.abort())).rejects.toMatchObject({ code: "CANCELLED" });
  expect(reserve).not.toHaveBeenCalled();
  await expect(writer(input, signal)).rejects.toMatchObject({ code: "QUOTA" });
  expect(invoke).not.toHaveBeenCalled();
});

it("maps errors without echoing provider bodies and aborts even if an adapter hangs", async () => {
  const invoke = vi.fn<Invoke>().mockResolvedValueOnce({ items: [] })
    .mockRejectedValueOnce(Object.assign(new Error("fixture-marker"), { status: 429 }))
    .mockRejectedValueOnce(Object.assign(new Error("fixture-marker"), { status: 503, model: "gemini-3.5-flash-lite" }))
    .mockImplementationOnce(() => new Promise(() => {}));
  const writer = createWriter(config, async () => {}, invoke);
  for (const code of ["INVALID_OUTPUT", "QUOTA", "MODEL_UNAVAILABLE"]) {
    await expect(writer(input, signal)).rejects.toMatchObject({ code, message: code });
  }
  const timeout = vi.spyOn(AbortSignal, "timeout").mockImplementationOnce(ms => {
    expect(ms).toBe(30_000);
    const controller = new AbortController();
    setTimeout(() => controller.abort(), 5);
    return controller.signal;
  });
  await expect(writer(input, signal)).rejects.toMatchObject({ code: "TIMEOUT" });
  expect(timeout).toHaveBeenCalledOnce();
  expect(invoke.mock.calls.at(-1)?.[0].signal.aborted).toBe(true);
});
