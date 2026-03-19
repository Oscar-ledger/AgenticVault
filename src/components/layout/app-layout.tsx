"use client";

import { useState } from "react";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { TxApprovalDialog } from "@/components/wallet/tx-approval-dialog";
import { ProductionWarning } from "@/components/production-warning";
import { PendingIntentNotifier } from "@/components/pending-intent-notifier";
import { useUiStore } from "@/stores/ui";
import { useTransactionsStore } from "@/stores/transactions";
import { cn } from "@/lib/utils";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const approvalTxFromStore = useUiStore((s) => s.approvalTx);
  const approvalTxId = useUiStore((s) => s.approvalTxId);
  const setApprovalTxId = useUiStore((s) => s.setApprovalTxId);
  const getTransaction = useTransactionsStore((s) => s.getTransaction);
  const approvalTxResolved =
    approvalTxFromStore ?? (approvalTxId ? getTransaction(approvalTxId) ?? null : null);
  const approvalTx = approvalTxResolved?.status === "pending" ? approvalTxResolved : null;

  return (
    <div className="min-h-screen bg-background">
      <ProductionWarning />
      <PendingIntentNotifier />
      <TxApprovalDialog
        tx={approvalTx}
        onClose={() => useUiStore.getState().setApprovalTx(null)}
      />
      {/* Desktop sidebar */}
      <div className="hidden md:block">
        <Sidebar />
      </div>
      {/* Mobile sidebar drawer */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/50 transition-opacity md:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
        onClick={() => setMobileOpen(false)}
        aria-hidden
      />
      <div
        className={cn(
          "fixed left-0 top-0 z-50 h-full w-56 transform transition-transform duration-200 ease-out md:hidden",
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <Sidebar onNavigate={() => setMobileOpen(false)} />
      </div>
      <div className="pl-0 md:pl-56">
        <Header onMenuClick={() => setMobileOpen((o) => !o)} />
        <main className="p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

