// Vercel terminates HTTPS. Never trust forwarding headers in the local listener.
import app from "../apps/api/dist/app.js";

if (process.env.VERCEL === "1") app.set("trust proxy", 1);
export default app;
