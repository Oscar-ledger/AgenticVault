"use client";

import { useAccount, useDisconnect, useConnect } from "wagmi";
import { useWalletModal } from "@solana/wallet-adapter-react-ui";
import { useWallet } from "@solana/wallet-adapter-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, LogOut, ChevronDown, ShieldCheck } from "lucide-react";
import { useAuthStore } from "@/stores/auth";
import { AuthSignIn } from "./auth-sign-in";

function truncate(str: string, n: number) {
  if (str.length <= n) return str;
  return `${str.slice(0, n)}…${str.slice(-4)}`;
}

export function ConnectButton() {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const { connect, connectors } = useConnect();
  const { setVisible: setWalletModalVisible } = useWalletModal();
  const { publicKey, connected: solanaConnected } = useWallet();
  const isEvmAuth = useAuthStore((s) => address && s.isAuthenticated(address, "evm"));
  const isSolanaAuth = useAuthStore((s) => publicKey && s.isAuthenticated(publicKey.toBase58(), "solana"));
  const removeAuth = useAuthStore((s) => s.removeAuth);

  const evmAddress = address ?? null;
  const solanaAddress = publicKey?.toBase58() ?? null;
  const evmShort = evmAddress ? truncate(evmAddress, 10) : null;
  const solanaShort = solanaAddress ? truncate(solanaAddress, 10) : null;

  if (isConnected && evmAddress) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Wallet className="h-4 w-4" />
            {evmShort}
            {isEvmAuth && <ShieldCheck className="h-3 w-3 text-green-500" />}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem disabled className="text-muted-foreground">
            EVM connected
          </DropdownMenuItem>
          {isEvmAuth ? (
            <DropdownMenuItem
              onClick={() => {
                removeAuth(evmAddress, "evm");
              }}
            >
              Revoke authentication
            </DropdownMenuItem>
          ) : (
            <AuthSignIn evmAddress={evmAddress} variant="menuitem" />
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => disconnect()}>
            <LogOut className="mr-2 h-4 w-4" />
            Disconnect
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  if (solanaConnected && solanaAddress) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="gap-2">
            <Wallet className="h-4 w-4" />
            {solanaShort} (SOL)
            {isSolanaAuth && <ShieldCheck className="h-3 w-3 text-green-500" />}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem disabled className="text-muted-foreground">
            Solana connected
          </DropdownMenuItem>
          {isSolanaAuth ? (
            <DropdownMenuItem
              onClick={() => {
                removeAuth(solanaAddress, "solana");
              }}
            >
              Revoke authentication
            </DropdownMenuItem>
          ) : (
            <AuthSignIn solanaAddress={solanaAddress} variant="menuitem" />
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => setWalletModalVisible(true)}>
            Change wallet
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="default" size="sm" className="gap-2">
          <Wallet className="h-4 w-4" />
          Connect wallet
          <ChevronDown className="h-3 w-3" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {connectors.map((connector) => (
          <DropdownMenuItem
            key={connector.uid}
            onClick={() => connect({ connector })}
          >
            <span className="font-medium">{connector.name}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem onClick={() => setWalletModalVisible(true)}>
          <span className="font-medium">Solana</span> — Phantom, Solflare, Ledger
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
