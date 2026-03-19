"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useAgentsStore } from "@/stores/agents";
import { usePoliciesStore } from "@/stores/policies";
import { useUiStore } from "@/stores/ui";
import { useTransactionsStore } from "@/stores/transactions";
import { fetchTransactions, createIntent } from "@/lib/api";
import { CHAINS } from "@/lib/chains";
import { formatUsd, formatDate, formatShortAddress } from "@/lib/utils";
import type { ChainId, TransactionStatus, Transaction } from "@/types";
import { Plus, Download, Search } from "lucide-react";

const CHAIN_IDS: ChainId[] = ["ethereum", "base", "polygon", "solana"];
const STATUSES: TransactionStatus[] = ["pending", "submitted", "confirmed", "failed", "rejected"];

const statusVariant: Record<TransactionStatus, "default" | "secondary" | "success" | "destructive" | "warning"> = {
  pending: "warning",
  submitted: "secondary",
  confirmed: "success",
  failed: "destructive",
  rejected: "destructive",
};

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function exportCsv(txs: Array<{ id: string; chainId: string; agentId: string; to: string; valueUsd: number; status: string; createdAt: number; txHash?: string }>) {
  const headers = ["id", "chainId", "agentId", "to", "valueUsd", "status", "createdAt", "txHash"];
  const rows = txs.map((t) => [t.id, t.chainId, t.agentId, t.to, t.valueUsd, t.status, new Date(t.createdAt).toISOString(), t.txHash ?? ""]);
  const csv = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `agenticvault-transactions-${Date.now()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function TransactionsPage() {
  const agents = useAgentsStore((s) => s.agents);
  const getAgent = useAgentsStore((s) => s.getAgent);
  const policy = usePoliciesStore((s) => s.policy);
  const whitelist = usePoliciesStore((s) => s.whitelist);
  const setApprovalTx = useUiStore((s) => s.setApprovalTx);

  const [serverTxs, setServerTxs] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [chainFilter, setChainFilter] = useState<ChainId | "all">("all");
  const [statusFilter, setStatusFilter] = useState<TransactionStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [formAgentId, setFormAgentId] = useState("");
  const [formChainId, setFormChainId] = useState<ChainId>("ethereum");
  const [formTo, setFormTo] = useState("");
  const [formValueUsd, setFormValueUsd] = useState("");
  const [formReason, setFormReason] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState("");

  const replaceTransactions = useTransactionsStore((s) => s.replaceTransactions);
  const refetch = useCallback(async () => {
    const list = await fetchTransactions();
    setServerTxs(list);
    replaceTransactions(list);
  }, [replaceTransactions]);

  useEffect(() => {
    refetch().finally(() => setLoading(false));
  }, [refetch]);

  useEffect(() => {
    const handler = () => refetch();
    window.addEventListener("agenticvault:tx-updated", handler);
    return () => window.removeEventListener("agenticvault:tx-updated", handler);
  }, [refetch]);

  useEffect(() => {
    const hasPending = serverTxs.some((t) => t.status === "pending");
    if (!hasPending) return;
    const interval = setInterval(refetch, 8000);
    return () => clearInterval(interval);
  }, [serverTxs, refetch]);

  const filtered = useMemo(() => {
    return serverTxs.filter((tx) => {
      if (chainFilter !== "all" && tx.chainId !== chainFilter) return false;
      if (statusFilter !== "all" && tx.status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        if (!tx.to.toLowerCase().includes(q) && !tx.agentId.toLowerCase().includes(q) && !(tx.reason?.toLowerCase().includes(q))) return false;
      }
      return true;
    });
  }, [serverTxs, chainFilter, statusFilter, search]);

  const handleRequestPayment = async () => {
    setFormError("");
    const agent = formAgentId ? getAgent(formAgentId) : undefined;
    if (!agent) {
      setFormError("Select an agent.");
      return;
    }
    const valueUsd = parseFloat(formValueUsd);
    if (isNaN(valueUsd) || valueUsd <= 0) {
      setFormError("Enter a valid USD amount.");
      return;
    }
    const valueWei = formChainId === "solana" ? String(Math.floor(valueUsd * 1e9 / 150)) : String(BigInt(1e18) * BigInt(Math.floor(valueUsd * 100)) / BigInt(100));
    try {
      const tx = await createIntent({
        agentId: agent.id,
        chainId: formChainId,
        to: formTo,
        valueWei,
        valueUsd,
        reason: formReason || undefined,
        policy,
        agent,
        whitelist,
      });
      setFormOpen(false);
      setFormAgentId("");
      setFormTo("");
      setFormValueUsd("");
      setFormReason("");
      setServerTxs((prev) => [tx, ...prev]);
      replaceTransactions([tx, ...serverTxs]);
      setApprovalTx(tx);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "Failed to create intent.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Transactions</h1>
          <p className="text-muted-foreground">
            Full ledger of agentic payments and approvals.
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={formOpen} onOpenChange={setFormOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                New payment request
              </Button>
            </DialogTrigger>
            <DialogContent className="border-border bg-card sm:max-w-md">
              <DialogHeader>
                <DialogTitle>New payment request</DialogTitle>
                <DialogDescription>
                  Create a payment intent. You will be asked to approve it with your wallet.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label>Agent</Label>
                  <Select value={formAgentId} onValueChange={setFormAgentId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select agent" />
                    </SelectTrigger>
                    <SelectContent>
                      {agents.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Chain</Label>
                  <Select value={formChainId} onValueChange={(v) => setFormChainId(v as ChainId)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHAIN_IDS.map((id) => (
                        <SelectItem key={id} value={id}>
                          {CHAINS[id].name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label>Recipient address</Label>
                  <Input
                    value={formTo}
                    onChange={(e) => setFormTo(e.target.value)}
                    placeholder="0x… or Solana address"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Amount (USD)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formValueUsd}
                    onChange={(e) => setFormValueUsd(e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Reason (optional)</Label>
                  <Input
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    placeholder="e.g. API credits"
                  />
                </div>
                {formError && (
                  <p className="text-sm text-destructive">{formError}</p>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setFormOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleRequestPayment}>Create & approve</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="icon" onClick={() => exportCsv(filtered)} title="Export CSV">
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Chain, status, and search</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-4">
          <Select value={chainFilter} onValueChange={(v) => setChainFilter(v as ChainId | "all")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Chain" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All chains</SelectItem>
              {CHAIN_IDS.map((id) => (
                <SelectItem key={id} value={id}>{CHAINS[id].name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as TransactionStatus | "all")}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {STATUSES.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search address, agent, reason…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardContent className="p-0">
          {/* Desktop: scrollable table */}
          <div className="hidden overflow-x-auto md:block">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Chain</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>To</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      Loading…
                    </TableCell>
                  </TableRow>
                ) : filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-12">
                      <div className="flex flex-col items-center justify-center gap-3 text-center">
                        <p className="text-sm font-medium text-foreground">No transactions yet</p>
                        <p className="max-w-sm text-sm text-muted-foreground">
                          Create a payment request here, or register an agent and have it POST to the API.
                        </p>
                        <div className="flex flex-wrap justify-center gap-2">
                          <Button size="sm" onClick={() => setFormOpen(true)}>
                            <Plus className="mr-2 h-4 w-4" />
                            New payment request
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href="/agents">Add agent</a>
                          </Button>
                          <Button size="sm" variant="outline" asChild>
                            <a href="/developers">Agent API</a>
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((tx) => {
                    const agent = getAgent(tx.agentId);
                    const chain = CHAINS[tx.chainId];
                    return (
                      <TableRow key={tx.id}>
                        <TableCell className="text-muted-foreground">
                          {formatDate(tx.createdAt)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{chain.name}</Badge>
                        </TableCell>
                        <TableCell>{agent?.name ?? tx.agentId}</TableCell>
                        <TableCell className="font-mono text-xs">
                          {formatShortAddress(tx.to)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatUsd(tx.valueUsd)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariant[tx.status]}>{tx.status}</Badge>
                        </TableCell>
                        <TableCell>
                          {tx.status === "pending" && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setApprovalTx(tx)}
                            >
                              Approve
                            </Button>
                          )}
                          {tx.txHash && (
                            <a
                              href={`${chain.explorerTxUrl}${tx.txHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary text-sm hover:underline"
                            >
                              View
                            </a>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          {/* Mobile: card layout */}
          <div className="p-4 md:hidden">
            {loading ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
                <p className="text-sm font-medium text-foreground">No transactions yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Create a payment request here, or register an agent and have it POST to the API.
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Button size="sm" onClick={() => setFormOpen(true)}>
                    <Plus className="mr-2 h-4 w-4" />
                    New payment request
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a href="/agents">Add agent</a>
                  </Button>
                  <Button size="sm" variant="outline" asChild>
                    <a href="/developers">Agent API</a>
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {filtered.map((tx) => {
                  const agent = getAgent(tx.agentId);
                  const chain = CHAINS[tx.chainId];
                  return (
                    <div
                      key={tx.id}
                      className="rounded-lg border border-border bg-muted/30 p-3 text-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant={statusVariant[tx.status]}>{tx.status}</Badge>
                        <span className="font-medium">{formatUsd(tx.valueUsd)}</span>
                      </div>
                      <p className="mt-1 text-muted-foreground">{chain.name} · {agent?.name ?? tx.agentId}</p>
                      <p className="font-mono text-xs">{formatShortAddress(tx.to)}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(tx.createdAt)}</p>
                      <div className="mt-2 flex gap-2">
                        {tx.status === "pending" && (
                          <Button variant="outline" size="sm" onClick={() => setApprovalTx(tx)}>
                            Approve
                          </Button>
                        )}
                        {tx.txHash && (
                          <a href={`${chain.explorerTxUrl}${tx.txHash}`} target="_blank" rel="noopener noreferrer" className="text-primary text-sm hover:underline">
                            View tx
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
