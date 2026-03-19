"use client";

import { useState, useEffect } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { usePoliciesStore } from "@/stores/policies";
import { CHAINS } from "@/lib/chains";
import { fetchPolicies, putPolicies } from "@/lib/api";
import type { ChainId } from "@/types";
import { Plus, Trash2 } from "lucide-react";

const CHAIN_IDS: ChainId[] = ["ethereum", "base", "polygon", "solana"];

export default function PoliciesPage() {
  const { policy, setPolicy, whitelist, addWhitelistEntry, removeWhitelistEntry, replaceState } = usePoliciesStore();
  const [role, setRole] = useState<"admin" | "viewer" | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((res) => res.json()).then((data) => setRole(data.role ?? null));
  }, []);

  useEffect(() => {
    fetchPolicies().then((data) => {
      if (data) replaceState(data.policy, data.whitelist);
    });
  }, [replaceState]);

  if (role === "viewer") {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Policies</h1>
        <Card className="border-border bg-card">
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Admin role required to change policies and whitelist. You can approve transactions from the Transactions page.</p>
            <Button variant="link" className="mt-2 px-0" asChild>
              <a href="/transactions">Go to Transactions</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }
  const [perTx, setPerTx] = useState(String(policy.perTxLimitUsd));
  const [perDay, setPerDay] = useState(String(policy.perDayLimitUsd));
  const [inactivityDays, setInactivityDays] = useState(String(policy.inactivityTimeoutDays));
  const [paused, setPaused] = useState(policy.paused);
  const [whitelistOpen, setWhitelistOpen] = useState(false);
  const [wlAddress, setWlAddress] = useState("");
  const [wlLabel, setWlLabel] = useState("");
  const [wlChainId, setWlChainId] = useState<ChainId>("ethereum");
  const [wlError, setWlError] = useState("");

  useEffect(() => {
    setPerTx(String(policy.perTxLimitUsd));
    setPerDay(String(policy.perDayLimitUsd));
    setInactivityDays(String(policy.inactivityTimeoutDays));
    setPaused(policy.paused);
  }, [policy.perTxLimitUsd, policy.perDayLimitUsd, policy.inactivityTimeoutDays, policy.paused]);

  const handleSaveLimits = async () => {
    const tx = parseFloat(perTx);
    const day = parseFloat(perDay);
    const inv = parseInt(inactivityDays, 10);
    if (!isNaN(tx) && tx > 0) setPolicy({ perTxLimitUsd: tx });
    if (!isNaN(day) && day > 0) setPolicy({ perDayLimitUsd: day });
    if (!isNaN(inv) && inv > 0) setPolicy({ inactivityTimeoutDays: inv });
    setPolicy({ paused });
    const state = usePoliciesStore.getState();
    await putPolicies(state.policy, state.whitelist);
  };

  const handleAddWhitelist = async () => {
    setWlError("");
    if (!wlAddress.trim()) {
      setWlError("Address is required.");
      return;
    }
    addWhitelistEntry({ address: wlAddress.trim(), label: wlLabel.trim() || undefined, chainId: wlChainId });
    setWlAddress("");
    setWlLabel("");
    setWhitelistOpen(false);
    const state = usePoliciesStore.getState();
    await putPolicies(state.policy, state.whitelist);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Policies</h1>
        <p className="text-muted-foreground">
          Guardrails: per-tx and per-day limits, whitelist, inactivity timeout.
        </p>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Limits</CardTitle>
          <CardDescription>
            Default per-transaction and per-day (rolling 24h) limits. Agents can override these.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-2">
              <Label>Per-transaction limit (USD)</Label>
              <Input
                type="number"
                step="0.01"
                value={perTx}
                onChange={(e) => setPerTx(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Per-day limit (USD)</Label>
              <Input
                type="number"
                step="0.01"
                value={perDay}
                onChange={(e) => setPerDay(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <Label>Inactivity timeout (days)</Label>
              <Input
                type="number"
                min="1"
                value={inactivityDays}
                onChange={(e) => setInactivityDays(e.target.value)}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="paused"
              checked={paused}
              onChange={(e) => setPaused(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <Label htmlFor="paused">Vault paused (no new transactions)</Label>
          </div>
          <Button onClick={handleSaveLimits}>Save limits</Button>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Recipient whitelist</CardTitle>
              <CardDescription>
                Only these addresses can receive agentic payments per chain.
              </CardDescription>
            </div>
            <Dialog open={whitelistOpen} onOpenChange={setWhitelistOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add address
                </Button>
              </DialogTrigger>
              <DialogContent className="border-border bg-card sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add whitelist entry</DialogTitle>
                  <DialogDescription>
                    Approve an address to receive payments on a specific chain.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label>Chain</Label>
                    <Select value={wlChainId} onValueChange={(v) => setWlChainId(v as ChainId)}>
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
                    <Label>Address</Label>
                    <Input
                      value={wlAddress}
                      onChange={(e) => setWlAddress(e.target.value)}
                      placeholder="0x… or Solana address"
                    />
                  </div>
                  <div className="grid gap-2">
                    <Label>Label (optional)</Label>
                    <Input
                      value={wlLabel}
                      onChange={(e) => setWlLabel(e.target.value)}
                      placeholder="e.g. API provider"
                    />
                  </div>
                  {wlError && <p className="text-sm text-destructive">{wlError}</p>}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setWhitelistOpen(false)}>
                    Cancel
                  </Button>
                  <Button onClick={handleAddWhitelist}>Add</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Chain</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Label</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {whitelist.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center text-muted-foreground">
                    No whitelist entries. Add addresses to allow agentic payments to recipients.
                  </TableCell>
                </TableRow>
              ) : (
                whitelist.map((e) => (
                  <TableRow key={`${e.chainId}-${e.address}`}>
                    <TableCell>
                      <span className="font-medium">{CHAINS[e.chainId].name}</span>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{e.address.slice(0, 12)}…</TableCell>
                    <TableCell className="text-muted-foreground">{e.label ?? "—"}</TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={async () => {
                          removeWhitelistEntry(e.address, e.chainId);
                          const state = usePoliciesStore.getState();
                          await putPolicies(state.policy, state.whitelist);
                        }}
                        title="Remove"
                        className="text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
