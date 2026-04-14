// task: fund any address with testnet PKR.
//
// Usage:
//   npx hardhat faucet 0x1234... --network wirefluid_testnet
//   npx hardhat faucet 0x1234... --amount 5 --network wirefluid_testnet

import { task } from "hardhat/config";
import { ArgumentType } from "hardhat/types/arguments";
import { formatUnits, parseUnits } from "viem";

export const faucetTask = task("faucet", "Mint testnet PKR to any address")
  .addPositionalArgument({
    name: "address",
    description: "Wallet address to fund",
    type: ArgumentType.STRING,
  })
  .addOption({
    name: "amount",
    description: "Number of faucet calls (100k PKR each, max 10)",
    type: ArgumentType.INT,
    defaultValue: 1,
  })
  .setInlineAction(
    async ({ address, amount }: { address: string; amount: number }, hre) => {
      const pkrAddress = process.env.MOCK_PKR_ADDRESS as `0x${string}`;
      if (!pkrAddress) throw new Error("Set MOCK_PKR_ADDRESS in .env");

      if (amount < 1 || amount > 10) {
        throw new Error("Amount must be between 1 and 10");
      }

      const { viem } = await hre.network.connect();
      const publicClient = await viem.getPublicClient();
      const [wallet] = await viem.getWalletClients();
      const pkr = await viem.getContractAt("MockPKR", pkrAddress);

      const target = address as `0x${string}`;

      // Check balance before
      const balanceBefore = await pkr.read.balanceOf([target]);
      console.log(`\nTarget:  ${target}`);
      console.log(`Balance: ${formatUnits(balanceBefore, 6)} PKR`);

      const isSelf =
        wallet.account.address.toLowerCase() === target.toLowerCase();

      for (let i = 0; i < amount; i++) {
        console.log(`\nFaucet call ${i + 1}/${amount}...`);

        const hash = await pkr.write.faucet({ account: wallet.account });
        await publicClient.waitForTransactionReceipt({ hash });
        console.log(`  tx: ${hash}`);

        // Transfer to target if different from caller
        if (!isSelf) {
          const faucetAmount = parseUnits("100000", 6);
          const transferHash = await pkr.write.transfer(
            [target, faucetAmount],
            { account: wallet.account },
          );
          await publicClient.waitForTransactionReceipt({
            hash: transferHash,
          });
          console.log(`  transfer tx: ${transferHash}`);
        }

        // Respect 60s cooldown if multiple calls
        if (i < amount - 1) {
          console.log("  Waiting 60s for faucet cooldown...");
          await new Promise((r) => setTimeout(r, 61_000));
        }
      }

      // Check balance after
      const balanceAfter = await pkr.read.balanceOf([target]);
      const minted = balanceAfter - balanceBefore;

      console.log(`\n${"━".repeat(40)}`);
      console.log(`Funded:  ${formatUnits(minted, 6)} PKR`);
      console.log(`Balance: ${formatUnits(balanceAfter, 6)} PKR`);
      console.log(`${"━".repeat(40)}`);
    },
  )
  .build();
