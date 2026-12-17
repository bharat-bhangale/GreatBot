import { createConnection } from "mongoose";
import { eventSchema } from "../modules/runs/event.model.ts";
import { runSchema } from "../modules/runs/model.ts";
import { taskSchema } from "../modules/tasks/model.ts";

async function openDatabase(uri: string) {
  const connection = createConnection();
  try {
    await connection.openUri(uri, {
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 5000,
      bufferCommands: false,
      autoCreate: false,
      autoIndex: false,
    });
    const Task = connection.model("Task", taskSchema);
    const Run = connection.model("Run", runSchema);
    const Event = connection.model("Event", eventSchema);

    // Only add missing indexes. Never drop an existing index during startup.
    for (const model of [Task, Run, Event]) await model.createIndexes();
    return { connection, Task, Run, Event };
  } catch {
    const connected = connection.readyState === 1;
    await connection.destroy();
    // Driver errors may contain credentials or the conflicting document key.
    throw new Error(connected
      ? "MongoDB index initialization failed. Check existing indexes and duplicate records."
      : "MongoDB connection failed. Check MONGODB_URI and database access.");
  }
}

type Database = Awaited<ReturnType<typeof openDatabase>>;
let cached: { uri: string; ready: Promise<Database> } | undefined;
let closing: Promise<void> | undefined;

export function connectDatabase(uri: string): Promise<Database> {
  if (closing) return Promise.reject(new Error("MongoDB is shutting down."));
  if (cached && cached.uri !== uri) {
    return Promise.reject(new Error("Disconnect before changing databases."));
  }
  if (!cached) {
    const ready = openDatabase(uri).catch((error: unknown) => {
      cached = undefined;
      throw error;
    });
    cached = { uri, ready };
  }
  return cached.ready;
}

export function disconnectDatabase(): Promise<void> {
  if (closing) return closing;
  if (!cached) return Promise.resolve();

  // A rejected startup already disposed its connection.
  closing = cached.ready.then(
    ({ connection }) => connection.destroy(),
    () => undefined,
  ).finally(() => {
    cached = undefined;
    closing = undefined;
  });
  return closing;
}
