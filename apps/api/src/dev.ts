import { createServer } from "node:http";
import app from "./app.ts";
import { config } from "./config/env.ts";

const port = config.PORT;
const server = createServer(app);
server.once("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(`API port ${port} is in use. Stop its listener or set PORT to a free port.`);
  } else {
    console.error(`Could not start the API on port ${port}: ${error.message}`);
  }
  process.exitCode = 1;
});

server.listen(port, "localhost", () => {
  console.log(`API listening at http://localhost:${port}`);
});
