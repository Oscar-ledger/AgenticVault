/**
 * Server-side API keys for agents. Keys are hashed; plain key returned only on create.
 */
import { createHash, randomBytes } from "node:crypto";
import { readJsonFile, writeJsonFile } from "@/lib/persistence";
import { getAgent } from "@/lib/server-agents";

const FILE = "api-keys.json";

type StoredKey = { id: string; agentId: string; keyHash: string; createdAt: number };

let cache: StoredKey[] | null = null;

function load(): StoredKey[] {
  if (cache) return cache;
  const data = readJsonFile<StoredKey[]>(FILE);
  const raw = Array.isArray(data) ? data : [];
  cache = raw.map((k: { id?: string; agentId: string; keyHash: string; createdAt: number }, i: number) =>
    k.id ? (k as StoredKey) : { ...k, id: `key_${i}_${k.createdAt ?? Date.now()}` }
  ) as StoredKey[];
  return cache;
}

function persist(keys: StoredKey[]): void {
  cache = keys;
  writeJsonFile(FILE, keys);
}

function hash(key: string): string {
  return createHash("sha256").update(key, "utf8").digest("hex");
}

function generateId(): string {
  return `key_${Date.now()}_${randomBytes(6).toString("base64url")}`;
}

export function createApiKey(agentId: string): { apiKey: string; id: string } | { error: string } {
  const agent = getAgent(agentId);
  if (!agent) return { error: "Agent not found" };
  const keys = load();
  const raw = `av_${randomBytes(24).toString("base64url")}`;
  const keyHash = hash(raw);
  const id = generateId();
  keys.push({ id, agentId, keyHash, createdAt: Date.now() });
  persist(keys);
  return { apiKey: raw, id };
}

/** Returns agentId if the key is valid, else null. */
export function getAgentIdFromApiKey(apiKey: string | null | undefined): string | null {
  if (!apiKey || typeof apiKey !== "string" || !apiKey.startsWith("av_")) return null;
  const keyHash = hash(apiKey);
  const keys = load();
  const found = keys.find((k) => k.keyHash === keyHash);
  return found ? found.agentId : null;
}

export function listKeysByAgent(agentId: string): { id: string; agentId: string; createdAt: number }[] {
  return load()
    .filter((k) => k.agentId === agentId)
    .map((k) => ({ id: k.id, agentId: k.agentId, createdAt: k.createdAt }))
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function revokeKey(id: string): boolean {
  const keys = load();
  const idx = keys.findIndex((k) => k.id === id);
  if (idx === -1) return false;
  keys.splice(idx, 1);
  persist(keys);
  return true;
}
