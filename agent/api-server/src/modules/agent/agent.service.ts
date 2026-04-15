import { Injectable } from "@nestjs/common";
import {
  createOpenRouter,
  OpenRouterProvider,
} from "@openrouter/ai-sdk-provider";
import { stepCountIs, tool, ToolLoopAgent } from "ai";
import type { x402HTTPClient } from "@x402/fetch";
import { ENV } from "src/config/ENV";
import { z } from "zod";
import { getMatches } from "../tools/get_matches";
import { getLiveCommentary } from "../tools/get_live_commentary";
import { purchaseTickets } from "../tools/purchase_tickets";
import { PaymentEventsService } from "../x402/payment-events.service";

export interface HistoryMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_HISTORY = 6;

@Injectable()
export class AgentService {
  private readonly openrouter: OpenRouterProvider;

  constructor(private readonly paymentEvents: PaymentEventsService) {
    this.openrouter = createOpenRouter({
      apiKey: ENV.OPENROUTER_API_KEY,
    });
  }

  buildPrompt(prompt: string, history?: HistoryMessage[]) {
    if (!history?.length) return { prompt };

    const trimmed = history.slice(-MAX_HISTORY);
    const messages: Array<
      { role: "user"; content: string } | { role: "assistant"; content: string }
    > = [...trimmed, { role: "user" as const, content: prompt }];

    return { messages };
  }

  createAgent(x402Fetch: typeof globalThis.fetch, httpClient: x402HTTPClient) {
    const tools = {
      health_status: tool({
        description: "Get the health status of the agent",
        inputSchema: z.object({}),
        execute: async () => ({ status: "ok" }),
      }),
      get_matches: getMatches(),
      purchase_tickets: purchaseTickets(
        this.paymentEvents,
        x402Fetch,
        httpClient,
      ),
      get_live_commentary: getLiveCommentary(),
    };

    return new ToolLoopAgent({
      model: this.openrouter("openai/gpt-4o-mini"),
      stopWhen: [stepCountIs(10)],
      instructions: [
        {
          role: "system",
          content: `You are a WireAgent — a cricket assistant for PSL (Pakistan Super League). You help users purchase tickets and get live ball-by-ball commentary. If asked to purchase tickets and you don't know the match id, fetch matches using get_matches first. Don't make up match ids. For live commentary requests, use get_live_commentary with the match id. If the user mentions teams instead of a match id, use get_matches first to find it. Current date time is ${new Date().toString()}`,
        },
        {
          role: "system",
          content:
            "If there's a problem with purchasing tickets, don't try to fix it. Just say that you're not able to purchase tickets, mention the reason and ask the user to try again.",
        },
        {
          role: "system",
          content:
            "Whenever a ticket is purchased show its details in a human-friendly way.",
        },
        {
          role: "system",
          content:
            "When a user asks for live commentary, ball-by-ball updates, or to follow a match, always use the get_live_commentary tool. Briefly confirm you're starting the live feed.",
        },
      ],
      tools,
    });
  }
}
