// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { Sample } from "./Sample.tsx";

it("filters the public example locally without requesting a session", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  const root = createRoot(document.body.appendChild(document.createElement("div")));
  try {
    await act(async () => root.render(<Sample />));
    for (const [index, count] of [[1, 1], [2, 2], [0, 3]] as const) {
      await act(async () => document.querySelectorAll("button")[index]!.click());
      expect(document.querySelectorAll("article")).toHaveLength(count);
      expect(document.body.textContent).toContain("Sample data");
    }
    expect(fetch).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    document.body.replaceChildren();
    vi.unstubAllGlobals();
  }
});
