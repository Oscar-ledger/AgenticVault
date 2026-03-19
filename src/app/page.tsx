"use client";

import { useEffect, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTransactionsStore } from "@/stores/transactions";
import { fetchTransactions } from "@/lib/api";
import { formatUsd } from "@/lib/utils";
import { SpendingChart } from "@/components/dashboard/spending-chart";
import { BudgetGauge } from "@/components/dashboard/budget-gauge";
import { RecentTxList } from "@/components/dashboard/recent-tx-list";
import { AgentCards } from "@/components/dashboard/agent-cards";
import { AgenticStatement } from "@/components/dashboard/agentic-statement";
import { DollarSign, TrendingUp, ArrowLeftRight, Code2 } from "lucide-react";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_WEEK_MS = 7 * ONE_DAY_MS;
const ONE_MONTH_MS = 30 * ONE_DAY_MS;

export default function Dashboard() {
  const getSpentInWindowUsd = useTransactionsStore((s) => s.getSpentInWindowUsd);
  const replaceTransactions = useTransactionsStore((s) => s.replaceTransactions);
  const transactions = useTransactionsStore((s) => s.transactions);
  const spent24h = getSpentInWindowUsd(ONE_DAY_MS);
  const spentWeek = getSpentInWindowUsd(ONE_WEEK_MS);
  const spentMonth = getSpentInWindowUsd(ONE_MONTH_MS);

  const refetch = useCallback(async () => {
    const list = await fetchTransactions();
    replaceTransactions(list);
  }, [replaceTransactions]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener("agenticvault:tx-updated", handler);
    return () => window.removeEventListener("agenticvault:tx-updated", handler);
  }, [refetch]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Monitor agentic spending and budget across chains.
        </p>
      </div>

      <AgenticStatement />

      {transactions.length === 0 && (
        <Card className="border-dashed border-border bg-muted/20">
          <CardContent className="flex flex-col items-center justify-center gap-2 py-8 text-center">
            <p className="text-sm font-medium text-foreground">No payments yet</p>
            <p className="text-sm text-muted-foreground">
              Create a payment request from the Transactions page, or have an agent create one via the API.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Link href="/transactions">
                <span className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-accent">
                  <ArrowLeftRight className="h-4 w-4" />
                  Transactions
                </span>
              </Link>
              <Link href="/developers">
                <span className="inline-flex items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-sm font-medium hover:bg-accent">
                  <Code2 className="h-4 w-4" />
                  Agent API
                </span>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Spent (24h)
            </CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatUsd(spent24h)}</div>
            <p className="text-xs text-muted-foreground">
              Rolling 24-hour window
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Spent (7d)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatUsd(spentWeek)}</div>
            <p className="text-xs text-muted-foreground">
              Last 7 days
            </p>
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Spent (30d)
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatUsd(spentMonth)}</div>
            <p className="text-xs text-muted-foreground">
              Last 30 days
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Daily budget</CardTitle>
            <CardDescription>
              Remaining budget in the current 24h window
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BudgetGauge />
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Active agents</CardTitle>
            <CardDescription>
              Registered agents that can request payments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AgentCards />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Spending by chain</CardTitle>
            <CardDescription>
              Confirmed spend per network
            </CardDescription>
          </CardHeader>
          <CardContent>
            <SpendingChart />
          </CardContent>
        </Card>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle>Recent transactions</CardTitle>
            <CardDescription>
              Latest payment requests and confirmations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentTxList limit={8} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
