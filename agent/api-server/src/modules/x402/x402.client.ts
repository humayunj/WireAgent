import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { wrapFetchWithPayment, x402Client, x402HTTPClient } from "@x402/fetch";
import { ENV } from "src/config/ENV";
import { privateKeyToAccount } from "viem/accounts";

const signer = privateKeyToAccount(
  ENV.AGENT_WALLET_PRIVATE_KEY as `0x${string}`,
);

const client = new x402Client();

registerExactEvmScheme(client, {
  signer,
});

export const x402Fetch = wrapFetchWithPayment(fetch, client);
export const httpClient = new x402HTTPClient(client);
