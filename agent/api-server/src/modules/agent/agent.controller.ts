import { Body, Controller, Get, Post, Res, UseGuards } from "@nestjs/common";
import type { Response } from "express";
import { PrivyAuthGuard, PrivyUserId } from "src/guards/privy-auth.guard";
import { AgentWalletService } from "./agent-wallet.service";
import { AgentService, HistoryMessage } from "./agent.service";

interface RunAgentBody {
  prompt: string;
  history?: HistoryMessage[];
}

@Controller("agent")
@UseGuards(PrivyAuthGuard)
export class AgentController {
  constructor(
    private readonly agentService: AgentService,
    private readonly walletService: AgentWalletService,
  ) {}

  @Get("wallet")
  async getWallet(@PrivyUserId() userId: string) {
    return this.walletService.getWalletInfo(userId);
  }

  @Post("faucet")
  async faucet(@PrivyUserId() userId: string) {
    return this.walletService.faucet(userId);
  }

  @Post("run")
  async runAgent(
    @Body() body: RunAgentBody,
    @PrivyUserId() userId: string,
    @Res() res: Response,
  ) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    const emit = (data: object | string) => {
      const payload = typeof data === "string" ? data : JSON.stringify(data);
      res.write(`data: ${payload}\n\n`);
    };

    const { prompt, history } = body ?? {};

    try {
      emit({ type: "start" });

      const { x402Fetch, httpClient } =
        await this.walletService.buildX402Fetch(userId);
      const agent = this.agentService.createAgent(x402Fetch, httpClient);
      const stream = await agent.stream(
        this.agentService.buildPrompt(prompt, history),
      );

      const toolNameByCallId = new Map<string, string>();

      for await (const chunk of stream.fullStream) {
        switch (chunk.type) {
          case "tool-call":
            toolNameByCallId.set(chunk.toolCallId, chunk.toolName);
            emit({
              type: "tool-calls",
              toolCalls: [
                {
                  toolCallId: chunk.toolCallId,
                  toolName: chunk.toolName,
                  args: chunk.input,
                },
              ],
            });
            break;
          case "tool-result":
            emit({
              type: "tool-results",
              toolResults: [
                {
                  toolCallId: chunk.toolCallId,
                  result: chunk.output,
                },
              ],
            });

            if (
              toolNameByCallId.get(chunk.toolCallId) === "get_live_commentary"
            ) {
              const output = chunk.output as { matchId?: string };
              if (output?.matchId) {
                emit({
                  type: "commentary-start",
                  matchId: output.matchId,
                });
              }
            }
            break;
          case "text-delta":
            emit({ type: "token", token: chunk.text });
            break;
        }
      }

      emit("[DONE]");
      res.end();
    } catch (error) {
      console.error("Error", error);
      emit({
        type: "error",
        message: error instanceof Error ? error.message : String(error),
      });
      emit("[DONE]");
      res.end();
    }
  }
}
