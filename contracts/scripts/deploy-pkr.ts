// scripts/deploy-pkr.ts
//
// Hardhat 3 deployment script using viem.
// Usage: npx hardhat run scripts/deploy-pkr.ts --network wirefluid
//
// Prerequisites:
//   - hardhat.config.ts has "wirefluid" network configured
//   - WIREFLUID_RPC_URL and DEPLOYER_PRIVATE_KEY in keystore or .env
//   - `npx hardhat compile` has been run

import { network } from "hardhat";
import { parseUnits, formatUnits } from "viem";

async function main() {
  // ── 1. Connect to the network ─────────────────────────────
  const { viem } = await network.connect();

  const publicClient = await viem.getPublicClient();
  const [deployer] = await viem.getWalletClients();

  console.log("━".repeat(50));
  console.log("Deploying MockPKR to WireFluid Testnet");
  console.log("━".repeat(50));
  console.log("Deployer:", deployer.account.address);

  const balance = await publicClient.getBalance({
    address: deployer.account.address,
  });
  console.log("Balance:", formatUnits(balance, 18), "WIRE");

  // ── 2. Deploy MockPKR ─────────────────────────────────────
  console.log("\nDeploying MockPKR...");

  const pkr = await viem.deployContract("MockPKR");

  console.log("MockPKR deployed to:", pkr.address);

  // ── 3. Verify deployment ──────────────────────────────────
  const name = await pkr.read.name();
  const symbol = await pkr.read.symbol();
  const decimals = (await pkr.read.decimals()) as number;
  const totalSupply = (await pkr.read.totalSupply()) as bigint;

  console.log(`\nToken: ${name} (${symbol})`);
  console.log(`Decimals: ${decimals}`);
  console.log(
    `Initial supply: ${formatUnits(totalSupply, decimals)} ${symbol}`,
  );

  // ── 4. Fund the agent wallet ──────────────────────────────
  const agentAddress = process.env.AGENT_ADDRESS as `0x${string}`;

  if (agentAddress) {
    console.log(`\nFunding agent wallet: ${agentAddress}`);

    const mintAmount = parseUnits("500000", 6); // 500,000 PKR
    const mintHash = await pkr.write.mint([agentAddress, mintAmount]);
    await publicClient.waitForTransactionReceipt({ hash: mintHash });

    const agentBalance = (await pkr.read.balanceOf([agentAddress])) as bigint;
    console.log(
      `Agent balance: ${formatUnits(agentBalance, decimals)} ${symbol}`,
    );
  } else {
    console.log("\nSkipping agent funding (AGENT_ADDRESS not set)");
    console.log("Set AGENT_ADDRESS env var to auto-fund the agent wallet");
  }

  // ── 5. Print config for .env ──────────────────────────────
  console.log("\n" + "━".repeat(50));
  console.log("Add to your .env:");
  console.log("━".repeat(50));
  console.log(`MOCK_PKR_ADDRESS=${pkr.address}`);
  console.log("━".repeat(50));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
