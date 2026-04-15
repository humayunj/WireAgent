import { tool } from "ai";
import { z } from "zod";
import type { x402HTTPClient } from "@x402/fetch";
import { ENV } from "src/config/ENV";
import { PaymentEventsService } from "../x402/payment-events.service";

export const purchaseTickets = (
  paymentEvents: PaymentEventsService,
  x402Fetch: typeof globalThis.fetch,
  httpClient: x402HTTPClient,
) =>
  tool({
    description:
      "Purchase PSL tickets via x402 payment on WireFluid. The amount/price in output has 6 right most digits for decimals so 1000000 means 1 PKR and 3000000000 means 3000 PKR and so on.",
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
      let amount: string = "0";
      let payTo: string = "NA";
      try {
        const probeResponse = await fetch(ENV.PSL_API_URL + "/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(items),
        });

        if (probeResponse.status === 402) {
          const paymentHeader = probeResponse.headers.get("PAYMENT-REQUIRED");
          if (paymentHeader) {
            const requirements = JSON.parse(atob(paymentHeader));
            amount = requirements.accepts?.[0]?.amount;
            payTo = requirements.accepts?.[0]?.payTo;
          }
        }

        const paymentId = crypto.randomUUID();

        paymentEvents.emit({
          id: paymentId,
          type: "payment_started",
          items,
          amount,
          payTo,
          settlement: undefined,
          timestamp: Date.now(),
        });

        const res = await x402Fetch(ENV.PSL_API_URL + "/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(items),
        });

        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          console.error(`x402 request failed [${res.status}]`, errBody);
          paymentEvents.emit({
            id: paymentId,
            type: "payment_failed",
            items,
            amount,
            settlement: undefined,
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

        let settlement:
          | ReturnType<typeof httpClient.getPaymentSettleResponse>
          | undefined;
        try {
          settlement = httpClient.getPaymentSettleResponse((name) =>
            res.headers.get(name),
          );
        } catch {
          console.warn(
            "settlement header missing — payment may have succeeded without on-chain settlement",
          );
        }

        const awaitedRes = await res.json();

        paymentEvents.emit({
          id: paymentId,
          type: "payment_settled",
          items,
          amount,
          settlement: settlement,
          result: awaitedRes,
          timestamp: Date.now(),
        });

        return {
          tickets: awaitedRes,
          ...(settlement && { settlement }),
        };
      } catch (error) {
        paymentEvents.emit({
          id: crypto.randomUUID(),
          type: "payment_failed",
          items,
          settlement: undefined,
          amount,
          timestamp: Date.now(),
        });
        console.error("error", error);
        throw error;
      }
    },
  });
