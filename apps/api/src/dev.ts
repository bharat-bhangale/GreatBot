import { createServer } from "node:http";
import app from "./app.ts";
import { config } from "./config/env.ts";
import { connectDatabase, disconnectDatabase } from "./lib/database.ts";

const port = config.PORT;
if (config.MONGODB_URI) {
  await connectDatabase(config.MONGODB_URI);
}

const server = createServer(app);
server.once("close", disconnectDatabase);
process.once("SIGINT", () => server.close());
process.once("SIGTERM", () => server.close());
server.once("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`API port ${port} is in use. Stop its listener or set PORT to a free port.`);
  } else {
    console.error(`Could not start the API on port ${port}: ${error.message}`);
  }
  process.exitCode = 1;
  void disconnectDatabase();
});

server.listen(port, "localhost", () => {
  console.log(`API listening at http://localhost:${port}`);
});
