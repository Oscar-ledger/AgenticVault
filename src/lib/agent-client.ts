/**
 * Agent SDK — TypeScript client for headless agents to interact with AgenticVault.
 * Use from Node or browser. Pass baseUrl (e.g. https://vault.example.com) and API key (av_...).
 *
 * Flow: registerAgent → get API key from dashboard (admin creates it) → createIntent → poll or use webhook.
 */

export type ChainId = "ethereum" | "base" | "polygon" | "solana";

export interface Agent {
  id: string;
  name: string;
  walletAddress: string;
  allowedChains: ChainId[];
  perTxLimitUsd?: number;
  perDayLimitUsd?: number;
  createdAt: number;
  updatedAt: number;
  paused?: boolean;
}

export type TransactionStatus = "pending" | "submitted" | "confirmed" | "failed" | "rejected";

export interface Transaction {
  id: string;
  chainId: ChainId;
  agentId: string;
  reason?: string;
  to: string;
  valueWei: string;
  valueUsd: number;
  txHash?: string;
  status: TransactionStatus;
  createdAt: number;
  confirmedAt?: number;
  error?: string;
  webhookUrl?: string;
}

export interface Policy {
  perTxLimitUsd: number;
  perDayLimitUsd: number;
  inactivityTimeoutDays: number;
  paused: boolean;
}

export interface WhitelistEntry {
  chainId: ChainId;
  address: string;
  label?: string;
}

export interface CreateIntentParams {
  agentId: string;
  chainId: ChainId;
  to: string;
  valueWei: string;
  valueUsd: number;
  reason?: string;
  webhookUrl?: string;
  policy?: Policy;
  agent?: Agent;
  whitelist?: WhitelistEntry[];
  spent24hUsd?: number;
}

export interface AgentClientOptions {
  baseUrl: string;
  apiKey: string;
}

function postHeaders(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "X-API-Key": apiKey,
  };
}

function apiKeyOnlyHeaders(apiKey: string): Record<string, string> {
  return { "X-API-Key": apiKey };
}

/**
 * Client for AgenticVault API. Use with an API key (created by an admin in the dashboard).
 */
export class AgenticVaultClient {
  constructor(private options: AgentClientOptions) {}

  private get baseUrl(): string {
    return this.options.baseUrl.replace(/\/$/, "");
  }

  private get apiKey(): string {
    return this.options.apiKey;
  }

  /** Register a new agent (no API key required). Returns the agent including id. */
  static async registerAgent(
    baseUrl: string,
    params: { name: string; walletAddress: string; allowedChains: ChainId[]; perTxLimitUsd?: number; perDayLimitUsd?: number }
  ): Promise<Agent> {
    const url = `${baseUrl.replace(/\/$/, "")}/api/agents`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? `Register failed: ${res.status}`);
    }
    return res.json();
  }

  /** Create a payment intent. Requires API key. */
  async createIntent(params: CreateIntentParams): Promise<Transaction> {
    const res = await fetch(`${this.baseUrl}/api/transactions`, {
      method: "POST",
      headers: postHeaders(this.apiKey),
      body: JSON.stringify(params),
    });
    if (res.status === 429) {
      const retryAfter = res.headers.get("Retry-After") ?? "60";
      throw new Error(`Rate limited. Retry after ${retryAfter} seconds.`);
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string; reason?: string }).error ?? (err as { reason?: string }).reason ?? `Create intent failed: ${res.status}`);
    }
    return res.json();
  }

  /** Get a single transaction by id. */
  async getTransaction(id: string): Promise<Transaction | null> {
    const res = await fetch(`${this.baseUrl}/api/transactions/${id}`, {
      headers: apiKeyOnlyHeaders(this.apiKey),
    });
    if (!res.ok) return null;
    return res.json();
  }

  /** List transactions (optional filters). */
  async listTransactions(params?: { agentId?: string; status?: TransactionStatus; limit?: number }): Promise<Transaction[]> {
    const q = new URLSearchParams();
    if (params?.agentId) q.set("agentId", params.agentId);
    if (params?.status) q.set("status", params.status);
    if (params?.limit) q.set("limit", String(params.limit));
    const res = await fetch(`${this.baseUrl}/api/transactions?${q}`, {
      headers: apiKeyOnlyHeaders(this.apiKey),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.transactions ?? []) as Transaction[];
  }

  /** Get current policy and whitelist (for validation before creating intents). */
  async getPolicies(): Promise<{ policy: Policy; whitelist: WhitelistEntry[] } | null> {
    const res = await fetch(`${this.baseUrl}/api/policies`);
    if (!res.ok) return null;
    return res.json();
  }

  /** List registered agents (for context). */
  async getAgents(): Promise<Agent[]> {
    const res = await fetch(`${this.baseUrl}/api/agents`, {
      headers: apiKeyOnlyHeaders(this.apiKey),
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.agents ?? []) as Agent[];
  }

  /**
   * Poll until a transaction leaves "pending" or reaches a terminal status.
   * Returns the updated transaction. Polls every pollIntervalMs (default 3000).
   */
  async waitForStatus(
    txId: string,
    options?: { pollIntervalMs?: number; maxWaitMs?: number }
  ): Promise<Transaction> {
    const pollIntervalMs = options?.pollIntervalMs ?? 3000;
    const maxWaitMs = options?.maxWaitMs ?? 0;
    const start = Date.now();
    for (;;) {
      const tx = await this.getTransaction(txId);
      if (!tx) throw new Error(`Transaction ${txId} not found`);
      if (tx.status !== "pending" && tx.status !== "submitted") return tx;
      if (maxWaitMs > 0 && Date.now() - start >= maxWaitMs) return tx;
      await new Promise((r) => setTimeout(r, pollIntervalMs));
    }
  }
}
