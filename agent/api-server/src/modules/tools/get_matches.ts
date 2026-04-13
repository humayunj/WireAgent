import { tool } from "ai";
import { z } from "zod";

export const getMatches = () =>
  tool({
    description: "Fetch all available PSL matches with pricing",
    inputSchema: z.object({}),
    execute: async () => {
      return await Promise.resolve({
        // TODO: Implement the logic to fetch the matches
        matches: [
          {
            id: "lq-vs-kk",
            date: "2026-04-14",
            venue: "Lahore",
            team1: "Lahore",
            team2: "Karachi",
            price: 100,
          },
        ],
      });
    },
  });
