"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConnectButton } from "@/components/wallet/connect-button";
import { AuthSignIn } from "@/components/wallet/auth-sign-in";
import { useAccount, useChainId } from "wagmi";
import { useWallet } from "@solana/wallet-adapter-react";
import { useAuthStore } from "@/stores/auth";
import { CHAINS } from "@/lib/chains";
import { Wallet, Link2, ShieldCheck, Copy, Bot, Quote, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatShortAddress } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export default function SettingsPage() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const { publicKey, connected: solanaConnected } = useWallet();
  const authWallets = useAuthStore((s) => s.wallets);
  const isEvmAuthed = address && authWallets.some((w) => w.chainId === "evm" && w.address === address.toLowerCase());
  const isSolanaAuthed = publicKey && authWallets.some((w) => w.chainId === "solana" && w.address === publicKey.toBase58());

  const [statementInput, setStatementInput] = useState("");
  const [statementLoading, setStatementLoading] = useState(true);
  const [statementSaving, setStatementSaving] = useState(false);
  const [statementSaved, setStatementSaved] = useState(false);
  const [role, setRole] = useState<"admin" | "viewer" | null>(null);
  const [adminAddresses, setAdminAddresses] = useState<string[]>([]);
  const [adminInput, setAdminInput] = useState("");
  const [adminSaving, setAdminSaving] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => setRole(data.role ?? null));
  }, []);

  useEffect(() => {
    if (role !== "admin") return;
    fetch("/api/admins")
      .then((res) => res.json())
      .then((data) => {
        setAdminAddresses(data.addresses ?? []);
        setAdminInput((data.addresses ?? []).join("\n"));
      })
      .catch(() => {});
  }, [role]);

  useEffect(() => {
    fetch("/api/statement")
      .then((res) => res.json())
      .then((data) => {
        setStatementInput(data.statement ?? "");
      })
      .finally(() => setStatementLoading(false));
  }, []);

  const saveStatement = async () => {
    setStatementSaving(true);
    setStatementSaved(false);
    try {
      await fetch("/api/statement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ statement: statementInput }),
      });
      setStatementSaved(true);
    } finally {
      setStatementSaving(false);
    }
  };

  const saveAdmins = async () => {
    const addresses = adminInput
      .split(/\n/)
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    setAdminSaving(true);
    try {
      const res = await fetch("/api/admins", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ addresses }),
      });
      const data = await res.json();
      if (data.addresses) {
        setAdminAddresses(data.addresses);
        setAdminInput(data.addresses.join("\n"));
      }
    } finally {
      setAdminSaving(false);
    }
  };

  const copyAddress = (addr: string) => {
    navigator.clipboard.writeText(addr);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Wallet connection, authentication, and preferences.
        </p>
        {role && (
          <p className="mt-1 text-sm text-muted-foreground">
            Role: <Badge variant={role === "admin" ? "default" : "secondary"}>{role}</Badge>
            {role === "viewer" && " — You can approve transactions; only admins can change policies and manage agents."}
          </p>
        )}
      </div>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Wallet connection
          </CardTitle>
          <CardDescription>
            Connect MetaMask, Rabby, Phantom, or Ledger (EVM and Solana). WalletConnect also supported. Your keys never leave your device.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ConnectButton />
          {isConnected && address && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>EVM connected · Chain ID: {chainId}</span>
              {isEvmAuthed ? (
                <span className="flex items-center gap-1 text-green-500">
                  <ShieldCheck className="h-3 w-3" /> Authenticated
                </span>
              ) : (
                <AuthSignIn evmAddress={address} />
              )}
            </div>
          )}
          {solanaConnected && publicKey && (
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>Solana connected</span>
              {isSolanaAuthed ? (
                <span className="flex items-center gap-1 text-green-500">
                  <ShieldCheck className="h-3 w-3" /> Authenticated
                </span>
              ) : (
                <AuthSignIn solanaAddress={publicKey.toBase58()} />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {role === "admin" && (
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Admin list
            </CardTitle>
            <CardDescription>
              Addresses that can change policies, manage agents, and edit API keys. One per line (EVM lowercase). Empty = everyone with a session is admin.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2">
              <Label htmlFor="admins">Admin addresses</Label>
              <textarea
                id="admins"
                className="min-h-[120px] w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-mono ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={adminInput}
                onChange={(e) => setAdminInput(e.target.value)}
                placeholder="0x1234...&#10;0x5678..."
              />
            </div>
            <Button onClick={saveAdmins} disabled={adminSaving}>
              {adminSaving ? "Saving…" : "Save admin list"}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Quote className="h-5 w-5" />
            Agentic statement
          </CardTitle>
          <CardDescription>
            Set the shared statement shown on the dashboard. Once saved, everyone sees it.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {statementLoading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <>
              <div className="grid gap-2">
                <Label htmlFor="statement">Statement</Label>
                <Input
                  id="statement"
                  value={statementInput}
                  onChange={(e) => setStatementInput(e.target.value)}
                  placeholder="e.g. Ledger-secured agentic spending for everyone."
                  readOnly={role === "viewer"}
                  className={role === "viewer" ? "bg-muted/50" : undefined}
                />
              </div>
              {role !== "viewer" && (
                <Button onClick={saveStatement} disabled={statementSaving}>
                  {statementSaving ? "Saving…" : statementSaved ? "Saved" : "Save for everyone"}
                </Button>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            Authenticated wallets
          </CardTitle>
          <CardDescription>
            Wallets that have signed in. Use these addresses to receive funds for agentic spending (deposit to your own wallet).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {authWallets.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No authenticated wallets. Connect a wallet and choose &quot;Sign in to authenticate&quot; in the menu.
            </p>
          ) : (
            <ul className="space-y-2">
              {authWallets.map((w) => (
                <li
                  key={`${w.chainId}-${w.address}`}
                  className="flex items-center justify-between rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"
                >
                  <div>
                    <span className="font-mono">{formatShortAddress(w.address)}</span>
                    <span className="ml-2 text-muted-foreground">({w.chainId})</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => copyAddress(w.address)}
                    title="Copy address"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            Deposit funds to an authenticated address to use for agentic payments. You approve each transaction from this dashboard.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            Agent authentication (API)
          </CardTitle>
          <CardDescription>
            Headless agents can authenticate and check auth via the API. Use the session cookie for subsequent requests.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="rounded-md border border-border bg-muted/30 p-3 font-mono text-xs">
            <p className="text-muted-foreground">1. Get challenge</p>
            <p>GET /api/auth/challenge?address=0x...&amp;chainId=evm</p>
            <p className="mt-2 text-muted-foreground">2. Sign the returned &quot;message&quot; with your wallet</p>
            <p className="text-muted-foreground">3. Verify (receives session cookie)</p>
            <p>POST /api/auth/verify {"{ address, chainId, message, signature }"}</p>
            <p className="mt-2 text-muted-foreground">4. Check auth</p>
            <p>GET /api/auth/me (with cookie)</p>
          </div>
          <p className="text-muted-foreground">
            EVM signature: hex. Solana signature: base64-encoded bytes. Same message format as in-app sign-in.
          </p>
        </CardContent>
      </Card>

      <Card className="border-border bg-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Supported chains
          </CardTitle>
          <CardDescription>
            AgenticVault supports the following networks. RPC endpoints use public defaults unless overridden via env.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {(["ethereum", "base", "polygon", "solana"] as const).map((id) => {
              const chain = CHAINS[id];
              return (
                <li
                  key={id}
                  className="flex items-center justify-between rounded-md border border-border bg-muted/30 px-3 py-2 text-sm"
                >
                  <span className="font-medium">{chain.name}</span>
                  <span className="text-muted-foreground">{chain.nativeSymbol}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Optional env: NEXT_PUBLIC_ETH_RPC_URL, NEXT_PUBLIC_BASE_RPC_URL, NEXT_PUBLIC_POLYGON_RPC_URL, NEXT_PUBLIC_SOLANA_RPC_URL, NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
