import type { ChainInfo, ChainId } from "@/types";

export const CHAINS: Record<ChainId, ChainInfo> = {
  ethereum: {
    id: "ethereum",
    name: "Ethereum",
    slug: "eth",
    nativeSymbol: "ETH",
    explorerTxUrl: "https://etherscan.io/tx/",
    explorerAddressUrl: "https://etherscan.io/address/",
  },
  base: {
    id: "base",
    name: "Base",
    slug: "base",
    nativeSymbol: "ETH",
    explorerTxUrl: "https://basescan.org/tx/",
    explorerAddressUrl: "https://basescan.org/address/",
  },
  polygon: {
    id: "polygon",
    name: "Polygon",
    slug: "polygon",
    nativeSymbol: "MATIC",
    explorerTxUrl: "https://polygonscan.com/tx/",
    explorerAddressUrl: "https://polygonscan.com/address/",
  },
  solana: {
    id: "solana",
    name: "Solana",
    slug: "solana",
    nativeSymbol: "SOL",
    explorerTxUrl: "https://explorer.solana.com/tx/",
    explorerAddressUrl: "https://explorer.solana.com/address/",
  },
};

export const EVM_CHAIN_IDS: ChainId[] = ["ethereum", "base", "polygon"];
export const SOLANA_CHAIN_ID: ChainId = "solana";

export function getChain(id: ChainId): ChainInfo {
  return CHAINS[id];
}

export function isEvmChain(id: ChainId): boolean {
  return EVM_CHAIN_IDS.includes(id);
}
