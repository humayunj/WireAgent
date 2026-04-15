import { tool } from "ai";
import { z } from "zod";

export const getLiveCommentary = () =>
  tool({
    description:
      "Start live ball-by-ball commentary for a PSL cricket match. Use when the user asks for live commentary, ball-by-ball updates, or wants to follow a match live. Each ball delivery is paid via x402 micropayment.",
    inputSchema: z.object({
      matchId: z
        .string()
        .describe("The ID of the match to get live commentary for"),
    }),
    execute: async ({ matchId }) => {
      return {
        matchId,
        message:
          "Live commentary widget is ready. The user can press Go Live to start streaming ball-by-ball commentary with x402 micropayments.",
      };
    },
  });
