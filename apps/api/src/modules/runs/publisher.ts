import { Inngest } from "inngest";

type RunEvent = {
  id: string;
  name: "greatbot/run.requested";
  data: { runId: string };
};
export type RunPublisher = (event: RunEvent, signal: AbortSignal) => Promise<void>;

export function inngestPublisher(eventKey: string): RunPublisher {
  return async (event, signal) => {
    // Each send has its own deadline, including any SDK transport retries.
    const client = new Inngest({
      id: "greatbot", eventKey,
      fetch: (url, init) => {
        signal.throwIfAborted();
        return fetch(url, { ...init, signal });
      },
    });
    await client.send(event);
  };
}

export async function publishRun(publish: RunPublisher, runId: string, generation: number) {
  const controller = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("Run send timed out"));
    }, 1500);
  });
  try {
    await Promise.race([
      publish({ id: `run:${runId}:${generation}`, name: "greatbot/run.requested", data: { runId } }, controller.signal),
      deadline,
    ]);
  } finally {
    clearTimeout(timer);
  }
}
