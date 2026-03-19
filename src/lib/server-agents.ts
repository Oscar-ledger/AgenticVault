/**
 * Server-side store for agents. Persisted to JSON file so data survives restart.
 */
import type { Agent, ChainId } from "@/types";
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "agents.json";

const store = new Map<string, Agent>();
let loaded = false;

function load(): void {
  if (loaded) return;
  loaded = true;
  const data = readJsonFile<Agent[]>(FILE);
  if (Array.isArray(data)) {
    for (const a of data) if (a?.id) store.set(a.id, a);
  }
}

function persist(): void {
  writeJsonFile(FILE, listAgents());
}

function generateId(): string {
  return `agent_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function listAgents(): Agent[] {
  load();
  return Array.from(store.values()).sort((a, b) => a.updatedAt - b.updatedAt);
}

export function getAgent(id: string): Agent | undefined {
  load();
  return store.get(id);
}

export function addAgent(
  agent: Omit<Agent, "id" | "createdAt" | "updatedAt">
): Agent {
  load();
  const now = Date.now();
  const id = generateId();
  const record: Agent = {
    ...agent,
    id,
    createdAt: now,
    updatedAt: now,
  };
  store.set(id, record);
  persist();
  return record;
}

export function updateAgent(id: string, patch: Partial<Agent>): Agent | undefined {
  load();
  const existing = store.get(id);
  if (!existing) return undefined;
  const updated = { ...existing, ...patch, updatedAt: Date.now() };
  store.set(id, updated);
  persist();
  return updated;
}

export function removeAgent(id: string): boolean {
  load();
  const ok = store.delete(id);
  if (ok) persist();
  return ok;
}

export function replaceAgents(agents: Agent[]): void {
  load();
  store.clear();
  for (const a of agents) store.set(a.id, a);
  persist();
}
