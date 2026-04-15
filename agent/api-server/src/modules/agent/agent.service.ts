import { Injectable } from "@nestjs/common";
import {
  createOpenRouter,
  OpenRouterProvider,
} from "@openrouter/ai-sdk-provider";
import { hasToolCall, stepCountIs, tool, ToolLoopAgent } from "ai";
import { ENV } from "src/config/ENV";
import { z } from "zod";
import { getLiveCommentary } from "../tools/get_live_commentary.service";
import { getMatches } from "../tools/get_matches";
import { PollerService } from "../tools/scores.service";
import { purchaseTickets } from "../tools/purchase_tickets";
import { PaymentEventsService } from "../x402/payment-events.service";

@Injectable()
export class AgentService {
  protected openrouter: OpenRouterProvider;
  protected ticketAgent: ToolLoopAgent<
    never,
    ReturnType<AgentService["getTools"]>
  >;
  protected pollerService: PollerService;
  protected paymentEvents: PaymentEventsService;
  protected commentaryAgent: ToolLoopAgent<
    never,
    { get_live_commentary: ReturnType<typeof getLiveCommentary> }
  >;

  constructor(
    pollerService: PollerService,
    paymentEvents: PaymentEventsService,
  ) {
    this.pollerService = pollerService;
    this.paymentEvents = paymentEvents;
    this.openrouter = createOpenRouter({
      apiKey: ENV.OPENROUTER_API_KEY,
    });

    this.ticketAgent = new ToolLoopAgent({
      model: this.openrouter("meta-llama/llama-3.3-70b-instruct"),
      stopWhen: [stepCountIs(10)],
      instructions: `You are a WireAgent. You are responsible for purchasing tickets for a matches. If you're asked to purchase ticket and if you don't know match id fetch the matches using get_matches tool and then purchase the tickets using purchase_tickets tool. Don't make up match ids. Current date time is ${new Date().toString()}`,
      tools: this.getTools(),
    });
    this.commentaryAgent = new ToolLoopAgent({
      model: this.openrouter("meta-llama/llama-3.3-70b-instruct"),
      stopWhen: hasToolCall("get_live_commentary"),
      instructions: `You are a cricket commentator.
Call get_live_commentary once, then write one exciting sentence 
summarizing what happened. Never call the tool more than once.`,
      tools: {
        get_live_commentary: getLiveCommentary(this.pollerService),
      },
    });
  }

  public getAgent() {
    return this.ticketAgent;
  }

  generate(prompt: string) {
    const isCommentary = /commentary|ball|match|happening|live/i.test(prompt);

    return isCommentary
      ? this.commentaryAgent.generate({ prompt })
      : this.ticketAgent.generate({ prompt });
  }

  stream(prompt: string, options?: any) {
    const isCommentary = /commentary|ball|match|happening|live/i.test(prompt);

    return isCommentary
      ? this.commentaryAgent.stream({ prompt, ...options })
      : this.ticketAgent.stream({ prompt, ...options });
  }

  getTools() {
    return {
      get_live_commentary: getLiveCommentary(this.pollerService),
      health_status: tool({
        description: "Get the health status of the agent",
        inputSchema: z.object({}),
        execute: async () => {
          return await Promise.resolve({
            status: "ok",
          });
        },
      }),
      get_matches: getMatches(),
      purchase_tickets: purchaseTickets(this.paymentEvents),
    };
  }
}
