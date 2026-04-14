// facilitator/facilitator.controller.ts
import { Controller, Get, Post, Body, HttpCode, Logger } from "@nestjs/common";
import { FacilitatorService } from "./facilitator.service";
import { PaymentPayload, PaymentRequirements } from "@x402/core/types";

/**
 * x402 v2 Facilitator API — standard endpoints.
 *
 * GET  /facilitator/supported  payment kinds this facilitator handles
 * POST /facilitator/verify      cryptographic verification (no on-chain tx)
 * POST /facilitator/settle      submit transferWithAuthorization on-chain
 *
 * These match the x402 facilitator spec so any x402 client/server SDK
 * (HTTPFacilitatorClient, @x402/express middleware, etc.) can point here.
 */
@Controller("facilitator")
export class FacilitatorController {
  private readonly logger = new Logger(FacilitatorController.name);

  constructor(private readonly facilitatorService: FacilitatorService) {}

  @Get("supported")
  getSupported() {
    return this.facilitatorService.getSupported();
  }

  @Post("verify")
  @HttpCode(200)
  async verify(
    @Body()
    body: {
      x402Version: number;
      paymentPayload: unknown;
      paymentRequirements: unknown;
    },
  ) {
    try {
      const result = await this.facilitatorService.verify(
        body.paymentPayload as PaymentPayload,
        body.paymentRequirements as PaymentRequirements,
      );
      return result;
    } catch (err) {
      this.logger.error("Verify failed", err);
      return {
        isValid: false,
        invalidReason: String(err),
      };
    }
  }

  @Post("settle")
  @HttpCode(200)
  async settle(
    @Body()
    body: {
      x402Version: number;
      paymentPayload: unknown;
      paymentRequirements: unknown;
    },
  ) {
    try {
      const result = await this.facilitatorService.settle(
        body.paymentPayload as PaymentPayload,
        body.paymentRequirements as PaymentRequirements,
      );
      return result;
    } catch (err) {
      this.logger.error("Settle failed", err);
      return {
        success: false,
        error: String(err),
      };
    }
  }
}
