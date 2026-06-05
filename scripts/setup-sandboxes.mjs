#!/usr/bin/env node
/**
 * setup-sandboxes.mjs
 * Installs node_modules for each sandbox if not already installed.
 * Idempotent: skips sandboxes that already have node_modules.
 */

import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(__dirname, "..");

const sandboxes = [
  join(repoRoot, "apps/server/sandboxes/llm"),
  join(repoRoot, "apps/server/sandboxes/debugging"),
];

for (const sandboxDir of sandboxes) {
  const nodeModulesPath = join(sandboxDir, "node_modules");
  if (existsSync(nodeModulesPath)) {
    console.log(`[setup-sandboxes] Skipping ${sandboxDir} (already installed)`);
    continue;
  }
  console.log(`[setup-sandboxes] Installing ${sandboxDir} ...`);
  execSync("npm install", { cwd: sandboxDir, stdio: "inherit" });
  console.log(`[setup-sandboxes] Done: ${sandboxDir}`);
}

console.log("[setup-sandboxes] All sandboxes ready.");
