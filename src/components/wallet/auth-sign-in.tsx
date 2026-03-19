"use client";

import { useCallback, useState } from "react";
import { useSignMessage } from "wagmi";
import { useWallet } from "@solana/wallet-adapter-react";
import { verifyMessage } from "viem";
import { useAuthStore } from "@/stores/auth";
import { buildAuthMessage, generateNonce } from "@/lib/auth-message";
import { Button } from "@/components/ui/button";
import { ShieldCheck, Loader2 } from "lucide-react";

type AuthSignInProps = {
  /** EVM address (when chain is evm) */
  evmAddress?: string;
  /** Solana publicKey base58 (when chain is solana) */
  solanaAddress?: string;
  onSuccess?: () => void;
  onError?: (err: string) => void;
  variant?: "button" | "menuitem";
};

export function AuthSignIn({
  evmAddress,
  solanaAddress,
  onSuccess,
  onError,
  variant = "button",
}: AuthSignInProps) {
  const [loading, setLoading] = useState(false);
  const { signMessageAsync } = useSignMessage();
  const { signMessage: solanaSignMessage } = useWallet();
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);

  const handleSignEvm = useCallback(async () => {
    if (!evmAddress) return;
    setLoading(true);
    try {
      const nonce = generateNonce();
      const issuedAt = new Date().toISOString();
      const message = buildAuthMessage({ address: evmAddress, nonce, issuedAt });
      const sig = await signMessageAsync({ message });
      const valid = await verifyMessage({
        address: evmAddress as `0x${string}`,
        message,
        signature: sig as `0x${string}`,
      });
      if (valid) {
        setAuthenticated(evmAddress, "evm");
        onSuccess?.();
      } else {
        onError?.("Invalid signature");
      }
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }, [evmAddress, signMessageAsync, setAuthenticated, onSuccess, onError]);

  const handleSignSolana = useCallback(async () => {
    if (!solanaAddress || !solanaSignMessage) return;
    setLoading(true);
    try {
      const nonce = generateNonce();
      const issuedAt = new Date().toISOString();
      const message = buildAuthMessage({ address: solanaAddress, nonce, issuedAt });
      const encoded = new TextEncoder().encode(message);
      const sig = await solanaSignMessage(encoded);
      if (sig) {
        setAuthenticated(solanaAddress, "solana");
        onSuccess?.();
      } else {
        onError?.("Sign-in failed");
      }
    } catch (e) {
      onError?.(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  }, [solanaAddress, solanaSignMessage, setAuthenticated, onSuccess, onError]);

  const isEvm = !!evmAddress;
  const isSolana = !!solanaAddress;
  const handleClick = isEvm ? handleSignEvm : isSolana ? handleSignSolana : undefined;

  if (!handleClick) return null;

  const content = (
    <>
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <ShieldCheck className="h-4 w-4" />
      )}
      {loading ? "Signing…" : "Sign in to authenticate"}
    </>
  );

  if (variant === "menuitem") {
    return (
      <button
        type="button"
        className="relative flex w-full cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50"
        onClick={handleClick}
        disabled={loading}
      >
        <span className="flex items-center gap-2">
          {content}
        </span>
      </button>
    );
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="gap-2"
      onClick={handleClick}
      disabled={loading}
    >
      {content}
    </Button>
  );
}
