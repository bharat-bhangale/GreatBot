import {
  agentPageSchema, agentSchema, type Agent, type AgentPage, type CreateAgent, type CurrentUser, type UpdateAgent,
} from "@greatbot/shared";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "../../services/api.ts";
import { AgentForm } from "./AgentForm.tsx";
import "./agents.css";

type Props = { user: CurrentUser; recheck: () => void };
const path = "/api/agents";

export function AgentProfiles({ user, recheck }: Props) {
  const [page, setPage] = useState<AgentPage>({ items: [], nextCursor: null });
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [editing, setEditing] = useState<Agent | "new" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const submitting = useRef(false);

  const load = useCallback(async (cursor: string | null, signal?: AbortSignal) => {
    setLoadState("loading");
    try {
      const response = await apiRequest(cursor ? path + "?cursor=" + encodeURIComponent(cursor) : path, {
        signal: signal && AbortSignal.any([signal, AbortSignal.timeout(10_000)]),
      });
      if (signal?.aborted) return;
      if (response.status === 401 || response.status === 403) return recheck();
      if (!response.ok) throw new Error();
      const next = agentPageSchema.parse(await response.json());
      if (signal?.aborted) return;
      setPage(previous => cursor ? { ...next, items: [...previous.items, ...next.items] } : next);
      setLoadState("ready");
    } catch {
      if (!signal?.aborted) setLoadState("error");
    }
  }, [recheck]);

  useEffect(() => {
    const controller = new AbortController();
    void load(null, controller.signal);
    return () => controller.abort();
  }, [load]);

  function closeEditor() {
    setEditing(null);
    setConfirmId(null);
    setError("");
    setNotice("");
  }

  async function save(id: string | undefined, input: UpdateAgent) {
    if (submitting.current) return;
    submitting.current = true;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await apiRequest(id ? path + "/" + id : path, {
        session: user, method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
      });
      if (response.status === 401 || response.status === 403) return recheck();
      if (response.status === 404) {
        setError("This profile is no longer available. Reload to refresh your list.");
        return;
      }
      if (!response.ok) throw new Error();
      const saved = agentSchema.parse(await response.json());
      setPage(previous => ({
        ...previous,
        items: id ? previous.items.map(agent => agent.id === id ? saved : agent) : [saved, ...previous.items],
      }));
      closeEditor();
      setNotice(input.enabled === false ? "Agent disabled. Active schedules were paused."
        : input.enabled === true ? "Agent enabled. Paused schedules stay paused." : "Profile saved.");
    } catch {
      setError(id ? "Couldn’t confirm the save. Check your connection and try again."
        : "Couldn’t confirm the save. Your draft is here. Check the list before creating another copy.");
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  function submitProfile(input: CreateAgent) {
    if (!editing) return;
    if (editing === "new") return void save(undefined, input);
    const changes: UpdateAgent = {};
    if (input.name !== editing.name) changes.name = input.name;
    if (input.instructions !== editing.instructions) changes.instructions = input.instructions;
    if (!Object.keys(changes).length) return closeEditor();
    void save(editing.id, changes);
  }

  const busy = saving || loadState === "loading";
  const locked = busy || editing !== null || confirmId !== null;
  return (
    <section className="agents" aria-labelledby="profiles">
      <div className="agent-heading">
        <h2 id="profiles">Agent profiles</h2>
        {!editing && <button className="primary" disabled={locked || loadState === "error"}
          onClick={() => { closeEditor(); setEditing("new"); }}>+ New agent</button>}
      </div>
      {editing && <AgentForm agent={editing === "new" ? undefined : editing} saving={saving}
        onCancel={closeEditor} onSave={submitProfile} />}
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      {loadState === "ready" && !page.items.length && !editing && (
        <p>No agents yet. Create a profile to save your GitHub digest instructions.</p>
      )}
      <div className="agent-grid">
        {page.items.map(agent => (
          <article key={agent.id} aria-label={agent.name}>
            <div className="agent-heading">
              <h3>{agent.name}</h3>
              <span className={agent.enabled ? "enabled" : "disabled"}>{agent.enabled ? "Enabled" : "Disabled"}</span>
            </div>
            <p className="instructions">{agent.instructions}</p>
            <small>Read-only tool · {agent.tools.join(", ")}</small>
            {confirmId === agent.id ? (
              <>
                <p>Disable this agent and pause its schedules? Enabling it later won’t restart them.</p>
                <div className="agent-actions">
                  <button disabled={saving} onClick={() => void save(agent.id, { enabled: false })}>
                    {saving ? "Disabling…" : "Confirm disable"}
                  </button>
                  <button disabled={saving} onClick={closeEditor}>Cancel</button>
                </div>
              </>
            ) : (
              <div className="agent-actions">
                <button disabled={locked} onClick={() => { closeEditor(); setEditing(agent); }}>Edit</button>
                <button disabled={locked} onClick={() => {
                  closeEditor();
                  if (agent.enabled) setConfirmId(agent.id);
                  else void save(agent.id, { enabled: true });
                }}>{agent.enabled ? "Disable" : "Enable"}</button>
              </div>
            )}
          </article>
        ))}
      </div>
      {loadState === "loading" && <p role="status">Loading agents…</p>}
      {loadState === "error" && <p role="alert">Couldn’t load profiles. <button disabled={locked}
        onClick={() => void load(page.nextCursor)}>Retry</button></p>}
      {loadState === "ready" && page.nextCursor && <button disabled={locked}
        onClick={() => void load(page.nextCursor)}>Load more agents</button>}
    </section>
  );
}
