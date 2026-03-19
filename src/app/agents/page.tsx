"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useAgentsStore } from "@/stores/agents";
import { formatShortAddress, formatDate } from "@/lib/utils";
import { fetchAgents, createAgentApi, updateAgentApi, deleteAgentApi, fetchAgentKeys, revokeAgentKey } from "@/lib/api";
import type { Agent, ChainId } from "@/types";
import { CHAINS } from "@/lib/chains";
import { Plus, Pencil, Trash2, Key } from "lucide-react";

const CHAIN_IDS: ChainId[] = ["ethereum", "base", "polygon", "solana"];

export default function AgentsPage() {
  const agents = useAgentsStore((s) => s.agents);
  const setAgents = useAgentsStore((s) => s.setAgents);
  const [role, setRole] = useState<"admin" | "viewer" | null>(null);

  useEffect(() => {
    fetch("/api/auth/me").then((res) => res.json()).then((data) => setRole(data.role ?? null));
  }, []);

  useEffect(() => {
    if (role !== "admin") return;
    fetchAgents().then((list) => setAgents(list));
  }, [role, setAgents]);

  if (role === "viewer") {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold tracking-tight">Agents</h1>
        <Card className="border-border bg-card">
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Admin role required to manage agents. You can approve transactions from the Transactions page.</p>
            <Button variant="link" className="mt-2 px-0" asChild>
              <a href="/transactions">Go to Transactions</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [allowedChains, setAllowedChains] = useState<ChainId[]>(["ethereum"]);
  const [perTxLimitUsd, setPerTxLimitUsd] = useState("");
  const [perDayLimitUsd, setPerDayLimitUsd] = useState("");
  const [error, setError] = useState("");
  const [apiKeyAgent, setApiKeyAgent] = useState<Agent | null>(null);
  const [createdApiKey, setCreatedApiKey] = useState<string | null>(null);
  const [apiKeyLoading, setApiKeyLoading] = useState(false);
  const [agentKeysList, setAgentKeysList] = useState<{ id: string; agentId: string; createdAt: number }[]>([]);

  const toggleChain = (id: ChainId) => {
    setAllowedChains((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const resetForm = () => {
    setName("");
    setWalletAddress("");
    setAllowedChains(["ethereum"]);
    setPerTxLimitUsd("");
    setPerDayLimitUsd("");
    setEditingId(null);
    setError("");
  };

  const handleOpen = (agentId?: string) => {
    resetForm();
    if (agentId) {
      const agent = agents.find((a) => a.id === agentId);
      if (agent) {
        setEditingId(agent.id);
        setName(agent.name);
        setWalletAddress(agent.walletAddress);
        setAllowedChains(agent.allowedChains);
        setPerTxLimitUsd(agent.perTxLimitUsd != null ? String(agent.perTxLimitUsd) : "");
        setPerDayLimitUsd(agent.perDayLimitUsd != null ? String(agent.perDayLimitUsd) : "");
      }
    }
    setOpen(true);
  };

  const handleSubmit = async () => {
    setError("");
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    if (!walletAddress.trim()) {
      setError("Wallet address is required.");
      return;
    }
    if (allowedChains.length === 0) {
      setError("Select at least one chain.");
      return;
    }
    const perTx = perTxLimitUsd ? parseFloat(perTxLimitUsd) : undefined;
    const perDay = perDayLimitUsd ? parseFloat(perDayLimitUsd) : undefined;
    const payload = {
      name: name.trim(),
      walletAddress: walletAddress.trim(),
      allowedChains,
      perTxLimitUsd: perTx,
      perDayLimitUsd: perDay,
    };
    if (editingId) {
      await updateAgentApi(editingId, payload);
    } else {
      await createAgentApi(payload);
    }
    const list = await fetchAgents();
    setAgents(list);
    setOpen(false);
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Agents</h1>
          <p className="text-muted-foreground">
            Register and manage agents that can request payments.
          </p>
        </div>
        <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={() => handleOpen()}>
              <Plus className="h-4 w-4" />
              Add agent
            </Button>
          </DialogTrigger>
          <DialogContent className="border-border bg-card sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit agent" : "Add agent"}</DialogTitle>
              <DialogDescription>
                Agent identity and allowed chains. Budget overrides are optional.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Name</Label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. OpenClaw"
                />
              </div>
              <div className="grid gap-2">
                <Label>Wallet address</Label>
                <Input
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                  placeholder="0x… or Solana address"
                />
              </div>
              <div className="grid gap-2">
                <Label>Allowed chains</Label>
                <div className="flex flex-wrap gap-2">
                  {CHAIN_IDS.map((id) => (
                    <Badge
                      key={id}
                      variant={allowedChains.includes(id) ? "default" : "outline"}
                      className="cursor-pointer"
                      onClick={() => toggleChain(id)}
                    >
                      {CHAINS[id].name}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label>Per-tx limit (USD, optional)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={perTxLimitUsd}
                    onChange={(e) => setPerTxLimitUsd(e.target.value)}
                    placeholder="Use global"
                  />
                </div>
                <div className="grid gap-2">
                  <Label>Per-day limit (USD, optional)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={perDayLimitUsd}
                    onChange={(e) => setPerDayLimitUsd(e.target.value)}
                    placeholder="Use global"
                  />
                </div>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {editingId ? "Save" : "Add agent"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle>Registered agents</CardTitle>
          <CardDescription>
            These identities can request agentic payments (subject to policies).
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="hidden overflow-x-auto md:block">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Wallet</TableHead>
                  <TableHead>Chains</TableHead>
                  <TableHead>Limits</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {agents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      No agents yet. Add one to get started.
                    </TableCell>
                  </TableRow>
                ) : (
                  agents.map((agent) => (
                    <TableRow key={agent.id}>
                      <TableCell className="font-medium">{agent.name}</TableCell>
                      <TableCell className="font-mono text-xs">
                        {formatShortAddress(agent.walletAddress)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {agent.allowedChains.map((c) => (
                            <Badge key={c} variant="outline" className="text-xs">
                              {CHAINS[c].name}
                            </Badge>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {agent.perTxLimitUsd != null && `$${agent.perTxLimitUsd} tx`}
                        {agent.perTxLimitUsd != null && agent.perDayLimitUsd != null && " · "}
                        {agent.perDayLimitUsd != null && `$${agent.perDayLimitUsd} day`}
                        {agent.perTxLimitUsd == null && agent.perDayLimitUsd == null && "Global"}
                      </TableCell>
                      <TableCell>
                        {agent.paused ? (
                          <Badge variant="warning">Paused</Badge>
                        ) : (
                          <Badge variant="success">Active</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => { setApiKeyAgent(agent); setCreatedApiKey(null); fetchAgentKeys(agent.id).then(setAgentKeysList); }}
                            title="Create API key"
                          >
                            <Key className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpen(agent.id)}
                            title="Edit"
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={async () => {
                              await updateAgentApi(agent.id, { paused: !agent.paused });
                              const list = await fetchAgents();
                              setAgents(list);
                            }}
                            title={agent.paused ? "Unpause" : "Pause"}
                          >
                            {agent.paused ? "Resume" : "Pause"}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={async () => {
                              await deleteAgentApi(agent.id);
                              const list = await fetchAgents();
                              setAgents(list);
                            }}
                            title="Remove"
                            className="text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <div className="p-4 md:hidden">
            {agents.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No agents yet. Add one to get started.</p>
            ) : (
              <div className="space-y-3">
                {agents.map((agent) => (
                  <div
                    key={agent.id}
                    className="rounded-lg border border-border bg-muted/30 p-3 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{agent.name}</span>
                      {agent.paused ? (
                        <Badge variant="warning">Paused</Badge>
                      ) : (
                        <Badge variant="success">Active</Badge>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-xs text-muted-foreground">{formatShortAddress(agent.walletAddress)}</p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {agent.allowedChains.map((c) => (
                        <Badge key={c} variant="outline" className="text-xs">
                          {CHAINS[c].name}
                        </Badge>
                      ))}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {agent.perTxLimitUsd != null && `$${agent.perTxLimitUsd} tx`}
                      {agent.perTxLimitUsd != null && agent.perDayLimitUsd != null && " · "}
                      {agent.perDayLimitUsd != null && `$${agent.perDayLimitUsd} day`}
                      {agent.perTxLimitUsd == null && agent.perDayLimitUsd == null && "Global"}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setApiKeyAgent(agent); setCreatedApiKey(null); fetchAgentKeys(agent.id).then(setAgentKeysList); }}
                      >
                        <Key className="mr-1 h-3 w-3" /> Key
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleOpen(agent.id)}>
                        <Pencil className="mr-1 h-3 w-3" /> Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          await updateAgentApi(agent.id, { paused: !agent.paused });
                          const list = await fetchAgents();
                          setAgents(list);
                        }}
                      >
                        {agent.paused ? "Resume" : "Pause"}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-destructive"
                        onClick={async () => {
                          await deleteAgentApi(agent.id);
                          const list = await fetchAgents();
                          setAgents(list);
                        }}
                      >
                        <Trash2 className="mr-1 h-3 w-3" /> Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!apiKeyAgent} onOpenChange={(open) => { if (!open) { setApiKeyAgent(null); setCreatedApiKey(null); } }}>
        <DialogContent className="border-border bg-card sm:max-w-md">
          <DialogHeader>
            <DialogTitle>API keys</DialogTitle>
            <DialogDescription>
              {createdApiKey
                ? "Copy this key and store it securely. It will not be shown again."
                : `Manage API keys for "${apiKeyAgent?.name}". Headless agents use keys to create intents without signing.`}
            </DialogDescription>
          </DialogHeader>
          {createdApiKey ? (
            <div className="space-y-3 py-2">
              <pre className="break-all rounded-md border border-border bg-muted/50 p-3 font-mono text-xs">
                {createdApiKey}
              </pre>
              <Button
                variant="outline"
                size="sm"
                onClick={() => { navigator.clipboard.writeText(createdApiKey); }}
              >
                Copy
              </Button>
              <Button variant="ghost" size="sm" onClick={() => { setCreatedApiKey(null); if (apiKeyAgent) fetchAgentKeys(apiKeyAgent.id).then(setAgentKeysList); }}>
                Back to list
              </Button>
            </div>
          ) : (
            <div className="space-y-3 py-2">
              {agentKeysList.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Existing keys</p>
                  <ul className="space-y-1 rounded-md border border-border bg-muted/20 p-2 text-sm">
                    {agentKeysList.map((k) => (
                      <li key={k.id} className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Created {formatDate(k.createdAt)}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={async () => {
                            await revokeAgentKey(k.id);
                            if (apiKeyAgent) fetchAgentKeys(apiKeyAgent.id).then(setAgentKeysList);
                          }}
                        >
                          Revoke
                        </Button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <DialogFooter>
                <Button variant="outline" onClick={() => setApiKeyAgent(null)}>Close</Button>
                <Button
                  disabled={apiKeyLoading || !apiKeyAgent}
                  onClick={async () => {
                    if (!apiKeyAgent) return;
                    setApiKeyLoading(true);
                    try {
                      const res = await fetch("/api/agent-keys", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ agentId: apiKeyAgent.id }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (data.apiKey) setCreatedApiKey(data.apiKey);
                      else setError(data.error ?? "Failed to create key");
                    } finally {
                      setApiKeyLoading(false);
                    }
                  }}
                >
                  {apiKeyLoading ? "Creating…" : "Create new key"}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
