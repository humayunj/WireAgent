import { tool } from "ai";
import { z } from "zod";
import { httpClient, x402Fetch } from "../x402/x402.client";

export const purchaseTickets = tool({
  description: "Purchase PSL tickets via x402 payment on WireFluid",
  inputSchema: z.object({
    items: z
      .array(
        z.object({
          match_id: z.string().describe("The ID of the match"),
          qty: z.number().describe("The quantity of tickets to purchase"),
          tier: z
            .enum(["vip", "standard"])
            .describe("The tier of tickets to purchase"),
        }),
      )
      .describe("The items to purchase"),
  }),
  execute: async ({ items }) => {
    const res = await x402Fetch("", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(items),
    });

    const settlement = httpClient.getPaymentSettleResponse((name) =>
      res.headers.get(name),
    );

    const awaitedRes = (await res.json()) as Record<string, unknown>;

    return {
      ...awaitedRes,
      settlement,
    };
  },
});
