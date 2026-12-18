// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { AgentProfiles } from "./AgentProfiles.tsx";
import { Chat } from "./Chat.tsx";

const user = {
  id: "1".repeat(24), displayName: "Scout", csrfToken: "t".repeat(43), allowedRepos: [], lastDispatchAt: null,
};
const agent = {
  id: "2".repeat(24), name: "Scout", instructions: "List public releases.", enabled: true, tools: ["github.read"],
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

async function render() {
  await act(async () => root.render(<AgentProfiles user={user} recheck={recheck} />));
}

function button(label: string) {
  const found = [...document.querySelectorAll("button")].find(item => item.textContent === label);
  if (!found) throw new Error("Missing button " + label);
  return found;
}

async function click(label: string) {
  await act(async () => button(label).click());
}

it("preserves a chat draft and request key on timeout and prevents double submit", async () => {
  send.mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }));
  await act(async () => root.render(<Chat user={user} agentId={agent.id} recheck={recheck} />));
  const input = document.querySelector<HTMLInputElement>("#question")!;
  const question = "Which updates should I read first?";
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, question);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  send.mockResolvedValueOnce(Response.json({ error: {
    code: "TIMEOUT", message: "Unavailable", retryable: true, requestId: "local",
  } }, { status: 503 }));
  await act(async () => { input.form!.requestSubmit(); input.form!.requestSubmit(); });
  expect(send).toHaveBeenCalledTimes(3);
  expect(document.body.textContent).toContain("timed out");
  expect(input.value).toBe(question);
  send.mockResolvedValueOnce(Response.json({ items: [
    { role: "user", text: question }, { role: "assistant", text: "Fixture response." },
  ] }, { status: 201 }));
  await click("Ask");
  expect(send.mock.calls[2]![1]?.body).toBe(send.mock.calls[3]![1]?.body);
  expect(input.value).toBe("");
  expect(document.body.textContent).toContain("Fixture response.");
});

it("keeps preference drafts and saved items on failed writes and supports retry", async () => {
  send.mockResolvedValueOnce(Response.json({ items: [agent], nextCursor: null }))
    .mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }));
  await render();
  await click("Preferences");
  const input = document.querySelector<HTMLInputElement>(".memory-form input")!;
  input.value = "Use short bullets.";
  const saved = { id: "5".repeat(24), text: input.value };
  send.mockRejectedValueOnce(new Error("offline"));
  await click("Save preference");
  expect(input.value).toBe(saved.text);
  send.mockResolvedValueOnce(Response.json(saved, { status: 201 }));
  await click("Save preference");
  send.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await click("Remove");
  expect(document.body.textContent).toContain(saved.text);
  send.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await click("Remove");
  expect(document.body.textContent).toContain("No preferences saved");
});

it("shows an empty state, rejects blank fields and preserves the draft on failed save", async () => {
  send.mockResolvedValueOnce(Response.json({ items: [], nextCursor: null }))
    .mockResolvedValueOnce(new Response("private detail", { status: 503 }));
  await render();
  expect(document.body.textContent).toContain("No agents yet");
  await click("+ New agent");
  const name = document.querySelector("input")!;
  const instructions = document.querySelector("textarea")!;
  expect(document.body.textContent).toContain("to a model");
  name.value = "  ";
  instructions.value = "";
  await click("Create agent");
  expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(2);
  expect(send).toHaveBeenCalledTimes(1);
  name.value = "  My scout  ";
  instructions.value = "  List public changes.  ";
  await click("Create agent");
  expect(document.body.textContent).toContain("Couldn’t confirm");
  expect(document.body.textContent).not.toContain("private detail");
  expect(name.value).toBe("  My scout  ");
  expect(instructions.value).toBe("  List public changes.  ");
  expect(button("Create agent").disabled).toBe(false);
  expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({
    name: "My scout", instructions: "List public changes.",
  });
});

it("blocks simultaneous submissions and shows the server result after saving", async () => {
  let finish!: (response: Response) => void;
  const pending = new Promise<Response>(resolve => { finish = resolve; });
  send.mockResolvedValueOnce(Response.json({ items: [], nextCursor: null })).mockReturnValueOnce(pending);
  await render();
  await click("+ New agent");
  const form = document.querySelector("form")!;
  await act(async () => {
    form.requestSubmit();
    form.requestSubmit();
  });
  expect(button("Saving…").disabled).toBe(true);
  expect(send).toHaveBeenCalledTimes(2);
  expect(send.mock.calls[1]?.[1]?.method).toBe("POST");
  await act(async () => finish(Response.json(agent, { status: 201 })));
  expect(document.querySelector("form")).toBeNull();
  expect(document.querySelectorAll("article")).toHaveLength(1);
  expect(document.body.textContent).toContain("github.read");
});

it("edits, confirms disable and explains that enabling leaves schedules paused", async () => {
  const edited = { ...agent, name: "Release Digest" };
  send.mockResolvedValueOnce(Response.json({ items: [agent], nextCursor: null }))
    .mockResolvedValueOnce(Response.json(edited))
    .mockResolvedValueOnce(Response.json({ ...edited, enabled: false }))
    .mockResolvedValueOnce(Response.json(edited));
  await render();
  await click("Edit");
  document.querySelector("input")!.value = edited.name;
  await click("Save changes");
  expect(document.querySelector("h3")?.textContent).toBe(edited.name);
  expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body))).toEqual({ name: edited.name });
  await click("Disable");
  expect(document.querySelector("dialog")?.getAttribute("aria-labelledby")).toBe("disable-title");
  await click("Cancel");
  expect(document.activeElement).toBe(button("Disable"));
  await click("Disable");
  expect(document.body.textContent).toContain("pause its schedules");
  expect(send).toHaveBeenCalledTimes(2);
  await click("Confirm disable");
  expect(document.body.textContent).toContain("Disabled");
  await click("Enable");
  expect(document.body.textContent).toContain("Paused schedules stay paused");
  for (const [url, options] of send.mock.calls.slice(1)) {
    expect(String(url)).toContain("/api/agents/" + agent.id);
    expect(options?.method).toBe("PATCH");
    expect(new Headers(options?.headers).get("X-CSRF-Token")).toBe(user.csrfToken);
  }
});

it("offers retry after a load failure and rechecks the session after access is lost", async () => {
  send.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(new Response(null, { status: 401 }));
  await render();
  expect(document.body.textContent).toContain("Couldn’t load profiles");
  await click("Retry");
  expect(recheck).toHaveBeenCalledOnce();
});
