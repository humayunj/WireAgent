import { tool } from "ai";
import z from "zod";
import { PollerService } from "./scores.service";

export const getLiveCommentary = (pollerService: PollerService) =>
  tool({
    description: `Get AI-generated commentary for the CURRENT ball only. 
Returns commentary for one ball. Do NOT call this tool more than once per user request.
After calling this tool once, summarize the result and stop.`,
    inputSchema: z.object({
      match_id: z.string().describe("Match ID e.g. lq-vs-kk'"),
    }),
    execute: async ({ match_id }) => {
      console.log("match_id", match_id);
      const ball = pollerService.getLatestBall(match_id);
      console.log("ball", ball);
      return await Promise.resolve(ball);
    },
  });
