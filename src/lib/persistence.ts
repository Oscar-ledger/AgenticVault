/**
 * File-based persistence for server stores.
 * Uses DATA_DIR env or .data in cwd. JSON files per entity.
 * Only used in Node (API routes); no-op or in-memory only when fs unavailable.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

function getDataDir(): string {
  const dir = process.env.DATA_DIR || join(process.cwd(), ".data");
  if (!existsSync(dir)) {
    try {
      mkdirSync(dir, { recursive: true });
    } catch {
      // ignore
    }
  }
  return dir;
}

export function readJsonFile<T>(filename: string): T | null {
  try {
    const path = join(getDataDir(), filename);
    if (!existsSync(path)) return null;
    const raw = readFileSync(path, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeJsonFile(filename: string, data: unknown): void {
  try {
    const path = join(getDataDir(), filename);
    writeFileSync(path, JSON.stringify(data), "utf-8");
  } catch {
    // ignore write errors
  }
}
