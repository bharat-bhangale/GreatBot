// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RecentRuns } from "./RecentRuns.tsx";

it("isolates history failures, retries and replaces state on an account change", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const send = vi.fn().mockRejectedValueOnce(new Error());
  vi.stubGlobal("fetch", send);
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  const recheck = vi.fn();
  try {
    await act(async () => root.render(<RecentRuns key="a" recheck={recheck} />));
    expect(document.body.textContent).toContain("Retry history");
    const id = "a".repeat(24);
    send.mockResolvedValueOnce(Response.json({ items: [{ id, taskId: id, agentId: id, trigger: "manual",
      status: "queued", scheduledFor: new Date().toISOString() }], nextCursor: null }));
    await act(async () => document.querySelector("button")!.click());
    expect(document.querySelector("a")?.hash).toBe("#/runs/" + id);
    send.mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }));
    await act(async () => root.render(<RecentRuns key="b" recheck={recheck} />));
    expect(document.body.textContent).toContain("Start with an agent");
    expect(document.querySelector("a")).toBeNull();
  } finally {
    await act(async () => root.unmount());
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  }
});
