// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RecentRuns } from "./RecentRuns.tsx";
import { WorkspaceSession } from "../../services/api.ts";

it("binds polls to the initial session and deduplicates out-of-order completions across reloads", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  const recheck = vi.fn();
  const session = { csrfToken: "x".repeat(43) };
  const send = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", send);
  const item = (letter: string, status: string) => ({
    id: letter.repeat(24), agentId: "c".repeat(24), taskId: "d".repeat(24),
    scheduledFor: new Date().toISOString(), trigger: "daily", status,
  });
  const page = (status: string) => Response.json({
    items: [item("a", "succeeded"), item("b", status)], nextCursor: null,
  });
  const render = (key: string, owner = "one") => act(async () => root.render(
    <WorkspaceSession.Provider value={session}>
      <RecentRuns key={key} owner={owner} recheck={recheck} />
    </WorkspaceSession.Provider>));
  const tick = () => act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
  try {
    send.mockResolvedValueOnce(page("running")).mockResolvedValueOnce(page("partial")).mockResolvedValueOnce(page("partial"));
    await render("first");
    expect(document.body.textContent).toContain("1 unseen");
    await act(async () => document.querySelector<HTMLButtonElement>("details button")!.click());
    expect(document.querySelectorAll("a.run-link")).toHaveLength(2);
    await tick();
    await tick();
    expect(document.querySelectorAll("details a")).toHaveLength(1);
    expect(document.querySelector("details a")?.textContent).toContain("Partial result");
    for (const [, options] of send.mock.calls) {
      expect(new Headers(options?.headers).get("X-CSRF-Token") === session.csrfToken).toBe(true);
    }
    send.mockResolvedValueOnce(page("failed"));
    await render("reload");
    expect(document.body.textContent).toContain("1 unseen");
    send.mockResolvedValueOnce(new Response(null, { status: 403 }));
    await tick();
    expect(recheck).toHaveBeenCalledOnce();
    send.mockResolvedValueOnce(page("cancelled"));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Blocked"); });
    await render("second", "two");
    expect(document.body.textContent).toContain("2 unseen");
    await act(async () => document.querySelector<HTMLButtonElement>("details button")!.click());
    expect(document.body.textContent).toContain("1 unseen");
    expect(document.body.textContent).toContain("temporary");
  } finally {
    await act(async () => root.unmount());
    document.body.replaceChildren();
    vi.restoreAllMocks();
    localStorage.removeItem("greatbot.seen.one");
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});

it("isolates history failures, retries and replaces state on an account change", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const send = vi.fn().mockRejectedValueOnce(new Error());
  vi.stubGlobal("fetch", send);
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  const recheck = vi.fn();
  try {
    await act(async () => root.render(<RecentRuns key="a" owner="a" recheck={recheck} />));
    expect(document.body.textContent).toContain("Retry history");
    const id = "a".repeat(24);
    send.mockResolvedValueOnce(Response.json({ items: [{ id, taskId: id, agentId: id, trigger: "manual",
      status: "queued", scheduledFor: new Date().toISOString() }], nextCursor: null }));
    await act(async () => document.querySelector("button")!.click());
    expect(document.querySelector("a")?.hash).toBe("#/runs/" + id);
    send.mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }));
    await act(async () => root.render(<RecentRuns key="b" owner="b" recheck={recheck} />));
    expect(document.body.textContent).toContain("Start with an agent");
    expect(document.querySelector("a")).toBeNull();
  } finally {
    await act(async () => root.unmount());
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  }
});
