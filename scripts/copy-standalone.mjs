#!/usr/bin/env node
/**
 * Copy public and .next/static into .next/standalone for SecForge/App Runner deploy.
 */
import fs from "fs";
import path from "path";

const standalone = ".next/standalone";

if (!fs.existsSync(standalone)) {
  console.warn("No .next/standalone found; run next build first.");
  process.exit(0);
}

const publicDir = path.join(standalone, "public");
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
if (fs.existsSync("public")) {
  fs.cpSync("public", publicDir, { recursive: true });
  console.log("Copied public -> .next/standalone/public");
}

const staticDir = path.join(standalone, ".next", "static");
const nextDir = path.join(standalone, ".next");
if (!fs.existsSync(nextDir)) fs.mkdirSync(nextDir, { recursive: true });
if (!fs.existsSync(staticDir)) fs.mkdirSync(staticDir, { recursive: true });
if (fs.existsSync(".next/static")) {
  fs.cpSync(".next/static", staticDir, { recursive: true });
  console.log("Copied .next/static -> .next/standalone/.next/static");
}
