import { defineChain } from "viem";

export const wirefluidTestnet = defineChain({
  id: 92533,
  name: "WireFluid Testnet",
  nativeCurrency: {
    name: "WIRE",
    symbol: "WIRE",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://evm.wirefluid.com"],
    },
  },
  blockExplorers: {
    default: {
      name: "WireFluidScan",
      url: "https://wirefluidscan.com",
    },
  },
});

/**
 * CAIP-2 network identifier for x402 v2.
 * Format: "eip155:<chainId>"
 */
export const WIREFLUID_NETWORK = `eip155:${wirefluidTestnet.id}` as const;
