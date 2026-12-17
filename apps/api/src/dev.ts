import { createServer } from "node:http";
import app from "./app.ts";

const rawPort = process.env.PORT ?? "3000";
const port = Number(rawPort);
if (!/^\d+$/.test(rawPort) || port < 1 || port > 65535) {
  console.error("Set PORT to a number between 1 and 65535.");
  process.exit(1);
}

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
