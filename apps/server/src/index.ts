import type { Server } from "node:http";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";
import { env } from "./env.js";

const app = createApp();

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

async function main(): Promise<void> {
  const server = await listenWithRetry();
  console.log(`server listening on http://localhost:${env.PORT}`);

  function shutdown(signal: string) {
    console.log(`${signal} received — closing server`);
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 5000).unref();
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

// Only start the HTTP listener when this file is executed directly (e.g.
// `node dist/index.js` / `tsx src/index.ts`), not when imported (e.g. by a
// serverless entry that consumes `createApp`).
const isDirectRun =
  process.argv[1] !== undefined &&
  fileURLToPath(import.meta.url) === process.argv[1];

if (isDirectRun) {
  await main();
}

export { app, createApp };
