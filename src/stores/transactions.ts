import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Transaction, TransactionStatus, ChainId } from "@/types";

function generateId(): string {
  return `tx_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

interface TransactionsState {
  transactions: Transaction[];
  addTransaction: (
    tx: Omit<Transaction, "id" | "createdAt" | "status">
  ) => Transaction;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  /** Hydrate from API (server as source of truth) */
  replaceTransactions: (txs: Transaction[]) => void;
  getTransaction: (id: string) => Transaction | undefined;
  getTransactionsByAgent: (agentId: string) => Transaction[];
  getSpentTodayUsd: () => number;
  getSpentInWindowUsd: (windowMs: number) => number;
  getRecent: (limit?: number) => Transaction[];
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export const useTransactionsStore = create<TransactionsState>()(
  persist(
    (set, get) => ({
      transactions: [],

      addTransaction: (tx) => {
        const now = Date.now();
        const newTx: Transaction = {
          ...tx,
          id: generateId(),
          status: "pending",
          createdAt: now,
        };
        set((state) => ({
          transactions: [newTx, ...state.transactions],
        }));
        return newTx;
      },

      updateTransaction: (id, patch) => {
        set((state) => ({
          transactions: state.transactions.map((t) =>
            t.id === id ? { ...t, ...patch } : t
          ),
        }));
      },

      replaceTransactions: (txs) => set({ transactions: txs }),

      getTransaction: (id) => get().transactions.find((t) => t.id === id),

      getTransactionsByAgent: (agentId) =>
        get().transactions.filter((t) => t.agentId === agentId),

      getSpentTodayUsd: () => {
        const now = Date.now();
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const windowMs = now - startOfDay.getTime();
        return get().getSpentInWindowUsd(windowMs);
      },

      getSpentInWindowUsd: (windowMs) => {
        const now = Date.now();
        const cutoff = now - windowMs;
        return get()
          .transactions.filter(
            (t) =>
              (t.status === "confirmed" || t.status === "submitted") &&
              t.confirmedAt != null
                ? t.confirmedAt >= cutoff
                : t.createdAt >= cutoff
          )
          .reduce((sum, t) => sum + t.valueUsd, 0);
      },

      getRecent: (limit = 10) =>
        get().transactions.slice(0, limit),
    }),
    { name: "agenticvault-transactions" }
  )
);
