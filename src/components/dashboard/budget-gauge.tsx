"use client";

import { usePoliciesStore } from "@/stores/policies";
import { useTransactionsStore } from "@/stores/transactions";
import { formatUsd } from "@/lib/utils";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function BudgetGauge() {
  const perDayLimitUsd = usePoliciesStore((s) => s.policy.perDayLimitUsd);
  const getSpentInWindowUsd = useTransactionsStore((s) => s.getSpentInWindowUsd);
  const spent24h = getSpentInWindowUsd(ONE_DAY_MS);
  const remaining = Math.max(0, perDayLimitUsd - spent24h);
  const pct = perDayLimitUsd > 0 ? (spent24h / perDayLimitUsd) * 100 : 0;

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">Daily budget (24h)</span>
        <span className="font-medium">
          {formatUsd(remaining)} left of {formatUsd(perDayLimitUsd)}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}
