import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createOpenRouter, OpenRouterProvider } from '@openrouter/ai-sdk-provider';
import { streamText } from 'ai';
import { MatchResponseDto } from './dto/match-response.dto';
import { BallDeliveryEvent, ScoresService } from './scores.service';

@Injectable()
export class MatchCommentaryService {
  private readonly openrouter: OpenRouterProvider;
  private readonly modelId: string;

  constructor(
    private readonly config: ConfigService,
    private readonly scoresService: ScoresService,
  ) {
    const apiKey = this.config.get<string>('OPENROUTER_API_KEY');
    this.openrouter = createOpenRouter({
      apiKey: apiKey ?? '',
    });
    this.modelId =
      this.config.get<string>('OPENROUTER_MODEL') ?? 'openai/gpt-4o-mini';
  }

  assertOpenRouterConfigured(): void {
    const key = this.config.get<string>('OPENROUTER_API_KEY');
    if (!key?.trim()) {
      throw new ServiceUnavailableException(
        'Commentary is unavailable: OPENROUTER_API_KEY is not set.',
      );
    }
  }

  buildBallDelivery(
    match: MatchResponseDto,
    over: number,
    ball: number,
  ): BallDeliveryEvent {
    return this.scoresService.buildBallDelivery(match.id, over, ball);
  }

  async streamNarration(
    match: MatchResponseDto,
    ball: BallDeliveryEvent,
    onToken: (token: string) => void,
  ): Promise<void> {
    this.assertOpenRouterConfigured();

    const systemPrompt = `You are an exciting PSL cricket commentator broadcasting live on TV.
Rules:
- Write exactly ONE or TWO short punchy sentences for this ball only.
- Be dramatic on wickets, sixes, and fours.
- Reference the batsman and bowler by name.
- Mention the teams (${match.team1} vs ${match.team2}) or the venue when it fits naturally.
- Refer to the delivery as over ${ball.over}.${ball.ball}.
- Describe what happened on this ball (runs, wicket, extras) — do not invent a full team scorecard.
- Keep it under 40 words. No hashtags, no emojis.`;

    const userPrompt = `Match: ${match.team1} vs ${match.team2}${match.venue ? ` at ${match.venue}` : ''}.
Over ${ball.over}.${ball.ball}:
Batsman: ${ball.batsman}
Bowler: ${ball.bowler}
Runs: ${ball.runs}
Wicket: ${ball.wicket}
Extra: ${ball.extra ?? 'none'}

Narrate this ball:`;

    const result = streamText({
      model: this.openrouter(this.modelId),
      system: systemPrompt,
      prompt: userPrompt,
      maxOutputTokens: 120,
      temperature: 0.88,
    });

    for await (const chunk of result.textStream) {
      onToken(chunk);
    }
  }
}
