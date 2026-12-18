import { taskPageSchema, type AgentPage, type CurrentUser, type Task } from "@greatbot/shared";
import { useState } from "react";
import { usePagedList } from "../../services/usePagedList.ts";
import { RunNow } from "./RunNow.tsx";
import { Schedule } from "./Schedule.tsx";
import { TaskForm } from "./TaskForm.tsx";
import "./tasks.css";

type Props = {
  user: CurrentUser;
  agents: AgentPage;
  loadingAgents: boolean;
  recheck: () => void;
};

export function Tasks({ user, agents, loadingAgents, recheck }: Props) {
  const disabledIds = agents.items.filter(agent => !agent.enabled).map(agent => agent.id).join(",");
  const { page, setPage, loadState, loadNext } = usePagedList("/api/tasks", taskPageSchema, recheck, disabledIds);
  const loading = loadState === "loading";
  const failed = loadState === "error";
  const [editing, setEditing] = useState<Task | "new" | null>(null);
  const [notice, setNotice] = useState("");

  function update(saved: Task, reloaded: boolean) {
    setPage(previous => ({
      ...previous,
      items: editing === "new" ? [saved, ...previous.items] :
        previous.items.map(item => item.id === saved.id ? saved : item),
    }));
    setEditing(reloaded ? saved : null);
    setNotice(reloaded ? "Latest task loaded." : "Task saved. No run started.");
  }

  const hasAgent = agents.items.some(agent => agent.enabled);
  const hasRepo = user.allowedRepos.length > 0;
  const locked = loading || loadingAgents || editing !== null || !hasRepo;
  return (
    <section className="workspace-panel tasks" aria-labelledby="tasks-title">
      <div className="task-heading">
        <h2 id="tasks-title" tabIndex={-1}>Tasks</h2>
        <button className="primary" disabled={locked || !hasAgent || failed}
          onClick={() => { setNotice(""); setEditing("new"); }}>+ New task</button>
      </div>
      {!hasRepo && <p>No approved repositories. Configure ALLOWED_REPOS on the server before creating tasks.</p>}
      {!loadingAgents && !hasAgent && <p>Create or enable an agent above to assign a task.</p>}
      {agents.nextCursor && <p>Use “Load more agents” above to see additional assignments and choices.</p>}
      {editing && <TaskForm key={editing === "new" ? "new" : editing.id + ":" + editing.version}
        task={editing === "new" ? undefined : editing} agents={agents.items} user={user}
        recheck={recheck} onCancel={() => setEditing(null)} onResult={update} />}
      {notice && <p role="status">{notice}</p>}
      {!loading && !failed && !editing && !page.items.length && <p>No tasks yet. Assign a goal and repository to an agent.</p>}
      {page.items.map(task => {
        const agent = agents.items.find(item => item.id === task.agentId);
        return (
          <article key={task.id} aria-label={task.title}>
            <div>
              <h3>{task.title}</h3>
              <p>{task.goal}</p>
              <small>{agent?.name ?? task.agentId}{agent && !agent.enabled && " (disabled)"} · {task.repo}
                {" · "}{task.schedule.enabled ? "Scheduled" : "Schedule off"} · v{task.version}</small>
            </div>
            <button disabled={locked || !agent?.enabled}
              onClick={() => { setNotice(""); setEditing(task); }}>Edit task</button>
            <RunNow user={user} taskId={task.id} recheck={recheck}
              disabled={locked || !agent?.enabled || !user.allowedRepos.includes(task.repo)} />
            <Schedule key={task.version} user={user} task={task} recheck={recheck}
              locked={loading || loadingAgents || editing !== null} active={!!agent?.enabled && user.allowedRepos.includes(task.repo)}
              onSave={saved => setPage(previous => ({ ...previous, items: previous.items.map(item =>
                item.id === saved.id && item.version <= saved.version ? saved : item) }))} />
          </article>
        );
      })}
      {loading && <p role="status">Loading tasks…</p>}
      {failed && <p role="alert">Couldn’t load tasks. <button disabled={!!editing}
        onClick={() => void loadNext()}>Retry</button></p>}
      {!failed && page.nextCursor && <button disabled={loading || !!editing}
        onClick={() => void loadNext()}>Load more tasks</button>}
    </section>
  );
}
