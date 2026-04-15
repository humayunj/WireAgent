import { Injectable } from "@nestjs/common";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import {
  wrapFetchWithPayment,
  x402Client,
  x402HTTPClient,
} from "@x402/fetch";
import {
  createPublicClient,
  createWalletClient,
  erc20Abi,
  formatUnits,
  http,
  parseAbi,
} from "viem";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
import { ENV } from "src/config/ENV";
import { wirefluidTestnet } from "src/config/chain";
import { PrismaService } from "../prisma/prisma.service";

const transport = http(ENV.WIREFLUID_RPC_URL);
const publicClient = createPublicClient({ transport });
const pkrAddress = ENV.PKR_TOKEN_ADDRESS as `0x${string}`;
const FAUCET_AMOUNT = 50_000n * 1_000_000n; // 50,000 PKR (6 decimals)

const adminAccount = privateKeyToAccount(
  ENV.ADMIN_PRIVATE_KEY as `0x${string}`,
);
const adminWallet = createWalletClient({ account: adminAccount, transport });

@Injectable()
export class AgentWalletService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreateAgent(privyUserId: string) {
    let agent = await this.prisma.agent.findUnique({
      where: { privyUserId },
    });

    if (!agent) {
      const privateKey = generatePrivateKey();
      agent = await this.prisma.agent.create({
        data: { privyUserId, privateKey },
      });
    }

    return agent;
  }

  async getAddress(privyUserId: string): Promise<string> {
    const agent = await this.getOrCreateAgent(privyUserId);
    return privateKeyToAccount(agent.privateKey as `0x${string}`).address;
  }

  async getWalletInfo(privyUserId: string) {
    const address = await this.getAddress(privyUserId);
    const balance = await publicClient.readContract({
      address: pkrAddress,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [address as `0x${string}`],
    });
    return { address, balance: formatUnits(balance, 6) };
  }

  async faucet(privyUserId: string) {
    const address = await this.getAddress(privyUserId);

    const faucetHash = await adminWallet.writeContract({
      address: pkrAddress,
      abi: parseAbi(["function faucet() external"]),
      functionName: "faucet",
      chain: wirefluidTestnet,
    });
    await publicClient.waitForTransactionReceipt({ hash: faucetHash });

    const transferHash = await adminWallet.writeContract({
      address: pkrAddress,
      abi: erc20Abi,
      functionName: "transfer",
      args: [address as `0x${string}`, FAUCET_AMOUNT],
      chain: wirefluidTestnet,
    });
    await publicClient.waitForTransactionReceipt({ hash: transferHash });

    const balance = await publicClient.readContract({
      address: pkrAddress,
      abi: erc20Abi,
      functionName: "balanceOf",
      args: [address as `0x${string}`],
    });

    return { txHash: transferHash, balance: formatUnits(balance, 6) };
  }

  async buildX402Fetch(privyUserId: string) {
    const agent = await this.getOrCreateAgent(privyUserId);
    const signer = privateKeyToAccount(agent.privateKey as `0x${string}`);
    const client = new x402Client();
    registerExactEvmScheme(client, { signer });
    return {
      x402Fetch: wrapFetchWithPayment(fetch, client),
      httpClient: new x402HTTPClient(client),
    };
  }
}
