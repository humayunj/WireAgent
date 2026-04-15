import {
  Controller,
  MessageEvent,
  Param,
  Query,
  Sse,
  UseGuards,
} from "@nestjs/common";
import { Observable, ReplaySubject, finalize } from "rxjs";
import { PrivyAuthGuard, PrivyUserId } from "src/guards/privy-auth.guard";
import { ENV } from "src/config/ENV";
import { AgentWalletService } from "../agent/agent-wallet.service";
import { PaymentEventsService } from "../x402/payment-events.service";

const MAX_OVER = 20;

@Controller("commentary")
@UseGuards(PrivyAuthGuard)
export class CommentaryController {
  constructor(
    private readonly walletService: AgentWalletService,
    private readonly paymentEvents: PaymentEventsService,
  ) {}

  /**
   * SSE endpoint that streams live ball-by-ball commentary.
   *
   * For each ball delivery it:
   *  1. Probes the PSL backend to discover the x402 payment amount
   *  2. Emits a payment_started event (visible in the payments sidebar)
   *  3. Calls the PSL backend via x402Fetch (on-chain micropayment)
   *  4. Emits payment_settled and forwards ball + narration events
   */
  @Sse(":matchId/stream")
  streamCommentary(
    @Param("matchId") matchId: string,
    @Query("intervalMs") intervalMs?: string,
    @PrivyUserId() userId?: string,
  ): Observable<MessageEvent> {
    const ms = Math.max(Number(intervalMs) || 6000, 4000);
    const subject = new ReplaySubject<MessageEvent>();
    let stopped = false;

    const emit = (data: object | string) =>
      subject.next({
        data: typeof data === "string" ? data : JSON.stringify(data),
      } as MessageEvent);

    (async () => {
      try {
        const { x402Fetch, httpClient } =
          await this.walletService.buildX402Fetch(userId!);

        let totalRuns = 0;
        let totalWickets = 0;

        for (let over = 1; over <= MAX_OVER && !stopped; over++) {
          for (let ball = 1; ball <= 6 && !stopped; ball++) {
            const url = `${ENV.PSL_API_URL}/matches/${encodeURIComponent(matchId)}/commentary/stream?over=${over}&ball=${ball}`;

            // ── 1. Probe for x402 payment requirements ────────────
            let amount = "0";
            let payTo = "";
            try {
              const probeRes = await fetch(url);
              if (probeRes.status === 402) {
                const header = probeRes.headers.get("PAYMENT-REQUIRED");
                if (header) {
                  const reqs = JSON.parse(atob(header));
                  amount = reqs.accepts?.[0]?.amount ?? "0";
                  payTo = reqs.accepts?.[0]?.payTo ?? "";
                }
              }
              await probeRes.text().catch(() => {});
            } catch (e) {
              console.warn("Commentary probe failed:", e);
            }

            if (stopped) break;

            // ── 2. Emit payment_started ───────────────────────────
            const paymentId = crypto.randomUUID();
            this.paymentEvents.emit({
              id: paymentId,
              type: "payment_started",
              items: [{ matchId, qty: 1, tier: "commentary" }],
              amount,
              payTo,
              settlement: undefined,
              timestamp: Date.now(),
            });

            // ── 3. x402 paid call to PSL commentary endpoint ─────
            const res = await x402Fetch(url);

            // ── 4. Extract settlement from response headers ──────
            let settlement:
              | ReturnType<typeof httpClient.getPaymentSettleResponse>
              | undefined;
            try {
              settlement = httpClient.getPaymentSettleResponse((name) =>
                res.headers.get(name),
              );
            } catch {
              // settlement header may be absent
            }

            this.paymentEvents.emit({
              id: paymentId,
              type: "payment_settled",
              items: [{ matchId, qty: 1, tier: "commentary" }],
              amount,
              settlement,
              timestamp: Date.now(),
            });

            // ── 5. Parse SSE response and forward events ─────────
            const text = await res.text();

            if (!res.ok) {
              console.error(
                `[commentary] PSL returned ${res.status}:`,
                text.slice(0, 300),
              );
              emit({
                type: "error",
                message: `Commentary service error (${res.status})`,
              });
              await sleep(2000);
              continue;
            }

            this.parseAndForwardSSE(text, {
              emit,
              over,
              ball,
              amount,
              settlement,
              paymentId,
              updateScore(ballEvt: {
                runs: number;
                wicket: boolean;
                extra?: string;
              }) {
                totalRuns += ballEvt.runs + (ballEvt.extra ? 1 : 0);
                if (ballEvt.wicket) totalWickets++;
                return {
                  runs: totalRuns,
                  wickets: totalWickets,
                  overs: `${over}.${ball}`,
                };
              },
            });

            // ── 6. Over boundary marker ──────────────────────────
            if (ball === 6) {
              emit({
                type: "over-summary",
                over,
                score: {
                  runs: totalRuns,
                  wickets: totalWickets,
                  overs: `${over}.6`,
                },
              });
            }

            if (!stopped) await sleep(ms);
          }
        }
      } catch (err) {
        console.error("Commentary stream error:", err);
        emit({ type: "error", message: String(err) });
      }

      emit("[DONE]");
      subject.complete();
    })().catch((err) => {
      console.error("Commentary stream error:", err);
      emit({ type: "error", message: String(err) });
      subject.complete();
    });

    return subject.asObservable().pipe(
      finalize(() => {
        stopped = true;
      }),
    );
  }

  /**
   * Parse a full SSE text response from the PSL backend and forward
   * ball / narration events to the frontend subject.
   */
  private parseAndForwardSSE(
    rawText: string,
    ctx: {
      emit: (data: object | string) => void;
      over: number;
      ball: number;
      amount: string;
      settlement: any;
      paymentId: string;
      updateScore: (ball: {
        runs: number;
        wicket: boolean;
        extra?: string;
      }) => { runs: number; wickets: number; overs: string };
    },
  ) {
    for (const line of rawText.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const data = trimmed.slice(5).trim();
      if (!data || data === "[DONE]") continue;

      try {
        const evt = JSON.parse(data);
        switch (evt.type) {
          case "ball": {
            const score = ctx.updateScore(evt.ball);
            ctx.emit({
              type: "ball",
              ball: evt.ball,
              payment: {
                amount: Number(ctx.amount) / 1_000_000,
                currency: "PKR",
                txHash: ctx.settlement?.transaction ?? ctx.paymentId,
                status: "settled",
              },
              score,
            });
            break;
          }
          case "narration":
            ctx.emit({ type: "narration", token: evt.token });
            break;
          case "narration-done":
            ctx.emit({ type: "narration-done" });
            break;
        }
      } catch {
        // skip non-JSON lines (id:, event:, empty, etc.)
      }
    }
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
