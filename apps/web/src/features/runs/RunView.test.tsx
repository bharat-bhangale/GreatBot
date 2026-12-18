// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { RunView } from "./RunView.tsx";
import { ReportView } from "./ReportView.tsx";

const id = "a".repeat(24);
const at = new Date().toISOString();
const detail = (status: string) => Response.json({
  id, taskId: id, agentId: id, status, trigger: "manual", scheduledFor: at, attempt: 1,
  stage: "claimed", startedAt: at, finishedAt: null, retryAt: null, errorCode: null, reportAvailable: false,
});
const page = (...seqs: number[]) => Response.json({
  items: seqs.map(seq => ({ seq, createdAt: at, message: "Stage " + seq, stage: "claimed", level: "info", attempt: 1 })),
  nextAfter: seqs.at(-1) ?? 0,
});
const send = vi.fn<typeof fetch>();
const check = vi.fn();
let root: ReturnType<typeof createRoot>;
const render = () => act(async () => root.render(<RunView id={id} recheck={check} />));
const tick = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", send.mockReset());
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

const renderReport = () => act(async () => root.render(<ReportView id={id} repos={["example/repo"]} recheck={check} />));
const report = { mode: "ai", markdown: "<script>alert(1)</script> [bad](https://invalid.example)",
  windowEnd: at, sources: [], truncated: false };

it("links only to mapped GitHub records and provides selectable text without clipboard access", async () => {
  const url = "https://github.com/example/repo/issues/3";
  send.mockResolvedValueOnce(Response.json({ ...report, sources: [
    { id: "issue-3", timestamp: at, url },
    { id: "issue-4", timestamp: at, url: "https://github.com/other/repo/issues/4" },
    { id: "issue-5", timestamp: at, url },
  ] }));
  await renderReport();
  expect(document.querySelectorAll("a")).toHaveLength(1);
  expect(document.querySelector("a")?.href).toBe(url);
  expect(document.querySelector("script")).toBeNull();
  expect(document.body.textContent).toContain(report.markdown);
  await act(async () => document.querySelector("button")!.click());
  expect(document.querySelector("textarea")?.value).toContain(url);
});

it.each([["empty", "No matching activity"], ["source_list", "Source list only"]])("labels %s after retry", async (mode, title) => {
  send.mockResolvedValueOnce(new Response(null, { status: 409 }))
    .mockResolvedValueOnce(Response.json({ ...report, mode, markdown: "Example" }));
  await renderReport();
  expect(document.body.textContent).toContain("Report not ready");
  await act(async () => document.querySelector("button")!.click());
  expect(document.body.textContent).toContain(title);
});

it("shows the failure without requesting a missing report", async () => {
  send.mockResolvedValueOnce(detail("failed")).mockResolvedValueOnce(page());
  await render();
  expect(document.body.textContent).toContain("No report");
  expect(send).toHaveBeenCalledTimes(2);
});

it("loads directly, pauses while hidden, merges gaps and stops after terminal reconciliation", async () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  send.mockResolvedValueOnce(detail("running")).mockResolvedValueOnce(page(1, 3));
  await render();
  hidden.mockReturnValue(true);
  await tick(9000);
  expect(send).toHaveBeenCalledTimes(2);
  hidden.mockReturnValue(false);
  send.mockResolvedValueOnce(detail("retry_wait")).mockResolvedValueOnce(page(3));
  await act(async () => { window.dispatchEvent(new Event("focus")); });
  expect(String(send.mock.calls[3]?.[0])).toContain("after=3");
  await tick(14_999);
  expect(send).toHaveBeenCalledTimes(4);
  send.mockResolvedValueOnce(detail("succeeded")).mockResolvedValueOnce(page(1, 2, 3));
  await tick(1);
  expect(String(send.mock.calls[5]?.[0])).toContain("after=0");
  expect(document.querySelectorAll("li")).toHaveLength(3);
  await tick(60_000);
  expect(send).toHaveBeenCalledTimes(6);
});

it("bounds recurring run-screen traffic over one minute in each visibility and terminal state", async () => {
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  let status = "running";
  send.mockImplementation(async url => String(url).includes("/events?") ? page(1) : detail(status));
  await render();
  expect(send).toHaveBeenCalledTimes(2);
  send.mockClear();
  await tick(60_000);
  expect(send).toHaveBeenCalledTimes(40);
  hidden.mockReturnValue(true);
  send.mockClear();
  await tick(60_000);
  expect(send).not.toHaveBeenCalled();
  hidden.mockReturnValue(false);
  status = "succeeded";
  await act(async () => { document.dispatchEvent(new Event("visibilitychange")); });
  expect(send).toHaveBeenCalledTimes(2);
  send.mockClear();
  await tick(60_000);
  expect(send).not.toHaveBeenCalled();
});

it("recovers from disconnect, respects server backoff and stops when access is denied", async () => {
  send.mockRejectedValueOnce(new TypeError()).mockResolvedValueOnce(new Response(null, {
    status: 429, headers: { "Retry-After": "10" },
  })).mockResolvedValueOnce(detail("running")).mockResolvedValueOnce(page(1))
    .mockResolvedValueOnce(new Response(null, { status: 403 }));
  await render();
  expect(document.body.textContent).toContain("Connection interrupted");
  await tick(12_999);
  expect(send).toHaveBeenCalledTimes(2);
  await tick(1);
  expect(document.body.textContent).toContain("Stage 1");
  await tick(30_000);
  expect(check).toHaveBeenCalledOnce();
  expect(send).toHaveBeenCalledTimes(5);
  expect(document.body.textContent).not.toContain("Stage 1");
});
