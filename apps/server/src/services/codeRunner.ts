import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { CodeRunResponse } from "@interview-bot/shared";

const TIMEOUT_MS = 5000;

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverRoot = resolve(__dirname, "../..");

function resolveTsxBinary(): string {
  const candidates = [
    join(serverRoot, "node_modules/.bin/tsx"),
    join(serverRoot, "../../node_modules/.bin/tsx"),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return "tsx";
}

export async function runCode(
  language: "typescript" | "javascript",
  code: string,
): Promise<CodeRunResponse> {
  const ext = language === "typescript" ? ".ts" : ".js";
  const dir = await mkdtemp(join(tmpdir(), "interview-bot-run-"));
  const filePath = join(dir, `snippet${ext}`);

  await writeFile(filePath, code, "utf8");

  const tsx = resolveTsxBinary();
  const start = Date.now();

  return new Promise((resolvePromise) => {
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const child = spawn(tsx, [filePath], {
      cwd: dir,
      env: { ...process.env },
      stdio: ["ignore", "pipe", "pipe"],
      // Run in its own process group so we can kill the whole tree on timeout.
      // tsx spawns a child runtime process; killing only the launcher would
      // leave an infinite loop running and the stdout pipe open forever.
      detached: true,
    });

    const killTree = (signal: NodeJS.Signals) => {
      try {
        if (child.pid) process.kill(-child.pid, signal);
      } catch {
        try {
          child.kill(signal);
        } catch {
          /* already dead */
        }
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killTree("SIGKILL");
    }, TIMEOUT_MS);

    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });

    const finish = async (exitError?: string) => {
      clearTimeout(timer);
      killTree("SIGKILL");
      if (exitError && !stderr) stderr = exitError;
      try {
        await unlink(filePath);
      } catch {
        /* ignore cleanup errors */
      }
      resolvePromise({
        stdout,
        stderr,
        durationMs: Date.now() - start,
        timedOut,
      });
    };

    child.on("error", (err) => {
      void finish(err.message);
    });

    child.on("close", () => {
      void finish();
    });
  });
}
