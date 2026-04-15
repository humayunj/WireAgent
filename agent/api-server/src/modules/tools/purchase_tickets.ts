import { tool } from "ai";
import { z } from "zod";
import { httpClient, x402Fetch } from "../x402/x402.client";
import { ENV } from "src/config/ENV";
import { PaymentEventsService } from "../x402/payment-events.service";

export const purchaseTickets = (paymentEvents: PaymentEventsService) =>
  tool({
    description: "Purchase PSL tickets via x402 payment on WireFluid",
    inputSchema: z.object({
      items: z
        .array(
          z.object({
            matchId: z.string().describe("The ID of the match"),
            qty: z.number().describe("The quantity of tickets to purchase"),
            tier: z
              .enum(["vip", "standard"])
              .describe("The tier of tickets to purchase"),
          }),
        )
        .describe("The items to purchase"),
    }),
    execute: async ({ items }) => {
      const paymentId = crypto.randomUUID();
      const amount = items.reduce(
        (sum, i) => sum + i.qty * (i.tier === "vip" ? 900 : 500),
        0,
      );

      paymentEvents.emit({
        id: paymentId,
        type: "payment_started",
        items,
        amount,
        timestamp: Date.now(),
      });

      try {
        const res = await x402Fetch(ENV.PSL_API_URL + "/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(items),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          console.error(`>>>> x402 request failed [${res.status}]`, errBody);
          paymentEvents.emit({
            id: paymentId,
            type: "payment_failed",
            items,
            amount,
            timestamp: Date.now(),
          });
          return {
            error: true,
            status: res.status,
            message:
              (errBody as Record<string, string>).message ??
              "Payment request failed",
          };
        }

        let txHash: string | undefined;
        try {
          const settlement = httpClient.getPaymentSettleResponse((name) =>
            res.headers.get(name),
          );
          txHash = settlement?.transaction;
        } catch {
          console.warn(
            ">>>> settlement header missing — payment may have succeeded without on-chain settlement",
          );
        }

        const awaitedRes = await res.json();

        paymentEvents.emit({
          id: paymentId,
          type: "payment_settled",
          items,
          amount,
          txHash,
          result: awaitedRes,
          timestamp: Date.now(),
        });

        return {
          ...awaitedRes,
          ...(txHash && { txHash }),
        };
      } catch (error) {
        paymentEvents.emit({
          id: paymentId,
          type: "payment_failed",
          items,
          amount,
          timestamp: Date.now(),
        });
        console.error(">>>> error", error);
        throw error;
      }
    },
  });
