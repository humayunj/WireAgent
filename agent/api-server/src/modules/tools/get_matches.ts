import { tool } from "ai";
import { ENV } from "src/config/ENV";
import { z } from "zod";

export const getMatches = () =>
  tool({
    description: "Fetch paginated list of available PSL matches with pricing",
    inputSchema: z.object({
      offset: z.coerce
        .number()
        .optional()
        .default(0)
        .describe("The offset of the matches to fetch"),
      limit: z.coerce
        .number()
        .optional()
        .default(10)
        .describe("The limit of the matches to fetch"),
    }),
    outputSchema: z.object({
      total: z.number().describe("The total number of matches"),
      matches: z.array(z.object()),
    }),
    execute: async ({ offset, limit }) => {
      try {
        console.log("Fetching matches with offset", offset, "and limit", limit);
        const res = await fetch(
          ENV.PSL_API_URL + `/matches?offset=${offset}&limit=${limit}`,
        ).then((res) => res.json());
        return res;
      } catch (error) {
        console.error("Error fetching matches", error);
        return {
          error: true,
          message: "Error fetching matches",
        };
      }
    },
  });
