import {
  Controller,
  MessageEvent,
  Param,
  Query,
  Sse,
  UseGuards,
} from "@nestjs/common";
import { Observable, Subject } from "rxjs";
import { PrivyAuthGuard } from "src/guards/privy-auth.guard";
import { CommentaryService } from "./commentary.service";

@Controller("commentary")
@UseGuards(PrivyAuthGuard)
export class CommentaryController {
  constructor(private readonly commentaryService: CommentaryService) {}

  /**
   * GET /commentary/:matchId/stream?intervalMs=6000
   *
   * SSE event types pushed to the client:
   *
   *  { type: "ball",           ball, payment, score }   — raw ball data (instant)
   *  { type: "narration",      token }                  — streamed LLM token
   *  { type: "narration-done" }                         — LLM finished this ball
   *  { type: "over-summary",   over, score }            — end-of-over marker
   *  { type: "error",          message }                — something went wrong
   *  [DONE]                                             — stream closed
   */
  @Sse(":matchId/stream")
  streamCommentary(
    @Param("matchId") matchId: string,
    @Query("intervalMs") intervalMs?: string,
  ): Observable<MessageEvent> {
    const ms = Math.max(Number(intervalMs) || 6000, 4000);
    const subject = new Subject<MessageEvent>();

    const emit = (data: object | string) =>
      subject.next({
        data: typeof data === "string" ? data : JSON.stringify(data),
      } as MessageEvent);

    let stopped = false;

    const run = async () => {
      let lastBallId: string | null = null;
      let totalRuns = 0;
      let totalWickets = 0;
      const recentBalls: string[] = [];

      while (!stopped) {
        try {
          const ball = this.commentaryService.getNextBall(matchId);

          if (!ball || ball.ballId === lastBallId) {
            await sleep(1000);
            continue;
          }

          lastBallId = ball.ballId;
          totalRuns += ball.runs + (ball.extra ? 1 : 0);
          if (ball.wicket) totalWickets++;

          const score = {
            runs: totalRuns,
            wickets: totalWickets,
            overs: `${ball.over}.${ball.ball}`,
          };

          // 1 ── Simulate x402 micropayment ──────────────────────
          const payment = {
            amount: 0.001,
            currency: "USDC",
            txHash: `0x${crypto.randomUUID().replace(/-/g, "")}`,
            status: "settled",
          };

          // 2 ── Push raw ball data immediately ──────────────────
          emit({ type: "ball", ball, payment, score });

          // 3 ── Stream LLM narration token-by-token ─────────────
          await this.commentaryService.streamNarration(
            { ball, score, recentBalls: recentBalls.slice(-5) },
            (token) => emit({ type: "narration", token }),
          );
          emit({ type: "narration-done" });

          // keep recent context window for richer narration
          const desc = `${ball.over}.${ball.ball}: ${ball.batsman} ${ball.runs}run${ball.runs !== 1 ? "s" : ""}${ball.wicket ? " WICKET" : ""}${ball.extra ? ` (${ball.extra})` : ""}`;
          recentBalls.push(desc);

          // 4 ── Over boundary marker ────────────────────────────
          if (ball.ball === 6) {
            emit({ type: "over-summary", over: ball.over, score });
          }

          // 5 ── Wait before next ball ───────────────────────────
          await sleep(ms);
        } catch (err) {
          console.error("Commentary stream error:", err);
          emit({ type: "error", message: String(err) });
          await sleep(2000);
        }
      }

      emit("[DONE]");
      subject.complete();
    };

    run();

    subject.subscribe({
      complete: () => (stopped = true),
      error: () => (stopped = true),
    });

    return subject.asObservable();
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
