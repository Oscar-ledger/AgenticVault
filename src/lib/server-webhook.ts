import type { Transaction } from "@/types";

/**
 * Fire-and-forget POST to webhookUrl when transaction status changes.
 * Does not block or throw; failures are ignored.
 */
export function notifyWebhook(tx: Transaction): void {
  const url = tx.webhookUrl?.trim();
  if (!url || !url.startsWith("https://")) return;
  const payload = {
    txId: tx.id,
    status: tx.status,
    txHash: tx.txHash,
    confirmedAt: tx.confirmedAt,
    error: tx.error,
    agentId: tx.agentId,
    chainId: tx.chainId,
    valueUsd: tx.valueUsd,
  };
  fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
}
