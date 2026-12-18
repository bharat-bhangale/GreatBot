import { apiErrorSchema, currentUserSchema, type CurrentUser } from "@greatbot/shared";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { apiRequest, WorkspaceSession } from "./services/api.ts";
import { SchedulerStatus } from "./SchedulerStatus.tsx";

type AccountState = "checking" | "disabled" | "signed-out" | "unavailable" | CurrentUser;

function loginMessage() {
  switch (location.hash) {
    case "#/login/cancelled": return "GitHub sign-in was cancelled.";
    case "#/login/denied": return "This GitHub account isn’t on the invite list.";
    case "#/login/failed": return "Sign-in failed or expired. Please try again.";
    default: return "Use your invited GitHub account to sign in.";
  }
}

export function Account({ children }: { children: (user: CurrentUser, recheck: () => void) => ReactNode }) {
  const [account, setAccount] = useState<AccountState>("checking");
  const recheck = useCallback(() => setAccount("checking"), []);
  const [pending, setPending] = useState(false);
  const [logoutFailed, setLogoutFailed] = useState(false);

  useEffect(() => {
    if (account !== "checking") return;
    const controller = new AbortController();
    async function checkSession() {
      try {
        const response = await apiRequest("/api/auth/me", {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]),
        });
        const body: unknown = await response.json();
        if (controller.signal.aborted) return;
        if (response.ok) setAccount(currentUserSchema.parse(body));
        else if (response.status === 401 || response.status === 403) setAccount("signed-out");
        else if (apiErrorSchema.parse(body).error.code === "AUTH_UNAVAILABLE") setAccount("disabled");
        else setAccount("unavailable");
      } catch {
        if (!controller.signal.aborted) setAccount("unavailable");
      }
    }
    void checkSession();
    return () => controller.abort();
  }, [account]);

  async function signOut(user: CurrentUser) {
    setPending(true);
    setLogoutFailed(false);
    try {
      const response = await apiRequest("/api/auth/logout", { method: "POST", session: user });
      if (response.status === 204 || response.status === 401) {
        location.hash = "/";
        setAccount("signed-out");
      } else if (response.status === 403) setAccount("checking");
      else setLogoutFailed(true);
    } catch {
      setLogoutFailed(true);
    } finally {
      setPending(false);
    }
  }

  const controls = (
    <div className="account" role="status">
      {account === "checking" && "Checking sign-in…"}
      {account === "disabled" && "GitHub sign-in is unavailable."}
      {account === "unavailable" && (
        <>Couldn’t check sign-in. <button onClick={() => setAccount("checking")}>Retry sign-in check</button></>
      )}
      {account === "signed-out" && (
        <><span>{loginMessage()}</span><a href="/api/auth/github">Sign in with GitHub</a></>
      )}
      {typeof account === "object" && (
        <>
          <span>Signed in as <strong>{account.displayName}</strong></span>
          {logoutFailed && <span>Sign-out failed. Please try again.</span>}
          <button disabled={pending} onClick={() => void signOut(account)}>
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </>
      )}
    </div>
  );
  return <>{controls}{typeof account === "object" && <>
    <SchedulerStatus key={account.id} initial={account} recheck={recheck} />
    <WorkspaceSession.Provider value={account} key={account.id}>{children(account, recheck)}</WorkspaceSession.Provider>
  </>}</>;
}
