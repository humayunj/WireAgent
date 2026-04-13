import { Injectable } from "@nestjs/common";
import {
  createOpenRouter,
  OpenRouterProvider,
} from "@openrouter/ai-sdk-provider";
import { streamText } from "ai";
import { ENV } from "src/config/ENV"; // adjust path
import { PollerService, BallEvent } from "../tools/scores.service"; // adjust path

interface NarrationContext {
  ball: BallEvent;
  score: { runs: number; wickets: number; overs: string };
  recentBalls: string[];
}

@Injectable()
export class CommentaryService {
  private openrouter: OpenRouterProvider;

  constructor(private readonly pollerService: PollerService) {
    this.openrouter = createOpenRouter({
      apiKey: ENV.OPENROUTER_API_KEY,
    });
  }

  /** Proxy to PollerService — keeps controller clean */
  getNextBall(matchId: string): BallEvent | null {
    return this.pollerService.getLatestBall(matchId);
  }

  /**
   * Stream LLM narration for a single ball.
   * Calls `onToken` for every chunk so the controller
   * can push SSE events in real time.
   */
  async streamNarration(
    ctx: NarrationContext,
    onToken: (token: string) => void,
  ): Promise<void> {
    const { ball, score, recentBalls } = ctx;

    const systemPrompt = `You are an exciting PSL cricket commentator broadcasting live on TV.
Rules:
- Write exactly ONE or TWO short punchy sentences for this ball.
- Be dramatic on wickets, sixes, and fours.
- Reference the batsman and bowler by name.
- Mention the current score naturally (${score.runs}/${score.wickets} after ${score.overs} overs).
- If recent balls show momentum (e.g. consecutive boundaries), mention the streak.
- Keep it under 40 words. No hashtags, no emojis.`;

    const userPrompt = `Ball ${ball.over}.${ball.ball}:
Batsman: ${ball.batsman}
Bowler: ${ball.bowler}
Runs: ${ball.runs}
Wicket: ${ball.wicket}
Extra: ${ball.extra ?? "none"}
Score: ${score.runs}/${score.wickets} (${score.overs} ov)
Recent: ${recentBalls.join(" | ") || "first ball"}

Narrate this ball:`;

    const result = streamText({
      model: this.openrouter("meta-llama/llama-3.3-70b-instruct"),
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: 80,
      temperature: 0.9,
    });

    for await (const chunk of result.textStream) {
      onToken(chunk);
    }
  }
}
