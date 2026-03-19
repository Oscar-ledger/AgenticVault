#!/usr/bin/env node
/**
 * Run build + lint without relying on npm shims (proto / permission issues).
 * Usage: node scripts/verify.mjs
 */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const next = path.join(root, "node_modules/next/dist/bin/next");

function run(args) {
  const r = spawnSync(process.execPath, [next, ...args], {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

run(["build"]);
run(["lint"]);
console.log("\n✓ verify: build + lint passed\n");
