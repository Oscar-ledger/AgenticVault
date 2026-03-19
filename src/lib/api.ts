import type { Transaction, Agent, Policy, WhitelistEntry } from "@/types";

const BASE = "";

export async function fetchTransactions(params?: {
  agentId?: string;
  status?: string;
  limit?: number;
}): Promise<Transaction[]> {
  const q = new URLSearchParams();
  if (params?.agentId) q.set("agentId", params.agentId);
  if (params?.status) q.set("status", params.status);
  if (params?.limit) q.set("limit", String(params.limit));
  const res = await fetch(`${BASE}/api/transactions?${q}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.transactions ?? [];
}

export async function createIntent(body: {
  agentId: string;
  chainId: string;
  to: string;
  valueWei: string;
  valueUsd: number;
  reason?: string;
  policy?: unknown;
  agent?: unknown;
  whitelist?: unknown[];
  spent24hUsd?: number;
}): Promise<Transaction> {
  const res = await fetch(`${BASE}/api/transactions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.reason ?? err.error ?? "Failed to create intent");
  }
  return res.json();
}

export async function patchTransaction(
  id: string,
  patch: { status?: string; txHash?: string; confirmedAt?: number; error?: string }
): Promise<Transaction | null> {
  const res = await fetch(`${BASE}/api/transactions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  return res.json();
}

// Agents API (for UI sync and agent config)
export async function fetchAgents(): Promise<Agent[]> {
  const res = await fetch(`${BASE}/api/agents`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.agents ?? [];
}

export async function createAgentApi(body: Omit<Agent, "id" | "createdAt" | "updatedAt">): Promise<Agent | null> {
  const res = await fetch(`${BASE}/api/agents`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function updateAgentApi(id: string, patch: Partial<Agent>): Promise<Agent | null> {
  const res = await fetch(`${BASE}/api/agents/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  return res.json();
}

export async function deleteAgentApi(id: string): Promise<boolean> {
  const res = await fetch(`${BASE}/api/agents/${id}`, { method: "DELETE" });
  return res.ok;
}

// Agent API keys
export async function fetchAgentKeys(agentId: string): Promise<{ id: string; agentId: string; createdAt: number }[]> {
  const res = await fetch(`${BASE}/api/agent-keys?agentId=${encodeURIComponent(agentId)}`);
  if (!res.ok) return [];
  const data = await res.json();
  return data.keys ?? [];
}

export async function revokeAgentKey(keyId: string): Promise<boolean> {
  const res = await fetch(`${BASE}/api/agent-keys/${keyId}`, { method: "DELETE" });
  return res.ok;
}

// Policies API (for UI sync and agent config)
export async function fetchPolicies(): Promise<{ policy: Policy; whitelist: WhitelistEntry[] } | null> {
  const res = await fetch(`${BASE}/api/policies`);
  if (!res.ok) return null;
  return res.json();
}

export async function putPolicies(policy: Policy, whitelist: WhitelistEntry[]): Promise<boolean> {
  const res = await fetch(`${BASE}/api/policies`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ policy, whitelist }),
  });
  return res.ok;
}
