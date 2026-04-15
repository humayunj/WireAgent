import {
  BadRequestException,
  Controller,
  MessageEvent,
  Param,
  Query,
  Sse,
} from '@nestjs/common';
import {
  ApiHeader,
  ApiOperation,
  ApiProduces,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { defer, from, mergeMap, Observable, ReplaySubject } from 'rxjs';
import { MatchResponseDto } from './dto/match-response.dto';
import { MatchCommentaryService } from './match-commentary.service';
import { MatchesService } from './matches.service';

/** PSL T20: 20 overs per innings. */
const MAX_OVER = 20;

@ApiTags('matches')
@Controller('matches')
export class MatchCommentaryController {
  constructor(
    private readonly matchesService: MatchesService,
    private readonly matchCommentaryService: MatchCommentaryService,
  ) {}

  // SSE: one ball event (JSON), then streamed narration tokens, then narration-done, then [DONE].
  // Protected by x402 (see main.ts).

  @Sse(':matchId/commentary/stream')
  @ApiProduces('text/event-stream')
  @ApiOperation({
    summary: 'Stream data and AI commentary for a single ball (SSE)',
    description:
      'Requires `over` and `ball` (ball 1–6 within that over). Returns exactly one delivery plus narration. Requires x402 payment (402 + PAYMENT-REQUIRED when unpaid).',
  })
  @ApiQuery({
    name: 'over',
    required: true,
    description: `Over number (1–${MAX_OVER})`,
    example: 3,
  })
  @ApiQuery({
    name: 'ball',
    required: true,
    description: 'Ball within the over (1–6)',
    example: 2,
  })
  @ApiHeader({
    name: 'PAYMENT-SIGNATURE',
    required: false,
    description:
      'x402 payment proof header sent on retry after a 402 response.',
  })
  @ApiResponse({
    status: 402,
    description:
      'Returned by x402 middleware with PAYMENT-REQUIRED when payment is missing or invalid.',
  })
  streamBallCommentary(
    @Param('matchId') matchId: string,
    @Query('over') overRaw: string,
    @Query('ball') ballRaw: string,
  ): Observable<MessageEvent> {
    const over = Number(overRaw);
    const ball = Number(ballRaw);

    if (!Number.isFinite(over) || over < 1 || over > MAX_OVER) {
      throw new BadRequestException(
        `Query "over" must be an integer from 1 to ${MAX_OVER}`,
      );
    }
    if (!Number.isFinite(ball) || ball < 1 || ball > 6) {
      throw new BadRequestException(
        'Query "ball" must be an integer from 1 to 6',
      );
    }

    this.matchCommentaryService.assertOpenRouterConfigured();

    return defer(() =>
      from(this.matchesService.findOne(matchId)).pipe(
        mergeMap((match) => this.runSingleBallCommentary$(match, over, ball)),
      ),
    );
  }

  private runSingleBallCommentary$(
    match: MatchResponseDto,
    over: number,
    ball: number,
  ): Observable<MessageEvent> {
    const subject = new ReplaySubject<MessageEvent>();

    const emit = (data: object | string) =>
      subject.next({
        data: typeof data === 'string' ? data : JSON.stringify(data),
      } as MessageEvent);

    void (async () => {
      try {
        const ballEvent = this.matchCommentaryService.buildBallDelivery(
          match,
          over,
          ball,
        );

        emit({
          type: 'ball',
          over,
          ballInOver: ball,
          match: {
            id: match.id,
            team1: match.team1,
            team2: match.team2,
            venue: match.venue,
          },
          ball: ballEvent,
        });

        await this.matchCommentaryService.streamNarration(
          match,
          ballEvent,
          (token) => emit({ type: 'narration', token }),
        );
        emit({ type: 'narration-done' });

        emit('[DONE]');
        subject.complete();
      } catch (err) {
        emit({
          type: 'error',
          message: err instanceof Error ? err.message : String(err),
        });
        emit('[DONE]');
        subject.complete();
      }
    })();

    return subject.asObservable();
  }
}
