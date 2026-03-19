/**
 * Server store for transactions. Persisted to JSON file so data survives restart.
 */
import type { Transaction, TransactionStatus } from "@/types";
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "transactions.json";

const store = new Map<string, Transaction>();

let loaded = false;

function load(): void {
  if (loaded) return;
  loaded = true;
  const data = readJsonFile<Transaction[]>(FILE);
  if (Array.isArray(data)) {
    for (const t of data) if (t?.id) store.set(t.id, t);
  }
}

function persist(): void {
  const list = Array.from(store.values());
  writeJsonFile(FILE, list);
}

function generateId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function createTransaction(
  tx: Omit<Transaction, "id" | "createdAt" | "status">
): Transaction {
  load();
  const now = Date.now();
  const id = generateId();
  const record: Transaction = {
    ...tx,
    id,
    status: "pending",
    createdAt: now,
  };
  store.set(id, record);
  persist();
  return record;
}

export function getTransaction(id: string): Transaction | undefined {
  load();
  return store.get(id);
}

export function updateTransaction(
  id: string,
  patch: Partial<Pick<Transaction, "status" | "txHash" | "confirmedAt" | "error">>
): Transaction | undefined {
  load();
  const existing = store.get(id);
  if (!existing) return undefined;
  const updated = { ...existing, ...patch };
  store.set(id, updated);
  persist();
  return updated;
}

export function listTransactions(filters?: {
  agentId?: string;
  status?: TransactionStatus;
  limit?: number;
}): Transaction[] {
  load();
  let list = Array.from(store.values());
  if (filters?.agentId)
    list = list.filter((t) => t.agentId === filters.agentId);
  if (filters?.status)
    list = list.filter((t) => t.status === filters.status);
  list.sort((a, b) => b.createdAt - a.createdAt);
  if (filters?.limit) list = list.slice(0, filters.limit);
  return list;
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function getSpentInWindowMs(windowMs: number): number {
  load();
  const cutoff = Date.now() - windowMs;
  return Array.from(store.values())
    .filter(
      (t) =>
        (t.status === "confirmed" || t.status === "submitted") &&
        (t.confirmedAt ?? t.createdAt) >= cutoff
    )
    .reduce((sum, t) => sum + t.valueUsd, 0);
}
