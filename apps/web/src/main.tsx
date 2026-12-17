import { APP_NAME } from "@greatbot/shared";
import { createRoot } from "react-dom/client";
import "./styles.css";

function Workspace() {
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
        </div>
      </header>
      <main>
        <h1>Workspace</h1>
        <section aria-labelledby="runs">
          <h2 id="runs">Recent runs</h2>
          <div className="empty">
            <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true">
              <g stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="none">
                <path d="M6 26 14 10h20l8 16v10a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="#e6f7ee" />
                <path d="M6 26h12a6 6 0 0 0 12 0h12M17 17h14M15 21h18" />
              </g>
            </svg>
            <h3>No runs yet</h3>
            <p>Your GitHub digests will appear here after your first agent run.</p>
          </div>
        </section>
      </main>
    </>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("GreatBot needs a #root element in index.html.");
createRoot(root).render(<Workspace />);
