import { defineChain } from "viem";
import { ENV } from "./ENV";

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

/**
 * PKR token config for x402 payment requirements.
 * The `asset` field in paymentRequirements should reference this.
 */
export const PKR_ASSET = {
  address: ENV.PKR_TOKEN_ADDRESS as `0x${string}`,
  decimals: 6,
  symbol: "PKR",
} as const;
