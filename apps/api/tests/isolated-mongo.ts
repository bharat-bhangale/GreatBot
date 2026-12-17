import { MongoMemoryServer } from "mongodb-memory-server-core";

// Never accept a URI or data directory from the application environment.
export function startIsolatedServer(dbName: string) {
  if (!dbName.endsWith("_test")) throw new Error("Refusing a non-test database.");
  return MongoMemoryServer.create({
    instance: { dbName, ip: "127.0.0.1" },
    spawn: { windowsHide: true },
  });
}
