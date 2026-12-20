import { createServer } from "node:http";
import app from "./app.ts";
import { config } from "./config/env.ts";
import { connectDatabase, disconnectDatabase } from "./lib/database.ts";
import { serveWeb } from "./site.ts";

const host = "127.0.0.1";
const server = createServer(serveWeb(app));
if (config.MONGODB_URI) await connectDatabase(config.MONGODB_URI);
server.once("error", () => {
  console.error("GreatBot could not bind PORT. Check the listener settings.");
  process.exitCode = 1;
  void disconnectDatabase();
});
server.once("close", disconnectDatabase);
process.once("SIGTERM", () => server.close());
process.once("SIGINT", () => server.close());
server.listen(config.PORT, host, () => console.log("GreatBot listening on port", config.PORT));
