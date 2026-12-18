import { runReceiptSchema, type CurrentUser } from "@greatbot/shared";
import { useRef, useState } from "react";
import { apiRequest } from "../../services/api.ts";

type Props = {
  user: CurrentUser;
  taskId: string;
  disabled: boolean;
  recheck: () => void;
};

export function RunNow({ user, taskId, disabled, recheck }: Props) {
  const sending = useRef(false);
  const [pending, setPending] = useState(false);
  const [retryKey, setRetryKey] = useState<string>();
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");

  async function requestRun() {
    if (sending.current || disabled) return;
    if (!crypto.randomUUID) {
      setError("Open GreatBot on localhost or HTTPS to request a run.");
      return;
    }
    const key = retryKey ?? crypto.randomUUID();
    sending.current = true;
    setPending(true);
    setError("");
    setReceipt("");
    try {
      const response = await apiRequest(`/api/tasks/${taskId}/runs`, {
        session: user, method: "POST", body: "{}",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      });
      if (response.status === 401 || response.status === 403) return recheck();
      if (response.status === 429) {
        setError("Daily run limit reached. Try again after midnight UTC.");
        return;
      }
      if ([400, 404, 409].includes(response.status)) {
        setError(response.status === 409 ? "Enable the agent before running this task." :
          "Check that the task and its repository are still available. Refresh to try again.");
        return;
      }
      if (response.status !== 202) throw new Error("Unconfirmed run");
      const { runId, status } = runReceiptSchema.parse(await response.json());
      setRetryKey(undefined);
      setReceipt(`Run ${runId} · ${status}`);
      location.hash = "/runs/" + runId;
    } catch {
      setRetryKey(key);
      setError("Couldn’t confirm the run. Retry to check the same request.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button className="primary" disabled={disabled || pending} aria-busy={pending}
        onClick={() => void requestRun()}>{pending ? "Queueing…" : retryKey ? "Retry request" : "Run Now"}</button>
      {receipt && <p role="status">{receipt}</p>}
      {error && <p role="alert">{error}</p>}
    </>
  );
}
