"use client";

import { createConfig, http } from "wagmi";
import { mainnet, base, polygon } from "wagmi/chains";
import { injected, metaMask, walletConnect } from "wagmi/connectors";

const projectId =
  process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "placeholder-project-id";

export const wagmiConfig = createConfig({
  chains: [mainnet, base, polygon],
  transports: {
    [mainnet.id]: http(),
    [base.id]: http(),
    [polygon.id]: http(),
  },
  connectors: [
    metaMask(),
    injected({ target: "rabby" }),
    injected({ target: "phantom" }), // Phantom EVM
    injected(), // Ledger (extension/Ledger Live) and other injected wallets
    walletConnect({ projectId }),
  ],
});
