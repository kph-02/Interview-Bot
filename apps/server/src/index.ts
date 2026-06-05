import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import type { Server } from "node:http";
import { env } from "./env.js";
import { builtinsRouter } from "./routes/builtins.js";
import { codeRouter } from "./routes/code.js";
import { healthRouter } from "./routes/health.js";
import { interviewsRouter } from "./routes/interviews.js";
import { realtimeRouter } from "./routes/realtime.js";
import { templatesRouter } from "./routes/templates.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use("/api", healthRouter);
app.use("/api/builtins", builtinsRouter);
app.use("/api/interviews", interviewsRouter);
app.use("/api/templates", templatesRouter);
app.use("/api/code", codeRouter);
app.use("/api/realtime", realtimeRouter);

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  const message = err instanceof Error ? err.message : "Internal server error";
  res.status(500).json({ error: message });
});

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function tryListen(): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(env.PORT, () => resolve(server));
    server.once("error", reject);
  });
}

async function listenWithRetry(maxAttempts = 20, delayMs = 250): Promise<Server> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await tryListen();
    } catch (err) {
      lastError = err;
      if ((err as NodeJS.ErrnoException).code === "EADDRINUSE" && attempt < maxAttempts) {
        await sleep(delayMs);
        continue;
      }
      break;
    }
  }

  const code = (lastError as NodeJS.ErrnoException | undefined)?.code;
  if (code === "EADDRINUSE") {
    console.error(
      `Port ${env.PORT} is still in use after ${maxAttempts} attempts.\n` +
        `Run from the project root: npm run dev:stop\n` +
        `Then start again: npm run dev`,
    );
  }
  throw lastError;
}

const server = await listenWithRetry();
console.log(`server listening on http://localhost:${env.PORT}`);

function shutdown(signal: string) {
  console.log(`${signal} received — closing server`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
