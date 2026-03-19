/**
 * Server-side store for policy and whitelist. Persisted to JSON file so data survives restart.
 */
import type { Policy, WhitelistEntry, ChainId } from "@/types";
import { readJsonFile, writeJsonFile } from "@/lib/persistence";

const FILE = "policies.json";

const DEFAULT_POLICY: Omit<Policy, "lastActivityAt" | "updatedAt"> = {
  perTxLimitUsd: 5,
  perDayLimitUsd: 20,
  inactivityTimeoutDays: 30,
  paused: false,
};

let policy: Policy = {
  ...DEFAULT_POLICY,
  lastActivityAt: Date.now(),
  updatedAt: Date.now(),
};

let whitelist: WhitelistEntry[] = [];
let loaded = false;

type Stored = { policy: Policy; whitelist: WhitelistEntry[] };

function load(): void {
  if (loaded) return;
  loaded = true;
  const data = readJsonFile<Stored>(FILE);
  if (data?.policy && typeof data.policy === "object") {
    policy = { ...data.policy };
  }
  if (Array.isArray(data?.whitelist)) {
    whitelist = data.whitelist.map((e) => ({ ...e }));
  }
}

function persist(): void {
  writeJsonFile(FILE, { policy: { ...policy }, whitelist: [...whitelist] });
}

export function getPolicy(): Policy {
  load();
  return { ...policy };
}

export function getWhitelist(chainId?: ChainId): WhitelistEntry[] {
  load();
  const list = [...whitelist];
  return chainId ? list.filter((e) => e.chainId === chainId) : list;
}

export function setPolicy(patch: Partial<Policy>): void {
  load();
  const now = Date.now();
  policy = { ...policy, ...patch, updatedAt: now };
  persist();
}

export function setWhitelist(entries: WhitelistEntry[]): void {
  load();
  whitelist = entries.map((e) => ({ ...e }));
  persist();
}

export function replacePolicyAndWhitelist(
  newPolicy: Policy,
  newWhitelist: WhitelistEntry[]
): void {
  load();
  policy = { ...newPolicy };
  whitelist = newWhitelist.map((e) => ({ ...e }));
  persist();
}
