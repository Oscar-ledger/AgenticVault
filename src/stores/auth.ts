import { create } from "zustand";
import { persist } from "zustand/middleware";

export type AuthWallet = {
  address: string;
  chainId: "evm" | "solana";
  signedAt: number;
};

interface AuthState {
  wallets: AuthWallet[];
  setAuthenticated: (address: string, chainId: "evm" | "solana") => void;
  removeAuth: (address: string, chainId: "evm" | "solana") => void;
  isAuthenticated: (address: string, chainId: "evm" | "solana") => boolean;
  getAuth: (address: string, chainId: "evm" | "solana") => AuthWallet | undefined;
  clearAll: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      wallets: [],

      setAuthenticated: (address, chainId) => {
        const normalized = chainId === "solana" ? address : address.toLowerCase();
        const now = Date.now();
        set((state) => ({
          wallets: [
            ...state.wallets.filter(
              (w) => !(w.address === normalized && w.chainId === chainId)
            ),
            { address: normalized, chainId, signedAt: now },
          ],
        }));
      },

      removeAuth: (address, chainId) => {
        const normalized = chainId === "solana" ? address : address.toLowerCase();
        set((state) => ({
          wallets: state.wallets.filter(
            (w) => !(w.address === normalized && w.chainId === chainId)
          ),
        }));
      },

      isAuthenticated: (address, chainId) => {
        const normalized = chainId === "solana" ? address : address.toLowerCase();
        return get().wallets.some(
          (w) => w.address === normalized && w.chainId === chainId
        );
      },

      getAuth: (address, chainId) => {
        const normalized = chainId === "solana" ? address : address.toLowerCase();
        return get().wallets.find(
          (w) => w.address === normalized && w.chainId === chainId
        );
      },

      clearAll: () => set({ wallets: [] }),
    }),
    { name: "agenticvault-auth" }
  )
);
