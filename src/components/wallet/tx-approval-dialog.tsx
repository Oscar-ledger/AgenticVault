"use client";

import { useCallback, useEffect } from "react";
import { useSendTransaction, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useTransactionsStore } from "@/stores/transactions";
import { usePoliciesStore } from "@/stores/policies";
import { patchTransaction } from "@/lib/api";
import { CHAINS } from "@/lib/chains";
import { formatUsd } from "@/lib/utils";
import type { Transaction } from "@/types";
import { mainnet, base, polygon } from "wagmi/chains";
import { PublicKey, Transaction as SolanaTx } from "@solana/web3.js";

const EVM_CHAIN_ID_MAP = {
  ethereum: mainnet.id,
  base: base.id,
  polygon: polygon.id,
} as const;

type TxApprovalDialogProps = {
  tx: Transaction | null;
  onClose: () => void;
};

export function TxApprovalDialog({ tx, onClose }: TxApprovalDialogProps) {
  const updateTransaction = useTransactionsStore((s) => s.updateTransaction);
  const touchActivity = usePoliciesStore((s) => s.touchActivity);

  const { sendTransactionAsync, data: hash, isPending } = useSendTransaction();
  const { switchChainAsync } = useSwitchChain();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({ hash });

  const { connection } = useConnection();
  const solanaWallet = useWallet();

  const handleReject = useCallback(() => {
    if (tx) {
      updateTransaction(tx.id, { status: "rejected", error: "User rejected" });
      patchTransaction(tx.id, { status: "rejected", error: "User rejected" });
      onClose();
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("agenticvault:tx-updated"));
    }
  }, [tx, updateTransaction, onClose]);

  const handleApproveEvm = useCallback(async () => {
    if (!tx || tx.chainId === "solana") return;
    const chainId = EVM_CHAIN_ID_MAP[tx.chainId as keyof typeof EVM_CHAIN_ID_MAP];
    if (chainId == null) return;
    try {
      touchActivity();
      if (switchChainAsync) await switchChainAsync({ chainId });
      const result = await sendTransactionAsync({
        to: tx.to as `0x${string}`,
        value: BigInt(tx.valueWei),
        chainId,
      });
      updateTransaction(tx.id, { status: "submitted", txHash: result });
      patchTransaction(tx.id, { status: "submitted", txHash: result });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Transaction failed";
      updateTransaction(tx.id, { status: "failed", error: message });
      patchTransaction(tx.id, { status: "failed", error: message });
      onClose();
    }
  }, [tx, sendTransactionAsync, switchChainAsync, updateTransaction, touchActivity, onClose]);

  const handleApproveSolana = useCallback(async () => {
    if (!tx || tx.chainId !== "solana" || !solanaWallet.publicKey) return;
    try {
      touchActivity();
      const { SystemProgram } = await import("@solana/web3.js");
      const lamports = BigInt(tx.valueWei);
      const solanaTx = new SolanaTx().add(
        SystemProgram.transfer({
          fromPubkey: solanaWallet.publicKey,
          toPubkey: new PublicKey(tx.to),
          lamports: Number(lamports),
        })
      );
      const txHash = await solanaWallet.sendTransaction(solanaTx, connection);
      updateTransaction(tx.id, { status: "submitted", txHash });
      patchTransaction(tx.id, { status: "submitted", txHash });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Transaction failed";
      updateTransaction(tx.id, { status: "failed", error: message });
      patchTransaction(tx.id, { status: "failed", error: message });
      onClose();
    }
  }, [tx, solanaWallet, connection, updateTransaction, touchActivity, onClose]);

  useEffect(() => {
    if (hash && tx && tx.chainId !== "solana") {
      updateTransaction(tx.id, { txHash: hash });
    }
  }, [hash, tx, updateTransaction]);

  useEffect(() => {
    if (isSuccess && tx) {
      const now = Date.now();
      updateTransaction(tx.id, { status: "confirmed", confirmedAt: now });
      patchTransaction(tx.id, { status: "confirmed", confirmedAt: now });
      onClose();
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("agenticvault:tx-updated"));
    }
  }, [isSuccess, tx, updateTransaction, onClose]);

  if (!tx) return null;

  const chain = CHAINS[tx.chainId];
  const isEvm = tx.chainId !== "solana";
  const isSolana = tx.chainId === "solana";

  return (
    <Dialog open={!!tx} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="border-border bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Approve payment</DialogTitle>
          <DialogDescription>
            Review and approve this agentic payment. It will be sent from your connected wallet.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2 rounded-lg border border-border bg-muted/30 p-4 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-medium">{formatUsd(tx.valueUsd)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Chain</span>
            <span>{chain.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">To</span>
            <span className="font-mono text-xs">{tx.to.slice(0, 10)}…</span>
          </div>
          {tx.reason && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Reason</span>
              <span>{tx.reason}</span>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={handleReject} disabled={isPending || isConfirming}>
            Reject
          </Button>
          {isEvm && (
            <Button
              onClick={handleApproveEvm}
              disabled={isPending || isConfirming}
            >
              {isPending || isConfirming ? "Confirming…" : "Approve (EVM)"}
            </Button>
          )}
          {isSolana && (
            <Button
              onClick={handleApproveSolana}
              disabled={isPending || isConfirming || !solanaWallet.publicKey}
            >
              {isPending || isConfirming ? "Confirming…" : "Approve (Solana)"}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
