import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { useCommentary } from "../../hooks/useCommentary";
import type { CommentaryEntry } from "../../hooks/useCommentary";

interface Props {
  matchId: string;
}

export interface LiveCommentaryHandle {
  stopStream: () => void;
}

export const LiveCommentary = forwardRef<LiveCommentaryHandle, Props>(
  ({ matchId }, ref) => {
    const {
      entries,
      currentScore,
      isLive,
      totalSpent,
      startStream,
      stopStream,
    } = useCommentary();

    const feedRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({ stopStream }), [stopStream]);

    useEffect(() => {
      if (feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    }, [entries]);

    return (
      <div className="mb-3 max-w-lg animate-slide-up">
        <div className="rounded-xl border border-wire-border bg-wire-surface overflow-hidden">
          {/* ── Header: score + controls ─────────────────────────── */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-wire-border bg-wire-surface/80">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-wire-accent/15 flex items-center justify-center">
                <svg
                  className="w-4 h-4 text-wire-accent-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
                  />
                </svg>
              </div>

              {currentScore ? (
                <div className="flex items-baseline gap-2">
                  <span className="text-lg font-bold text-white tabular-nums">
                    {currentScore.runs}/{currentScore.wickets}
                  </span>
                  <span className="text-xs text-wire-muted font-mono">
                    ({currentScore.overs} ov)
                  </span>
                </div>
              ) : (
                <span className="text-xs text-wire-muted">
                  Waiting for first ball…
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              {totalSpent > 0 && (
                <span className="text-[10px] font-mono text-wire-accent-2 bg-wire-accent/10 px-2 py-0.5 rounded-full border border-wire-accent/20">
                  x402: {totalSpent.toFixed(2)} PKR
                </span>
              )}

              {isLive ? (
                <button
                  onClick={stopStream}
                  className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-wire-red/80 hover:bg-wire-red text-white text-xs font-medium transition-colors"
                >
                  <svg
                    className="w-3 h-3"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <rect x="6" y="6" width="12" height="12" rx="1" />
                  </svg>
                  Stop
                </button>
              ) : (
                <button
                  onClick={() => startStream(matchId)}
                  className="cursor-pointer flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-wire-accent/80 hover:bg-wire-accent text-white text-xs font-medium transition-colors"
                >
                  <svg
                    className="w-3 h-3"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  Go Live
                </button>
              )}
            </div>
          </div>

          {/* ── Live indicator ─────────────────────────────────────── */}
          {isLive && (
            <div className="flex items-center gap-2 px-4 py-1.5 bg-wire-red/5 border-b border-wire-red/10">
              <span className="w-2 h-2 rounded-full bg-wire-red animate-pulse" />
              <span className="text-[10px] font-mono text-wire-red tracking-wider font-semibold">
                LIVE
              </span>
              <span className="text-[10px] text-wire-muted">
                Ball-by-ball via x402 micropayments
              </span>
            </div>
          )}

          {/* ── Ball-by-ball feed ──────────────────────────────────── */}
          <div className="max-h-72 overflow-y-auto p-3 space-y-2" ref={feedRef}>
            {entries.length === 0 && !isLive && (
              <div className="flex flex-col items-center justify-center py-6 text-center">
                <div className="w-10 h-10 rounded-xl bg-wire-surface-2 border border-wire-border flex items-center justify-center mb-3">
                  <svg
                    className="w-5 h-5 text-wire-muted"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.348a1.125 1.125 0 010 1.971l-11.54 6.347a1.125 1.125 0 01-1.667-.985V5.653z"
                    />
                  </svg>
                </div>
                <p className="text-xs text-wire-muted">
                  Hit{" "}
                  <span className="text-wire-accent-2 font-semibold">
                    Go Live
                  </span>{" "}
                  to start ball-by-ball commentary.
                </p>
                <p className="text-[11px] text-wire-muted/50 mt-1">
                  Each delivery is paid via x402 on WireFluid.
                </p>
              </div>
            )}

            {entries.map((entry) => (
              <BallCard key={entry.id} entry={entry} />
            ))}
          </div>
        </div>
      </div>
    );
  },
);

// ── Individual ball card ───────────────────────────────────────────
function BallCard({ entry }: { entry: CommentaryEntry }) {
  const { ball, payment, narration, narrating } = entry;

  const isWicket = ball.wicket;
  const isSix = ball.runs >= 6;
  const isFour = ball.runs >= 4;

  const cardBorder = isWicket
    ? "border-wire-red/30"
    : isSix
      ? "border-wire-accent/30"
      : "border-wire-border";

  const runsBadge = isWicket
    ? "bg-wire-red/20 text-wire-red border-wire-red/30"
    : isSix
      ? "bg-wire-accent/20 text-wire-accent-2 border-wire-accent/30"
      : isFour
        ? "bg-wire-green/20 text-wire-green border-wire-green/30"
        : "bg-wire-surface-2 text-wire-muted border-wire-border";

  return (
    <div
      className={`rounded-lg border bg-wire-bg/50 p-3 animate-slide-up ${cardBorder}`}
    >
      {/* Top row: over.ball + runs badge + players */}
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-[10px] font-mono text-wire-muted bg-wire-surface-2 px-1.5 py-0.5 rounded">
          {ball.over}.{ball.ball}
        </span>
        <span
          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${runsBadge}`}
        >
          {isWicket ? "W" : ball.runs}
        </span>
        <span className="text-[11px] text-wire-muted truncate">
          {ball.batsman} vs {ball.bowler}
        </span>
        {ball.extra && (
          <span className="text-[9px] font-mono text-wire-amber bg-wire-amber/10 px-1 py-0.5 rounded border border-wire-amber/20">
            {ball.extra}
          </span>
        )}
      </div>

      {/* Narration */}
      <div className="text-sm text-wire-text leading-relaxed mb-1.5">
        {narration}
        {narrating && (
          <span className="inline-block w-1.5 h-4 bg-wire-accent-2 ml-0.5 animate-pulse align-text-bottom rounded-sm" />
        )}
      </div>

      {/* x402 payment pill */}
      <div className="flex items-center gap-2 text-[10px] font-mono text-wire-muted">
        <span className="text-wire-accent-2">
          −{payment.amount} {payment.currency}
        </span>
        <a
          href={`https://wirefluidscan.com/tx/${payment.txHash}`}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate max-w-[120px]"
          title={payment.txHash}
        >
          {payment.txHash.slice(0, 6)}…{payment.txHash.slice(-6)}
        </a>
      </div>
    </div>
  );
}
