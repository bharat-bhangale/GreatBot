import { APP_NAME, healthSchema } from "@greatbot/shared";
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Account } from "./Account.tsx";
import { Sample } from "./Sample.tsx";
import { AgentProfiles } from "./features/agents/AgentProfiles.tsx";
import { Chat } from "./features/agents/Chat.tsx";
import { Tasks } from "./features/tasks/Tasks.tsx";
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
    const update = () => setHash(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const chat = /^#\/agents\/([a-f0-9]{24})\/chat$/.exec(hash)?.[1];
  if (!chat && !/^#\/(dashboard|login)(\/|$)/.test(hash)) return <Sample />;
  return (
    <>
      <header>
        <div className="brand">
          <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#173c38" />
            <path d="M7 12a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3h-9l-5 4v-5a3 3 0 0 1-1-2Z" fill="#92efbf" />
            <path d="M13 14v3m6-3v3" stroke="#173c38" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          {APP_NAME}
          <ApiStatus />
        </div>
      </header>
      <main>
        <h1>Workspace</h1>
        <a href="#/">Back to sample</a>
        <Account>
          {(user, recheck) => chat ?
            <Chat key={user.id + chat} user={user} agentId={chat} recheck={recheck} /> : (
            <AgentProfiles key={user.id} user={user} recheck={recheck}>
              {(agents, loading) => <Tasks user={user} recheck={recheck} agents={agents} loadingAgents={loading} />}
            </AgentProfiles>
          )}
        </Account>
        {!chat && <section aria-labelledby="runs">
          <h2 id="runs">Recent runs</h2>
          <div className="empty">
            <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none">
                <path d="M6 26 14 10h20l8 16v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="#e6f7ee" />
                <path d="M6 26h12a6 6 0 0 0 12 0h12M17 17h14M15 21h18" />
              </g>
            </svg>
            <h3>Run history isn’t available yet</h3>
            <p>Run Now queues a task and shows its run ID on the task card. Background execution is still pending.</p>
          </div>
        </section>}
      </main>
    </>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("GreatBot needs a #root element in index.html.");
createRoot(root).render(<Workspace />);
