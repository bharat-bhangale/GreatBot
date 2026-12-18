import { healthSchema } from "@greatbot/shared";
import { Brand } from "./Brand.tsx";
import { WorkspaceNav } from "./WorkspaceNav.tsx";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Account } from "./Account.tsx";
import { Sample } from "./Sample.tsx";
import { AgentProfiles } from "./features/agents/AgentProfiles.tsx";
import { Chat } from "./features/agents/Chat.tsx";
import { Tasks } from "./features/tasks/Tasks.tsx";
import { RecentRuns } from "./features/runs/RecentRuns.tsx";
import { RunView } from "./features/runs/RunView.tsx";
import { apiRequest } from "./services/api.ts";
import "./styles.css";

function ApiStatus() {
  const [status, setStatus] = useState<"checking" | "online" | "unavailable">("checking");

  useEffect(() => {
    if (status !== "checking") return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5000)]);

    async function checkHealth() {
      try {
        const response = await apiRequest("/api/health", { signal });
        const healthy = response.ok && healthSchema.safeParse(await response.json()).success;
        if (!controller.signal.aborted) setStatus(healthy ? "online" : "unavailable");
      } catch {
        if (!controller.signal.aborted) setStatus("unavailable");
      }
    }

    void checkHealth();
    return () => controller.abort();
  }, [status]);

  return (
    <div className="api-status" role="status">
      {status === "checking" && "Checking API…"}
      {status === "online" && "API reachable"}
      {status === "unavailable" && (
        <>API unavailable <button onClick={() => setStatus("checking")}>Retry</button></>
      )}
    </div>
  );
}

function Workspace() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const update = () => {
      setHash(location.hash);
      requestAnimationFrame(() => document.querySelector("h1")?.focus());
    };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const chat = /^#\/agents\/([a-f0-9]{24})\/chat$/.exec(hash)?.[1];
  const run = /^#\/runs\/([a-f0-9]{24})$/.exec(hash)?.[1];
  if (!chat && !run && !/^#\/(dashboard|login)(\/|$)/.test(hash)) return <Sample />;
  return (
    <>
      <Brand><ApiStatus /></Brand>
      <main className="workspace">
        <div className="workspace-title">
          <h1 tabIndex={-1}>{run ? "Execution" : chat ? "Agent chat" : "Workspace"}</h1>
          <a href="#/">Back to sample</a>
        </div>
        <Account>
          {(user, recheck) => run ? <RunView key={user.id + run} id={run} recheck={recheck} repos={user.allowedRepos} /> : chat ?
            <Chat key={user.id + chat} user={user} agentId={chat} recheck={recheck} /> : (
            <div className="workspace-layout">
              <WorkspaceNav />
              <div className="workspace-content">
              <AgentProfiles key={user.id} user={user} recheck={recheck}>
                {(agents, loading) => <Tasks user={user} recheck={recheck} agents={agents} loadingAgents={loading} />}
              </AgentProfiles>
              <RecentRuns key={"history-" + user.id} owner={user.id} recheck={recheck} />
              </div>
            </div>
          )}
        </Account>
      </main>
    </>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("GreatBot needs a #root element in index.html.");
createRoot(root).render(<Workspace />);
