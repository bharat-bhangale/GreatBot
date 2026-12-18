import { createAgentSchema, type Agent, type CreateAgent } from "@greatbot/shared";
import { useState, type FormEvent } from "react";

type Props = {
  agent?: Agent;
  saving: boolean;
  onSave: (input: CreateAgent) => void;
  onCancel: () => void;
};

export function AgentForm({ agent, saving, onSave, onCancel }: Props) {
  const [invalid, setInvalid] = useState<string[]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const data = new FormData(event.currentTarget);
    const result = createAgentSchema.safeParse({ name: data.get("name"), instructions: data.get("instructions") });
    if (!result.success) {
      setInvalid(result.error.issues.map(issue => String(issue.path[0])));
      return;
    }
    setInvalid([]);
    onSave(result.data);
  }

  return (
    <form className="agent-form" onSubmit={submit} noValidate aria-busy={saving}>
      <h3>{agent ? "Edit agent" : "New agent"}</h3>
      <label htmlFor="agent-name">Name</label>
      <input id="agent-name" name="name" autoFocus required maxLength={60} disabled={saving}
        defaultValue={agent?.name ?? "Release Scout"} aria-invalid={invalid.includes("name")} />
      {invalid.includes("name") && <span role="alert">Enter a name of 1–60 characters.</span>}
      <label htmlFor="agent-instructions">Instructions</label>
      <textarea id="agent-instructions" name="instructions" rows={4} required maxLength={800} disabled={saving}
        aria-invalid={invalid.includes("instructions")} aria-describedby="agent-privacy"
        defaultValue={agent?.instructions ?? "Summarize public releases in three bullets. Highlight breaking changes."} />
      {invalid.includes("instructions") && <span role="alert">Enter instructions of 1–800 characters.</span>}
      <p id="agent-privacy">AI runs may send approved demo text and public metadata to a model.
        Google may review unpaid Gemini inputs or use them to improve its services.
        Keep secrets and personal data out. Saving only stores the profile.</p>
      <div className="agent-actions">
        <button className="primary" type="submit" disabled={saving}>
          {saving ? "Saving…" : agent ? "Save changes" : "Create agent"}
        </button>
        <button type="button" onClick={onCancel} disabled={saving}>Cancel</button>
      </div>
    </form>
  );
}
