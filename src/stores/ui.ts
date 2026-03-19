import { create } from "zustand";
import type { Transaction } from "@/types";

interface UiState {
  /** For backward compat: open approval by id (lookup in local store) */
  approvalTxId: string | null;
  /** Preferred: open approval with full tx (from API or local) */
  approvalTx: Transaction | null;
  setApprovalTxId: (id: string | null) => void;
  setApprovalTx: (tx: Transaction | null) => void;
}

export const useUiStore = create<UiState>((set) => ({
  approvalTxId: null,
  approvalTx: null,
  setApprovalTxId: (id) => set({ approvalTxId: id, approvalTx: null }),
  setApprovalTx: (tx) => set({ approvalTx: tx ?? null, approvalTxId: tx?.id ?? null }),
}));
