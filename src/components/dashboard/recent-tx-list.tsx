"use client";

import Link from "next/link";
import { useTransactionsStore } from "@/stores/transactions";
import { useAgentsStore } from "@/stores/agents";
import { CHAINS } from "@/lib/chains";
import { formatUsd, formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { TransactionStatus } from "@/types";

const statusVariant: Record<TransactionStatus, "default" | "secondary" | "success" | "destructive" | "warning"> = {
  pending: "warning",
  submitted: "secondary",
  confirmed: "success",
  failed: "destructive",
  rejected: "destructive",
};

export function RecentTxList({ limit = 5 }: { limit?: number }) {
  const getRecent = useTransactionsStore((s) => s.getRecent);
  const getAgent = useAgentsStore((s) => s.getAgent);
  const recent = getRecent(limit);

  if (recent.length === 0) {
    return (
      <div className="space-y-1 text-sm text-muted-foreground">
        <p>No transactions yet.</p>
        <p>
          <Link href="/transactions" className="text-primary hover:underline">
            Create a payment request
          </Link>
          {" or have an agent use the "}
          <Link href="/developers" className="text-primary hover:underline">
            Agent API
          </Link>
          .
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {recent.map((tx) => {
        const agent = getAgent(tx.agentId);
        const chain = CHAINS[tx.chainId];
        return (
          <li
            key={tx.id}
            className="flex items-center justify-between rounded-md border border-border bg-card/50 px-3 py-2 text-sm"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">
                  {formatUsd(tx.valueUsd)}
                </span>
                <Badge variant="outline" className="text-xs">
                  {chain.name}
                </Badge>
                <Badge variant={statusVariant[tx.status]} className="text-xs">
                  {tx.status}
                </Badge>
              </div>
              <div className="mt-0.5 text-muted-foreground">
                {agent?.name ?? tx.agentId} → {tx.to.slice(0, 8)}…
                {tx.reason ? ` · ${tx.reason}` : ""}
              </div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                {formatDate(tx.createdAt)}
              </div>
            </div>
            {tx.txHash && (
              <Link
                href={`${chain.explorerTxUrl}${tx.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 shrink-0 text-xs text-primary hover:underline"
              >
                View
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
