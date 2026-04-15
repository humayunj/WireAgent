import { tool } from "ai";
import { ENV } from "src/config/ENV";
import { z } from "zod";

export const getMatches = () =>
  tool({
    description: "Fetch all available PSL matches with pricing.",
    inputSchema: z.object({}),
    outputSchema: z.object({
      total: z.number().describe("The total number of matches in the database"),
      matches: z.array(z.object()),
    }),
    execute: async () => {
      try {
        console.log("Fetching matches");
        const res = await fetch(ENV.PSL_API_URL + `/matches`).then((res) =>
          res.json(),
        );
        return res;
      } catch (error) {
        console.error("Error fetching matches");
        console.log(error);
        return {
          error: true,
          message: "Error fetching matches",
        };
      }
    },
  });
