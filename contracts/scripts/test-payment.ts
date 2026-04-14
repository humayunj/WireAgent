// scripts/test-payment.ts
//
// End-to-end x402 payment test on WireFluid testnet.
//
// What this does:
//   1. Agent wallet signs an EIP-3009 transferWithAuthorization (off-chain, gasless)
//   2. Builds a valid x402 v2 PaymentPayload
//   3. POSTs to facilitator /verify → checks signature, balance, time bounds
//   4. POSTs to facilitator /settle → submits transferWithAuthorization on-chain
//   5. Confirms PKR moved from agent → resource server wallet
//
// Usage:
//   npx hardhat run scripts/test-payment.ts --network wirefluid
//
// Required env vars:
//   MOCK_PKR_ADDRESS    — deployed MockPKR contract
//   AGENT_PRIVATE_KEY   — agent's wallet private key
//   PAY_TO_ADDRESS      — resource server's wallet (receives payment)
//   FACILITATOR_URL     — e.g. http://localhost:3000/facilitator

import { network } from "hardhat";
import {
  parseUnits,
  formatUnits,
  encodePacked,
  keccak256,
  encodeAbiParameters,
  parseAbiParameters,
  toHex,
  type Hex,
} from "viem";
import { privateKeyToAccount, signTypedData } from "viem/accounts";

// ── Config ──────────────────────────────────────────────────────
const PKR_ADDRESS = process.env.MOCK_PKR_ADDRESS as `0x${string}`;
const AGENT_KEY = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
const PAY_TO = process.env.PAY_TO_ADDRESS as `0x${string}`;
const FACILITATOR_URL =
  process.env.FACILITATOR_URL ?? "http://localhost:3000/facilitator";
const PAYMENT_AMOUNT = parseUnits("1", 6); // 1 PKR
const WIREFLUID_CHAIN_ID = 92533;
const WIREFLUID_NETWORK = `eip155:${WIREFLUID_CHAIN_ID}`;

async function main() {
  // ── Validate env ────────────────────────────────────────────
  if (!PKR_ADDRESS || !AGENT_KEY || !PAY_TO) {
    throw new Error(
      "Set MOCK_PKR_ADDRESS, AGENT_PRIVATE_KEY, and PAY_TO_ADDRESS in .env",
    );
  }

  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const agentAccount = privateKeyToAccount(AGENT_KEY);
  const pkr = await viem.getContractAt("MockPKR", PKR_ADDRESS);

  console.log("━".repeat(60));
  console.log("x402 Test Payment on WireFluid");
  console.log("━".repeat(60));
  console.log("Agent:        ", agentAccount.address);
  console.log("Pay to:       ", PAY_TO);
  console.log("Amount:        1 PKR");
  console.log("Facilitator:  ", FACILITATOR_URL);
  console.log("━".repeat(60));

  // ── 1. Check balances before ────────────────────────────────
  const agentBalanceBefore = await pkr.read.balanceOf([agentAccount.address]);
  const serverBalanceBefore = await pkr.read.balanceOf([PAY_TO]);

  console.log(
    "\n[Before] Agent balance: ",
    formatUnits(agentBalanceBefore, 6),
    "PKR",
  );
  console.log(
    "[Before] Server balance:",
    formatUnits(serverBalanceBefore, 6),
    "PKR",
  );

  if (agentBalanceBefore < PAYMENT_AMOUNT) {
    console.log("\n⚠ Agent has insufficient PKR. Calling faucet...");
    const faucetHash = await pkr.write.faucet({
      account: agentAccount,
    });
    await publicClient.waitForTransactionReceipt({ hash: faucetHash });
    console.log("Faucet tx:", faucetHash);
  }

  // ── 2. Build EIP-3009 authorization ─────────────────────────
  //    This is the off-chain signature the agent creates.
  //    The facilitator will submit this on-chain via
  //    MockPKR.transferWithAuthorization()

  const nonce = keccak256(
    encodePacked(
      ["address", "uint256"],
      [agentAccount.address, BigInt(Date.now())],
    ),
  ) as Hex;

  const now = Math.floor(Date.now() / 1000);
  const validAfter = BigInt(now - 60); // valid since 1 min ago
  const validBefore = BigInt(now + 3600); // expires in 1 hour

  // EIP-712 domain matching MockPKR constructor
  const domain = {
    name: "Pakistani Rupee",
    version: "1",
    chainId: BigInt(WIREFLUID_CHAIN_ID),
    verifyingContract: PKR_ADDRESS,
  } as const;

  const types = {
    TransferWithAuthorization: [
      { name: "from", type: "address" },
      { name: "to", type: "address" },
      { name: "value", type: "uint256" },
      { name: "validAfter", type: "uint256" },
      { name: "validBefore", type: "uint256" },
      { name: "nonce", type: "bytes32" },
    ],
  } as const;

  const message = {
    from: agentAccount.address,
    to: PAY_TO,
    value: PAYMENT_AMOUNT,
    validAfter,
    validBefore,
    nonce,
  } as const;

  console.log("\n[Step 1] Signing EIP-712 authorization (off-chain)...");

  const signature = await agentAccount.signTypedData({
    domain,
    types,
    primaryType: "TransferWithAuthorization",
    message,
  });

  // Split signature into v, r, s
  const r = `0x${signature.slice(2, 66)}` as Hex;
  const s = `0x${signature.slice(66, 130)}` as Hex;
  const v = parseInt(signature.slice(130, 132), 16);

  console.log("Signature: ", signature.slice(0, 20) + "...");
  console.log("Nonce:     ", nonce.slice(0, 20) + "...");

  // ── 3. Build x402 v2 PaymentPayload ─────────────────────────
  const paymentRequirements = {
    scheme: "exact",
    network: WIREFLUID_NETWORK,
    maxTimeoutSeconds: 30,
    asset: PKR_ADDRESS,
    amount: PAYMENT_AMOUNT.toString(),
    payTo: PAY_TO,
    extra: { name: "Pakistani Rupee", version: "1" },
  };

  const paymentPayload = {
    x402Version: 2,
    accepted: paymentRequirements,
    payload: {
      signature,
      authorization: {
        from: agentAccount.address,
        to: PAY_TO,
        value: PAYMENT_AMOUNT.toString(),
        validAfter: validAfter.toString(),
        validBefore: validBefore.toString(),
        nonce,
      },
    },
  };

  // ── 4. POST /verify ─────────────────────────────────────────
  console.log("\n[Step 2] Calling facilitator /verify...");

  const verifyRes = await fetch(`${FACILITATOR_URL}/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      x402Version: 2,
      paymentPayload,
      paymentRequirements,
    }),
  });

  const verifyResult = (await verifyRes.json()) as any;
  console.log("Verify response:", JSON.stringify(verifyResult, null, 2));

  if (!verifyResult.isValid) {
    console.error("\n✗ Verification failed:", verifyResult.invalidReason);
    console.error("  Check: agent has PKR balance, signature is correct,");
    console.error("  time bounds are valid, facilitator is running.");
    process.exit(1);
  }

  console.log("✓ Payment verified successfully");

  // ── 5. POST /settle ─────────────────────────────────────────
  console.log("\n[Step 3] Calling facilitator /settle...");

  const settleRes = await fetch(`${FACILITATOR_URL}/settle`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      x402Version: 2,
      paymentPayload,
      paymentRequirements,
    }),
  });

  const settleResult = (await settleRes.json()) as any;
  console.log("Settle response:", JSON.stringify(settleResult, null, 2));

  if (settleResult.error) {
    console.error("\n✗ Settlement failed:", settleResult.error);
    process.exit(1);
  }

  console.log("✓ Payment settled on-chain");
  if (settleResult.transaction) {
    console.log("  Tx hash:", settleResult.transaction);
  }

  // ── 6. Verify balances after ────────────────────────────────
  // Wait a moment for WireFluid finality (~5s CometBFT)
  console.log("\nWaiting for finality...");
  await new Promise((r) => setTimeout(r, 6000));

  const agentBalanceAfter = await pkr.read.balanceOf([agentAccount.address]);
  const serverBalanceAfter = await pkr.read.balanceOf([PAY_TO]);

  console.log(
    "\n[After] Agent balance: ",
    formatUnits(agentBalanceAfter, 6),
    "PKR",
  );
  console.log(
    "[After] Server balance:",
    formatUnits(serverBalanceAfter, 6),
    "PKR",
  );

  const agentDiff = agentBalanceBefore - agentBalanceAfter;
  const serverDiff = serverBalanceAfter - serverBalanceBefore;

  console.log("━".repeat(60));
  if (serverDiff === PAYMENT_AMOUNT) {
    console.log("✓ SUCCESS — 1 PKR transferred from agent → server");
    console.log(`  Agent paid:     ${formatUnits(agentDiff, 6)} PKR`);
    console.log(`  Server received: ${formatUnits(serverDiff, 6)} PKR`);
  } else {
    console.log("⚠ Balance mismatch — check tx on WireFluid explorer");
    console.log(`  Expected transfer: 1 PKR`);
    console.log(`  Actual server delta: ${formatUnits(serverDiff, 6)} PKR`);
  }
  console.log("━".repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
