import { apiErrorSchema, demoQuestion, messageInput, messagePage, messagePair, type CurrentUser } from "@greatbot/shared";
import { useRef, useState, type FormEvent } from "react";
import { apiRequest } from "../../services/api.ts";
import { usePagedList } from "../../services/usePagedList.ts";
import { Memories } from "./Memories.tsx";

type Props = { user: CurrentUser; agentId: string; recheck: () => void };
const explanations: Record<string, string> = {
  REPORT_NOT_READY: "This agent needs a saved report first.",
  AGENT_DISABLED: "Enable the agent before sending a question.",
  SERVICE_DISABLED: "AI is disabled or eligibility is unconfirmed.",
  TIMEOUT: "The model timed out. Retry the same question.",
  QUOTA: "The model allowance is exhausted.",
  RATE_LIMITED: "Chat limit reached. Try again later.",
  CHAT_BUSY: "The earlier request is still pending. Retry shortly.",
};

export function Chat(props: Props) {
  const { user, agentId, recheck } = props;
  const path = `/api/agents/${agentId}/messages`;
  const { page, setPage, loadState, loadNext } = usePagedList(path, messagePage, recheck);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<{ text: string; requestKey: string } | null>(null);
  const sending = useRef(false);
  async function send(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    if (!demoQuestion.safeParse(text.trim()).success) return setError("Choose an approved demo question.");
    if (!crypto.randomUUID) return setError("Use HTTPS or localhost.");
    const payload = request.current?.text === text.trim() ? request.current :
      messageInput.parse({ text, requestKey: crypto.randomUUID() });
    request.current = payload;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await apiRequest(path, {
        method: "POST", session: user, body: JSON.stringify(payload), signal: AbortSignal.timeout(40_000),
        headers: { "Content-Type": "application/json" },
      });
      if (response.status === 401 || response.status === 403) return recheck();
      const data: unknown = await response.json();
      if (!response.ok) {
        const { code } = apiErrorSchema.parse(data).error;
        return setError(explanations[code] ?? "Unable to send. Your draft is still here.");
      }
      const { items } = messagePair.parse(data);
      setPage(previous => ({ ...previous, items: [...items, ...previous.items] }));
      request.current = null;
      setText("");
    } catch {
      setError("Couldn’t confirm the reply. Retry to check the same request.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="workspace-panel" aria-label="Agent chat">
      <a href="#/dashboard">Back to workspace</a>
      <h2>Ask about this agent’s latest report</h2>
      <p>Approved demo questions and public metadata may be reviewed by Google. Chat expires after seven days.</p>
      <form className="memory-form" onSubmit={send}>
        <label htmlFor="question">Question</label>
        <input id="question" list="questions" maxLength={1000} value={text} disabled={busy}
          onChange={event => setText(event.target.value)} placeholder={demoQuestion.options[0]} />
        <datalist id="questions">{demoQuestion.options.map(item => <option key={item} value={item} />)}</datalist>
        <button className="primary" disabled={busy || loadState !== "ready"}>{busy ? "Asking…" : "Ask"}</button>
        {error && <p role="alert">{error}</p>}
      </form>
      {loadState === "loading" && <p role="status">Loading history…</p>}
      {loadState === "error" && <p role="alert">Couldn’t load chat. <button onClick={() => void loadNext()}>Retry</button></p>}
      {loadState === "ready" && !page.items.length && <p>No messages yet.</p>}
      {page.items.map((item, index) => <div key={index}>
        <strong>{item.role === "assistant" ? "Agent" : "You"}</strong>
        <p>{item.text}</p>
        {item.sources?.map((source, i) => <a key={i} href={source.url} target="_blank" rel="noopener noreferrer">
          [{i + 1}] {source.id} </a>)}
      </div>)}
      {page.nextCursor && <button disabled={busy || loadState === "loading"} onClick={() => void loadNext()}>Older messages</button>}
      <Memories {...props} />
    </section>
  );
}
