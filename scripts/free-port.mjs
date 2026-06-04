#!/usr/bin/env node
import { execSync } from "node:child_process";

const port = process.argv[2];
if (!port || !/^\d+$/.test(port)) {
  console.error("Usage: node scripts/free-port.mjs <port>");
  process.exit(1);
}

function listeners() {
  try {
    return execSync(`lsof -iTCP:${port} -sTCP:LISTEN -t`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    })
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

let pids = listeners();
if (pids.length === 0) process.exit(0);

killPids(pids, "SIGTERM");

for (let i = 0; i < 10; i++) {
  await new Promise((r) => setTimeout(r, 100));
  pids = listeners();
  if (pids.length === 0) process.exit(0);
}

killPids(pids, "SIGKILL");
await new Promise((r) => setTimeout(r, 100));

if (listeners().length > 0) {
  console.error(`Could not free port ${port}`);
  process.exit(1);
}
