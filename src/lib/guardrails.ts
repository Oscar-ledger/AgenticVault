import type { Agent, ChainId, Policy, Transaction } from "@/types";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export type GuardrailResult =
  | { allowed: true }
  | { allowed: false; reason: string };

/**
 * Validate a proposed transaction against global policy and agent-specific rules.
 * Call this before requesting a wallet signature.
 */
export function validateTransaction(
  params: {
    agent: Agent;
    policy: Policy;
    valueUsd: number;
    to: string;
    chainId: ChainId;
    getSpentInWindowUsd: (windowMs: number) => number;
    isWhitelisted: (address: string, chainId: ChainId) => boolean;
  }
): GuardrailResult {
  const {
    agent,
    policy,
    valueUsd,
    to,
    chainId,
    getSpentInWindowUsd,
    isWhitelisted,
  } = params;

  if (policy.paused) {
    return { allowed: false, reason: "Vault is paused. Unpause in Policies." };
  }

  if (agent.paused) {
    return { allowed: false, reason: `Agent "${agent.name}" is paused.` };
  }

  const perTxLimit = agent.perTxLimitUsd ?? policy.perTxLimitUsd;
  if (valueUsd > perTxLimit) {
    return {
      allowed: false,
      reason: `Amount $${valueUsd.toFixed(2)} exceeds per-tx limit $${perTxLimit}.`,
    };
  }

  const perDayLimit = agent.perDayLimitUsd ?? policy.perDayLimitUsd;
  const spent24h = getSpentInWindowUsd(ONE_DAY_MS);
  if (spent24h + valueUsd > perDayLimit) {
    return {
      allowed: false,
      reason: `Would exceed daily limit ($${perDayLimit}). Spent 24h: $${spent24h.toFixed(2)}.`,
    };
  }

  if (!agent.allowedChains.includes(chainId)) {
    return {
      allowed: false,
      reason: `Chain ${chainId} is not allowed for this agent.`,
    };
  }

  if (!isWhitelisted(to, chainId)) {
    return {
      allowed: false,
      reason: `Recipient ${to.slice(0, 10)}… is not on the whitelist for ${chainId}.`,
    };
  }

  const inactivityMs = policy.inactivityTimeoutDays * ONE_DAY_MS;
  if (Date.now() - policy.lastActivityAt > inactivityMs) {
    return {
      allowed: false,
      reason: `Vault paused due to ${policy.inactivityTimeoutDays}-day inactivity. Unpause in Policies.`,
    };
  }

  return { allowed: true };
}

/**
 * Check if the vault should be auto-paused based on inactivity.
 * Can be run on app load or periodically.
 */
export function shouldPauseForInactivity(
  policy: Policy,
  lastTxAt: number | undefined
): boolean {
  const lastActivity = lastTxAt ?? policy.lastActivityAt;
  const inactivityMs = policy.inactivityTimeoutDays * ONE_DAY_MS;
  return Date.now() - lastActivity > inactivityMs;
}
