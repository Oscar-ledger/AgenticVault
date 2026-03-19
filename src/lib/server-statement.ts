/**
 * Server-side store for the shared agentic statement.
 * Persisted to JSON file so everyone sees it after restart.
 */
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "statement.json";

let statement: string | null = null;
let loaded = false;

function load(): void {
  if (loaded) return;
  loaded = true;
  const data = readJsonFile<{ statement: string | null }>(FILE);
  if (data && typeof data.statement === "string") statement = data.statement;
  else if (data && data.statement === null) statement = null;
}

export function getStatement(): string | null {
  load();
  return statement;
}

export function setStatement(value: string | null): void {
  load();
  statement = value;
  writeJsonFile(FILE, { statement });
}
