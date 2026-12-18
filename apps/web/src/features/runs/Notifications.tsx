import { objectIdSchema, type RunSummary } from "@greatbot/shared";
import { useState } from "react";

const labels = { succeeded: "Succeeded", partial: "Partial result", cancelled: "Cancelled", failed: "Failed" };

function readSeen(key: string): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return objectIdSchema.array().max(100).parse(value);
  } catch {
    return [];
  }
}

export function Notifications({ owner, runs }: { owner: string; runs: RunSummary[] }) {
  const key = "greatbot.seen." + owner;
  const [seen, setSeen] = useState(() => readSeen(key));
  const [temporary, setTemporary] = useState(false);
  const unread = new Map<string, string>();
  for (const { id, status } of runs.slice(0, 20)) {
    if (status in labels && !seen.includes(id)) unread.set(id, labels[status as keyof typeof labels]);
  }

  function acknowledge(id: string) {
    const next = [...new Set([...readSeen(key), ...seen, id])].slice(-100);
    setSeen(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setTemporary(true);
    }
  }

  return <details>
    <summary>Notifications · <span role="status">{unread.size} unseen</span></summary>
    {!unread.size && <p>No unseen completions among the latest 20 runs.</p>}
    {temporary && <p>Seen marks are temporary because browser storage is unavailable.</p>}
    {[...unread].map(([id, label]) => <div className="run-link" key={id}>
      <a href={"#/runs/" + id}>{label} · {id.slice(-6)}</a>
      <button aria-label={"Mark run " + id.slice(-6) + " seen"} onClick={() => acknowledge(id)}>Mark seen</button>
    </div>)}
  </details>;
}
