import { demoPreference, preferenceInput, preferencePage, preferenceSchema, type CurrentUser } from "@greatbot/shared";
import { useRef, useState } from "react";
import { apiRequest } from "../../services/api.ts";
import { usePagedList } from "../../services/usePagedList.ts";

type Props = { user: CurrentUser; agentId: string; recheck: () => void };

export function Memories({ user, agentId, recheck }: Props) {
  const base = `/api/agents/${agentId}/memories`;
  const { page, setPage, loadState, loadNext } = usePagedList(base, preferencePage, recheck);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);
  const draft = useRef<HTMLInputElement>(null);
  async function change(id?: string) {
    if (sending.current) return;
    const input = preferenceInput.safeParse({ text: draft.current?.value });
    if (!id && !input.success) return setError("Enter 1–200 characters.");
    sending.current = true;
    setPending(true);
    setError("");
    try {
      const response = await apiRequest(id ? base + "/" + id : base, id ?
        { method: "DELETE", session: user } :
        { method: "POST", session: user, headers: { "Content-Type": "application/json" }, body: JSON.stringify(input.data) });
      if (response.status === 401 || response.status === 403) return recheck();
      if (response.status === 409) return setError("Five preferences already saved. Reopen to refresh.");
      if (!response.ok) throw new Error();
      if (id) {
        setPage(previous => ({ ...previous, items: previous.items.filter(item => item.id !== id) }));
      } else {
        const item = preferenceSchema.parse(await response.json());
        setPage(previous => ({ ...previous, items: [...previous.items, item] }));
        if (draft.current) draft.current.value = "";
      }
    } catch {
      setError(id ? "Couldn’t remove preference. Try again." : "Couldn’t save preference. Your text is still here.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  if (loadState === "loading") return <p role="status">Loading preferences…</p>;
  if (loadState === "error") return <p role="alert">Couldn’t load preferences. <button onClick={() => void loadNext()}>Retry</button></p>;
  return (
    <form className="memory-form" onSubmit={e => { e.preventDefault(); void change(); }}>
      <strong>Preferences · {page.items.length}/5</strong>
      {!page.items.length && <p>No preferences saved.</p>}
      {page.items.map(item => <div className="agent-actions" key={item.id}>
        <span>{item.text} {!demoPreference.safeParse(item.text).success && "(local only)"}</span>
        <button type="button" disabled={pending} aria-label={"Remove " + item.text} onClick={() => void change(item.id)}>Remove</button>
      </div>)}
      <label htmlFor={"pref-" + agentId}>New preference</label>
      <input ref={draft} id={"pref-" + agentId} list={"choices-" + agentId} maxLength={200} disabled={pending} />
      <datalist id={"choices-" + agentId}>{demoPreference.options.map(text => <option key={text} value={text} />)}</datalist>
      <small>Use non-sensitive text. Only the suggested phrases may reach unpaid Gemini and be reviewed by Google.</small>
      {error && <p role="alert">{error}</p>}
      <button disabled={pending || page.items.length >= 5}>{pending ? "Updating…" : "Save preference"}</button>
    </form>
  );
}
