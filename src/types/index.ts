/**
 * Chain identifiers for multi-chain support (EVM + Solana).
 */
export type ChainId =
  | "ethereum"
  | "base"
  | "polygon"
  | "solana";

export interface ChainInfo {
  id: ChainId;
  name: string;
  slug: string;
  nativeSymbol: string;
  explorerTxUrl: string;
  explorerAddressUrl: string;
}

/**
 * Agent registered in the vault (identity that can request payments).
 */
export interface Agent {
  id: string;
  name: string;
  /** Wallet address (EVM or Solana) this agent is associated with. */
  walletAddress: string;
  /** Chains this agent is allowed to transact on. */
  allowedChains: ChainId[];
  /** Optional per-agent per-tx limit in USD; falls back to global policy. */
  perTxLimitUsd?: number;
  /** Optional per-agent per-day limit in USD; falls back to global policy. */
  perDayLimitUsd?: number;
  createdAt: number;
  updatedAt: number;
  /** If true, wallet is paused (e.g. after inactivity timeout). */
  paused?: boolean;
}

/**
 * Transaction status in our ledger.
 */
export type TransactionStatus =
  | "pending"   // awaiting user signature
  | "submitted" // broadcast, not yet confirmed
  | "confirmed"
  | "failed"
  | "rejected"; // user rejected or policy rejected

/**
 * Single transaction record (indexed locally; on-chain is source of truth).
 */
export interface Transaction {
  id: string;
  chainId: ChainId;
  /** Agent id that requested this tx. */
  agentId: string;
  /** Human-readable reason (e.g. "API credits top-up"). */
  reason?: string;
  /** Recipient address. */
  to: string;
  /** Value in wei (EVM) or lamports (Solana) as decimal string. */
  valueWei: string;
  /** Estimated or actual USD at time of tx. */
  valueUsd: number;
  /** Native tx hash once submitted/confirmed. */
  txHash?: string;
  status: TransactionStatus;
  createdAt: number;
  confirmedAt?: number;
  /** Error message if failed/rejected. */
  error?: string;
  /** Optional URL to POST when status changes (agent notification). */
  webhookUrl?: string;
}

/**
 * Global and per-agent guardrail policy.
 */
export interface Policy {
  /** Max USD per single transaction (default 5). */
  perTxLimitUsd: number;
  /** Max USD per rolling 24h (default 20). */
  perDayLimitUsd: number;
  /** Inactivity timeout in days; after this, wallet is auto-paused (default 30). */
  inactivityTimeoutDays: number;
  /** Last time any tx was requested or approved; used for inactivity. */
  lastActivityAt: number;
  /** Whether the vault is globally paused (no new txs). */
  paused: boolean;
  updatedAt: number;
}

/**
 * Whitelist entry: only these addresses can receive agentic payments.
 */
export interface WhitelistEntry {
  address: string;
  label?: string;
  chainId: ChainId;
  addedAt: number;
}
