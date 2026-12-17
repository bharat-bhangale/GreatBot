import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ command, mode }) => {
  // Read only the API port for the dev proxy. Never define client-side secrets.
  const port = command === "serve"
    ? Number(loadEnv(mode, `${import.meta.dirname}/../..`, "PORT").PORT ?? 3000)
    : 3000;
  if (!Number.isInteger(port) || port < 1 || port > 65535 || port === 5173) {
    throw new Error("Set API PORT to a valid port different from Vite's port 5173.");
  }
  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: { "/api": `http://localhost:${port}` },
    },
  };
});
