import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import { x402Facilitator } from "@x402/core/facilitator";
import { toFacilitatorEvmSigner } from "@x402/evm";
import { registerExactEvmScheme } from "@x402/evm/exact/facilitator";
import { createWalletClient, http, publicActions } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { WIREFLUID_NETWORK, wirefluidTestnet } from "../../config/chain";
import { ENV } from "../../config/ENV";
import type { PaymentPayload, PaymentRequirements } from "@x402/core/types";

@Injectable()
export class FacilitatorService implements OnModuleInit {
  private readonly logger = new Logger(FacilitatorService.name);
  private facilitator: InstanceType<typeof x402Facilitator>;

  onModuleInit() {
    const account = privateKeyToAccount(
      ENV.FACILITATOR_PRIVATE_KEY as `0x${string}`,
    );

    const viemClient = createWalletClient({
      account,
      chain: wirefluidTestnet,
      transport: http(),
    }).extend(publicActions);

    // from official repo example: https://github.com/x402/x402/blob/main/packages/evm/exact/example/facilitator.ts
    const evmSigner = toFacilitatorEvmSigner({
      getCode: (args: { address: `0x${string}` }) => viemClient.getCode(args),
      address: account.address,
      readContract: (args: {
        address: `0x${string}`;
        abi: readonly unknown[];
        functionName: string;
        args?: readonly unknown[];
      }) =>
        viemClient.readContract({
          ...args,
          args: args.args || [],
        }),
      verifyTypedData: (args: {
        address: `0x${string}`;
        domain: Record<string, unknown>;
        types: Record<string, unknown>;
        primaryType: string;
        message: Record<string, unknown>;
        signature: `0x${string}`;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      }) => viemClient.verifyTypedData(args as any),
      writeContract: (args: {
        address: `0x${string}`;
        abi: readonly unknown[];
        functionName: string;
        args: readonly unknown[];
      }) =>
        viemClient.writeContract({
          ...args,
          args: args.args || [],
        }),
      sendTransaction: (args: { to: `0x${string}`; data: `0x${string}` }) =>
        viemClient.sendTransaction(args),
      waitForTransactionReceipt: (args: { hash: `0x${string}` }) =>
        viemClient.waitForTransactionReceipt(args),
    });

    this.facilitator = new x402Facilitator();

    registerExactEvmScheme(this.facilitator, {
      signer: evmSigner,
      networks: WIREFLUID_NETWORK,
    });

    this.facilitator
      .onBeforeVerify(async (ctx) => {
        this.logger.debug(
          `Verify request from ${(ctx.paymentPayload?.payload?.authorization as unknown as Record<string, string>)?.from}`,
        );
      })
      .onAfterSettle(async (ctx) => {
        this.logger.log(`Settled tx: ${ctx.result.transaction}`);
      })
      .onSettleFailure(async (ctx) => {
        this.logger.error(`Settlement failed: ${ctx.error}`);
      });

    this.logger.log(`x402 v2 facilitator ready for ${WIREFLUID_NETWORK}`);
  }

  /**
   * Returns the payment kinds this facilitator supports.
   */
  getSupported() {
    return {
      kinds: [
        {
          x402Version: 2,
          scheme: "exact",
          network: WIREFLUID_NETWORK,
        },
      ],
      extensions: [],
      signers: {},
    };
  }

  /**
   * Verify a payment payload without submitting on-chain.
   * Checks: signature, balance, amount, recipient, time bounds.
   */
  async verify(
    paymentPayload: PaymentPayload,
    paymentRequirements: PaymentRequirements,
  ) {
    console.log(">>>> verify", paymentPayload, paymentRequirements);
    return this.facilitator.verify(paymentPayload, paymentRequirements);
  }

  /**
   * Settle a payment by submitting transferWithAuthorization on-chain.
   * Returns the transaction hash on success.
   */
  async settle(
    paymentPayload: PaymentPayload,
    paymentRequirements: PaymentRequirements,
  ) {
    console.log(">>>> settle", paymentPayload, paymentRequirements);
    return this.facilitator.settle(paymentPayload, paymentRequirements);
  }
}
