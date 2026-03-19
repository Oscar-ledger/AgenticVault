/**
 * Append-only audit log for transaction status changes (approvals, rejections, confirmations).
 */
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "audit.json";

export interface AuditEntry {
  txId: string;
  status: string;
  at: number;
  by?: string;
  txHash?: string;
  error?: string;
}

let cache: AuditEntry[] | null = null;

function load(): AuditEntry[] {
  if (cache) return cache;
  const data = readJsonFile<AuditEntry[]>(FILE);
  cache = Array.isArray(data) ? data : [];
  return cache;
}

function persist(entries: AuditEntry[]): void {
  cache = entries;
  writeJsonFile(FILE, entries);
}

export function appendAudit(entry: Omit<AuditEntry, "at">): void {
  const list = load();
  list.push({ ...entry, at: Date.now() });
  if (list.length > 5000) list.splice(0, list.length - 4000);
  persist(list);
}

export function listAudit(limit = 50): AuditEntry[] {
  const list = load();
  return list.slice(-limit).reverse();
}
