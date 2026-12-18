import { apiErrorSchema, taskSchema, taskWriteSchemas, type Agent, type CurrentUser, type Task } from "@greatbot/shared";
import { useRef, useState, type FormEvent } from "react";
import { apiRequest } from "../../services/api.ts";

type Props = {
  user: CurrentUser;
  agents: Agent[];
  task?: Task;
  recheck: () => void;
  onCancel: () => void;
  onResult: (task: Task, reloaded: boolean) => void;
};

export function TaskForm({ user, agents, task, recheck, onCancel, onResult }: Props) {
  const [invalid, setInvalid] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [pending, setPending] = useState(false);
  const submitting = useRef(false);
  const path = task ? "/api/tasks/" + task.id : "/api/tasks";

  async function send(body?: string) {
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    const reload = body === undefined;
    try {
      const response = reload ? await apiRequest(path, { session: user }) : await apiRequest(path, {
        session: user, method: task ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body,
      });
      if (response.status === 401 || response.status === 403) return recheck();
      const data: unknown = await response.json();
      if (response.ok) {
        onResult(taskSchema.parse(data), reload);
        return;
      }
      const { code } = apiErrorSchema.parse(data).error;
      if (code === "VERSION_CONFLICT") setConflict(true);
      else if (code === "AGENT_DISABLED") setError("This agent is disabled. Enable it before saving.");
      else if (response.status === 404) setError("The task or agent is no longer available.");
      else if (response.status === 400) setError("Check the fields and confirm the repository is still approved.");
      else setError("Couldn’t complete the request. Your draft is still here.");
    } catch {
      setError(reload ? "Couldn’t reload the task. Try again." : "Couldn’t confirm the save. Your draft is still here.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (conflict || submitting.current) return;
    setError("");
    const fields = new FormData(event.currentTarget);
    const result = taskWriteSchemas(user.allowedRepos).create.safeParse({
      agentId: task?.agentId ?? fields.get("agentId"), repo: fields.get("repo"),
      title: fields.get("title"), goal: fields.get("goal"),
    });
    if (!result.success) {
      setInvalid(result.error.issues.map(issue => String(issue.path[0])));
      return;
    }
    setInvalid([]);
    const input = result.data;
    if (!agents.some(agent => agent.id === input.agentId && agent.enabled)) {
      setError("Select an enabled agent.");
      return;
    }
    if (!task) return void send(JSON.stringify(input));
    const changes = Object.fromEntries(
      (["title", "goal", "repo"] as const).filter(key => input[key] !== task[key]).map(key => [key, input[key]]),
    );
    if (!Object.keys(changes).length) return onCancel();
    void send(JSON.stringify({ version: task.version, ...changes }));
  }

  const approved = task && user.allowedRepos.includes(task.repo);
  return (
    <form className="task-form" noValidate onSubmit={submit} aria-busy={pending}>
      <h3>{task ? "Edit task" : "New task"}</h3>
      <label htmlFor="task-title">Title</label>
      <input id="task-title" name="title" required autoFocus disabled={pending} maxLength={100}
        defaultValue={task?.title} placeholder="Daily release digest" aria-invalid={invalid.includes("title")} />
      {invalid.includes("title") && <span role="alert">Enter a title of 1–100 characters.</span>}
      <label htmlFor="task-agent">Agent</label>
      <select id="task-agent" name="agentId" required disabled={pending || !!task}
        defaultValue={task?.agentId ?? ""} aria-invalid={invalid.includes("agentId")}>
        <option value="">Choose an enabled agent</option>
        {agents.filter(agent => agent.enabled || agent.id === task?.agentId).map(agent =>
          <option key={agent.id} value={agent.id} disabled={!agent.enabled}>{agent.name}</option>)}
      </select>
      {invalid.includes("agentId") && <span role="alert">Choose an enabled agent.</span>}
      <label htmlFor="task-repo">Repository</label>
      <select id="task-repo" name="repo" required disabled={pending}
        defaultValue={approved ? task.repo : ""} aria-invalid={invalid.includes("repo")}>
        <option value="">Choose an approved repository</option>
        {user.allowedRepos.map(repo => <option key={repo} value={repo}>{repo}</option>)}
      </select>
      {invalid.includes("repo") && <span role="alert">Choose an approved repository.</span>}
      <label htmlFor="task-goal">Goal</label>
      <textarea id="task-goal" name="goal" rows={3} required disabled={pending} maxLength={400}
        defaultValue={task?.goal} placeholder="Group public changes by release." aria-invalid={invalid.includes("goal")} />
      {invalid.includes("goal") && <span role="alert">Enter a goal of 1–400 characters.</span>}
      <p>Saving does not start a run. Use “Group public changes by release.” for an approved demo goal.
        Unpaid Gemini inputs may be reviewed. Keep private data out.</p>
      {conflict && <p role="alert">This task changed elsewhere. Your draft is preserved. Reloading replaces it with the latest saved version.</p>}
      {error && <p role="alert">{error}</p>}
      <div className="task-actions">
        {conflict ? (
          <button type="button" disabled={pending} onClick={() => void send()}>{pending ? "Reloading…" : "Reload latest"}</button>
        ) : (
          <button className="primary" type="submit" disabled={pending}>{pending ? "Saving…" : task ? "Save changes" : "Create task"}</button>
        )}
        <button type="button" disabled={pending} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
