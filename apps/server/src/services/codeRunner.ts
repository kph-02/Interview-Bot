import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { CodeRunResponse, RunWorkspace } from "@interview-bot/shared";

const TIMEOUT_MS = 5000;

const RUN_MODE_TIMEOUTS: Record<string, number> = {
  single: 8000,
  "node-entry": 45000,
  test: 45000,
};

const __dirname = dirname(fileURLToPath(import.meta.url));
const serverRoot = resolve(__dirname, "../..");
// Absolute path to the sandboxes directory (apps/server/sandboxes)
const sandboxesRoot = resolve(serverRoot, "sandboxes");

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

/** Shared spawn-and-capture logic used by both runCode and runWorkspace. */
function spawnCapture(
  command: string,
  args: string[],
  opts: { cwd: string; env: NodeJS.ProcessEnv; timeoutMs: number },
  onResolve: (result: CodeRunResponse) => void,
): void {
  const { cwd, env, timeoutMs } = opts;
  const start = Date.now();

  let stdout = "";
  let stderr = "";
  let timedOut = false;

  const child = spawn(command, args, {
    cwd,
    env,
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
  }, timeoutMs);

  child.stdout?.on("data", (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  child.stderr?.on("data", (chunk: Buffer) => {
    stderr += chunk.toString();
  });

  const finish = (exitError?: string) => {
    clearTimeout(timer);
    killTree("SIGKILL");
    if (exitError && !stderr) stderr = exitError;
    onResolve({
      stdout,
      stderr,
      durationMs: Date.now() - start,
      timedOut,
    });
  };

  child.on("error", (err) => {
    finish(err.message);
  });

  child.on("close", () => {
    finish();
  });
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

  return new Promise((resolvePromise) => {
    spawnCapture(
      tsx,
      [filePath],
      { cwd: dir, env: { ...process.env }, timeoutMs: TIMEOUT_MS },
      async (result) => {
        try {
          await unlink(filePath);
        } catch {
          /* ignore cleanup errors */
        }
        resolvePromise(result);
      },
    );
  });
}

export async function runWorkspace({
  files,
  runMode,
  sandbox,
  entryPath,
}: RunWorkspace): Promise<CodeRunResponse> {
  // 1. Create a fresh temp dir
  const tempDir = await mkdtemp(join(tmpdir(), "interview-bot-ws-"));

  // 2. Write every file to <temp>/<file.path>, creating subdirs as needed.
  //    readOnly is a UI hint only — write all files normally.
  for (const file of files) {
    // Sanitize path to prevent directory traversal — strip leading slashes
    const safePath = file.path.replace(/^\/+/, "");
    const destPath = join(tempDir, safePath);
    const destDir = dirname(destPath);
    await mkdir(destDir, { recursive: true });
    await writeFile(destPath, file.content, "utf8");
  }

  // 3. Dependency mounting via symlink.
  //    sandbox === "none": no node_modules (candidate code uses only Node built-ins).
  if (sandbox === "llm" || sandbox === "debugging") {
    const sandboxNodeModules = resolve(sandboxesRoot, sandbox, "node_modules");
    const linkPath = join(tempDir, "node_modules");
    const symlinkType = process.platform === "win32" ? "junction" : "dir";
    await symlink(sandboxNodeModules, linkPath, symlinkType);
  }

  const timeoutMs = RUN_MODE_TIMEOUTS[runMode] ?? 8000;

  // Cleanup helper: remove temp dir after the child finishes
  const cleanup = () => {
    rm(tempDir, { recursive: true, force: true }).catch(() => {
      /* ignore cleanup errors */
    });
  };

  // 4. Execute based on runMode
  if (runMode === "test") {
    // Vitest mode: discover *.test.ts automatically
    const vitestBin = resolve(
      sandboxesRoot,
      "debugging",
      "node_modules/.bin/vitest",
    );
    return new Promise((resolvePromise) => {
      spawnCapture(
        vitestBin,
        ["run", "--root", tempDir, "--reporter=basic", "--no-color"],
        { cwd: tempDir, env: { ...process.env }, timeoutMs },
        (result) => {
          cleanup();
          resolvePromise(result);
        },
      );
    });
  }

  // "single" or "node-entry": resolve entry file
  let entryFile: string | undefined;
  if (entryPath) {
    entryFile = join(tempDir, entryPath.replace(/^\/+/, ""));
  } else {
    // Find first .ts or .js file in the written files list
    const firstTsJs = files.find(
      (f) => f.path.endsWith(".ts") || f.path.endsWith(".js"),
    );
    if (firstTsJs) {
      entryFile = join(tempDir, firstTsJs.path.replace(/^\/+/, ""));
    }
  }

  if (!entryFile) {
    cleanup();
    return {
      stdout: "",
      stderr: "No entry file found: provide entryPath or include a .ts/.js file.",
      durationMs: 0,
      timedOut: false,
    };
  }

  const tsx = resolveTsxBinary();
  const entry = entryFile; // capture for closure

  return new Promise((resolvePromise) => {
    spawnCapture(
      tsx,
      [entry],
      { cwd: tempDir, env: { ...process.env }, timeoutMs },
      (result) => {
        cleanup();
        resolvePromise(result);
      },
    );
  });
}
