import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Policy, WhitelistEntry, ChainId } from "@/types";

const DEFAULT_POLICY: Omit<Policy, "lastActivityAt" | "updatedAt"> = {
  perTxLimitUsd: 5,
  perDayLimitUsd: 20,
  inactivityTimeoutDays: 30,
  paused: false,
};

interface PoliciesState {
  policy: Policy;
  whitelist: WhitelistEntry[];
  setPolicy: (patch: Partial<Policy>) => void;
  touchActivity: () => void;
  addWhitelistEntry: (entry: Omit<WhitelistEntry, "addedAt">) => void;
  removeWhitelistEntry: (address: string, chainId: ChainId) => void;
  getWhitelist: (chainId?: ChainId) => WhitelistEntry[];
  isWhitelisted: (address: string, chainId: ChainId) => boolean;
  /** Replace policy and whitelist (e.g. after fetching from API). */
  replaceState: (policy: Policy, whitelist: WhitelistEntry[]) => void;
}

export const usePoliciesStore = create<PoliciesState>()(
  persist(
    (set, get) => {
      const now = Date.now();
      return {
        policy: {
          ...DEFAULT_POLICY,
          lastActivityAt: now,
          updatedAt: now,
        },
        whitelist: [],

        setPolicy: (patch) => {
          const now = Date.now();
          set((state) => ({
            policy: { ...state.policy, ...patch, updatedAt: now },
          }));
        },

        touchActivity: () => {
          const now = Date.now();
          set((state) => ({
            policy: { ...state.policy, lastActivityAt: now, updatedAt: now },
          }));
        },

        addWhitelistEntry: (entry) => {
          const added: WhitelistEntry = { ...entry, addedAt: Date.now() };
          set((state) => ({
            whitelist: [...state.whitelist.filter(
              (e) => !(e.address === entry.address && e.chainId === entry.chainId)
            ), added],
          }));
        },

        removeWhitelistEntry: (address, chainId) => {
          set((state) => ({
            whitelist: state.whitelist.filter(
              (e) => !(e.address === address && e.chainId === chainId)
            ),
          }));
        },

        getWhitelist: (chainId) => {
          const list = get().whitelist;
          return chainId ? list.filter((e) => e.chainId === chainId) : list;
        },

        isWhitelisted: (address, chainId) => {
          const normalized =
            chainId === "solana" ? address : address.toLowerCase();
          return get().whitelist.some(
            (e) =>
              (chainId === "solana" ? e.address === normalized : e.address.toLowerCase() === normalized) &&
              e.chainId === chainId
          );
        },

        replaceState: (newPolicy, newWhitelist) => {
          set({ policy: { ...newPolicy }, whitelist: [...newWhitelist] });
        },
      };
    },
    { name: "agenticvault-policies" }
  )
);
