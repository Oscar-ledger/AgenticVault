"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { useTransactionsStore } from "@/stores/transactions";
import { CHAINS } from "@/lib/chains";
import type { ChainId } from "@/types";

const CHAIN_COLORS: Record<ChainId, string> = {
  ethereum: "hsl(221, 83%, 53%)",
  base: "hsl(215, 100%, 50%)",
  polygon: "hsl(263, 70%, 50%)",
  solana: "hsl(152, 69%, 41%)",
};

export function SpendingChart() {
  const transactions = useTransactionsStore((s) => s.transactions);
  const confirmed = transactions.filter((t) => t.status === "confirmed");
  const byChain = (["ethereum", "base", "polygon", "solana"] as ChainId[]).map(
    (id) => ({
      chainId: id,
      name: CHAINS[id].name,
      value: confirmed
        .filter((t) => t.chainId === id)
        .reduce((sum, t) => sum + t.valueUsd, 0),
    })
  );

  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={byChain} margin={{ top: 8, right: 8, left: 8, bottom: 8 }}>
          <XAxis
            dataKey="name"
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            tickFormatter={(v) => `$${v}`}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "var(--radius)",
            }}
            labelStyle={{ color: "hsl(var(--foreground))" }}
            formatter={(value: number) => [`$${value.toFixed(2)}`, "Spent"]}
            labelFormatter={(label) => label}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {byChain.map((entry, index) => (
              <Cell
                key={entry.chainId}
                fill={CHAIN_COLORS[entry.chainId as ChainId]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
