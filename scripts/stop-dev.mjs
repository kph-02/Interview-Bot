#!/usr/bin/env node
import { execSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function pgrep(pattern) {
  try {
    return execSync(`pgrep -f "${pattern}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
      .trim()
      .split("\n")
      .filter(Boolean)
      .map(Number);
  } catch {
    return [];
  }
}

function killPids(pids, signal) {
  for (const pid of pids) {
    if (pid === process.pid) continue;
    try {
      process.kill(pid, signal);
    } catch {
      /* already gone */
    }
  }
}

const patterns = [
  `${root}/node_modules/.bin/concurrently`,
  `${root}.*tsx watch src/index.ts`,
  `${root}/node_modules/.bin/vite`,
];

const victims = new Set();
for (const pattern of patterns) {
  for (const pid of pgrep(pattern)) victims.add(pid);
}

if (victims.size > 0) {
  console.log(`Stopping ${victims.size} stale dev process(es)...`);
  killPids([...victims], "SIGTERM");
  await sleep(400);
  killPids([...victims], "SIGKILL");
  await sleep(200);
}

for (const port of ["3001", "5173"]) {
  spawnSync(process.execPath, [resolve(root, "scripts/free-port.mjs"), port], {
    stdio: "inherit",
  });
}
