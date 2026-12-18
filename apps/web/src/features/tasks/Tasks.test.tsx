// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Tasks } from "./Tasks.tsx";

const user = {
  id: "1".repeat(24), displayName: "Alice", csrfToken: "t".repeat(43),
  allowedRepos: ["example/releases", "example/repo"], lastDispatchAt: null,
};
const agent = {
  id: "2".repeat(24), name: "Scout", enabled: true, instructions: "Group releases.", tools: ["github.read" as const],
};
const agents = { items: [agent, { ...agent, name: "Off", id: "3".repeat(24), enabled: false }], nextCursor: null };
const task = {
  id: "4".repeat(24), agentId: agent.id, title: "Digest", repo: "example/repo", goal: "List changes.",
  version: 1, schedule: { enabled: false, nextRunAt: null },
};
const send = vi.fn<typeof fetch>();
const recheck = vi.fn();
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", send.mockReset());
  recheck.mockReset();
  root = createRoot(document.body.appendChild(document.createElement("div")));
});
afterEach(async () => {
  await act(async () => root.unmount());
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

async function render(items = [task], profile = user, choices = agents) {
  send.mockResolvedValueOnce(Response.json({ items, nextCursor: null }));
  await act(async () => root.render(<Tasks user={profile} agents={choices} loadingAgents={false} recheck={recheck} />));
}

function button(text: string) {
  const found = [...document.querySelectorAll("button")].find(element => element.textContent === text);
  if (!found) throw new Error("Missing button " + text);
  return found;
}

async function click(text: string) {
  await act(async () => button(text).click());
}

it("defaults to Kolkata, preserves a conflicted schedule and shows the server occurrence", async () => {
  await render();
  await click("Schedule");
  send.mockResolvedValueOnce(new Response(null, { status: 409 }));
  await click("Enable daily");
  const daily = { enabled: true, time: "09:00", timeZone: "Asia/Kolkata" };
  expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({ ...daily, version: 1 });
  send.mockResolvedValueOnce(Response.json({ ...task, version: 2,
    schedule: { ...daily, nextRunAt: "2026-12-19T03:30:00.000Z" } }));
  await click("Reload task");
  expect(document.body.textContent).toContain("09:00 (Asia/Kolkata)");
});

it("offers enabled agents and approved repositories and prevents duplicate submissions", async () => {
  await render([]);
  expect(document.body.textContent).toContain("No tasks yet");
  await click("+ New task");
  const agentSelect = document.querySelector<HTMLSelectElement>("#task-agent")!;
  const repo = document.querySelector<HTMLSelectElement>("#task-repo")!;
  expect([...agentSelect.options].map(option => option.value)).toEqual(["", agent.id]);
  expect([...repo.options].map(option => option.value)).toEqual(["", ...user.allowedRepos]);
  await click("Create task");
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(4);
  expect(send).toHaveBeenCalledTimes(1);
  agentSelect.value = agent.id;
  repo.value = task.repo;
  document.querySelector("input")!.value = " Digest ";
  document.querySelector("textarea")!.value = task.goal;
  let finish!: (value: Response) => void;
  send.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
  const form = document.querySelector("form")!;
  await act(async () => { form.requestSubmit(); form.requestSubmit(); });
  expect(button("Saving…").disabled).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
  expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({
    title: task.title, goal: task.goal, repo: task.repo, agentId: agent.id,
  });
  await act(async () => finish(Response.json(task, { status: 201 })));
  expect(document.querySelector("article")?.textContent).toContain("Scout · example/repo");
  expect(document.body.textContent).toContain("No run started");
});

it("keeps the draft on conflict and failed reload, then edits from the latest version", async () => {
  await render();
  await click("Edit task");
  expect(document.querySelector<HTMLSelectElement>("#task-agent")!.disabled).toBe(true);
  const title = document.querySelector("input")!;
  title.value = "My draft";
  send.mockResolvedValueOnce(Response.json({ error: {
    code: "VERSION_CONFLICT", message: "Reload.", retryable: false, requestId: "req_1",
  } }, { status: 409 }));
  await click("Save changes");
  expect(title.value).toBe("My draft");
  expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({ title: "My draft", version: 1 });
  expect(document.body.textContent).toContain("changed elsewhere");
  send.mockRejectedValueOnce(new Error("offline"));
  await click("Reload latest");
  expect(document.querySelector("input")?.value).toBe("My draft");
  const latest = { ...task, title: "Other edit", version: 2 };
  send.mockResolvedValueOnce(Response.json(latest));
  await click("Reload latest");
  expect(String(send.mock.calls[3]?.[0])).toContain("/api/tasks/" + task.id);
  expect(document.querySelector("input")?.value).toBe("Other edit");
  document.querySelector("textarea")!.value = "New goal";
  send.mockResolvedValueOnce(Response.json({ ...latest, goal: "New goal", version: 3 }));
  await click("Save changes");
  expect(JSON.parse(String(send.mock.calls[4]?.[1]?.body))).toEqual({ goal: "New goal", version: 2 });
  expect(document.querySelector("article")?.textContent).toContain("New goal");
});

it("blocks creation when no repository or enabled profile is available", async () => {
  await render([], { ...user, allowedRepos: [] }, { items: [], nextCursor: null });
  expect(button("+ New task").disabled).toBe(true);
  expect(document.body.textContent).toContain("No approved repositories");
  expect(document.body.textContent).toContain("Create or enable an agent");
});

it("offers retry for a failed list and rechecks authorization on session loss", async () => {
  send.mockRejectedValueOnce(new Error("offline"));
  await act(async () => root.render(<Tasks user={user} agents={agents} loadingAgents={false} recheck={recheck} />));
  send.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await click("Retry");
  expect(recheck).toHaveBeenCalledOnce();
});

it("locks Run Now during rapid clicks, retries the same request and renews the key after acceptance", async () => {
  await render();
  let fail!: (reason: Error) => void;
  send.mockReturnValueOnce(new Promise((_, reject) => { fail = reject; }));
  const run = button("Run Now");
  await act(async () => { run.click(); run.click(); });
  expect(button("Queueing…").disabled).toBe(true);
  expect(send).toHaveBeenCalledTimes(2); // List and one POST.
  const [url, options] = send.mock.calls[1]!;
  expect(String(url)).toContain(`/api/tasks/${task.id}/runs`);
  expect(options).toMatchObject({ method: "POST", body: "{}" });
  expect(new Headers(options?.headers).get("X-CSRF-Token")).toBe(user.csrfToken);
  const key = (index: number) => new Headers(send.mock.calls[index]?.[1]?.headers).get("Idempotency-Key");
  expect(key(1)).toMatch(/^[a-f0-9-]{36}$/);
  await act(async () => fail(new Error("Lost response")));
  send.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await click("Retry request");
  const runId = "6".repeat(24);
  send.mockResolvedValueOnce(Response.json({ runId, status: "queued" }, { status: 202 }));
  await click("Retry request");
  expect(key(2)).toBe(key(1));
  expect(key(3)).toBe(key(1));
  expect(document.querySelector("article")?.textContent).toContain(`Run ${runId} · queued`);
  expect(location.hash).toBe("#/runs/" + runId);
  send.mockResolvedValueOnce(new Response(null, { status: 401 }));
  await click("Run Now");
  expect(key(4)).not.toBe(key(1));
  expect(recheck).toHaveBeenCalledOnce();
});

it("disables Run Now for unavailable assignments and explains a server-side disable", async () => {
  await render([{ ...task, repo: "retired/repo" }, { ...task, id: "7".repeat(24), agentId: "3".repeat(24) }, {
    ...task, id: "8".repeat(24),
  }]);
  const buttons = [...document.querySelectorAll("article button.primary")] as HTMLButtonElement[];
  expect(buttons.map(button => button.disabled)).toEqual([true, true, false]);
  send.mockResolvedValueOnce(new Response(null, { status: 409 }));
  await act(async () => buttons[2]!.click());
  expect(document.body.textContent).toContain("Enable the agent");
});
