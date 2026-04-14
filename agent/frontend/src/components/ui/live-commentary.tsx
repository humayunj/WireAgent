// components/LiveCommentary.tsx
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

    // auto-scroll to latest ball
    useEffect(() => {
      if (feedRef.current) {
        feedRef.current.scrollTop = feedRef.current.scrollHeight;
      }
    }, [entries]);

    return (
      <div className="live-commentary">
        {/* ── Header / Scoreboard ─────────────────────────────────── */}
        <div className="commentary-header">
          <div className="score-display">
            {currentScore ? (
              <>
                <span className="score-runs">
                  {currentScore.runs}/{currentScore.wickets}
                </span>
                <span className="score-overs">({currentScore.overs} ov)</span>
              </>
            ) : (
              <span className="score-waiting">Waiting for first ball…</span>
            )}
          </div>

          <div className="commentary-controls">
            <span className="x402-spent">
              x402: {totalSpent.toFixed(4)} USDC
            </span>

            {isLive ? (
              <button onClick={stopStream} className="btn-stop">
                ⏹ Stop
              </button>
            ) : (
              <button
                onClick={() => startStream(matchId)}
                className="btn-start"
              >
                ▶ Go Live
              </button>
            )}
          </div>
        </div>

        {/* ── Live indicator ──────────────────────────────────────── */}
        {isLive && (
          <div className="live-indicator">
            <span className="live-dot" /> LIVE — Ball-by-ball via x402
          </div>
        )}

        {/* ── Ball-by-ball feed ───────────────────────────────────── */}
        <div className="commentary-feed" ref={feedRef}>
          {entries.length === 0 && !isLive && (
            <div className="feed-empty">
              Hit <strong>Go Live</strong> to start ball-by-ball commentary.
              <br />
              Each ball costs 0.001 USDC via x402.
            </div>
          )}

          {entries.map((entry) => (
            <BallCard key={entry.id} entry={entry} />
          ))}
        </div>
      </div>
    );
  },
);

// ── Individual ball card ───────────────────────────────────────────
function BallCard({ entry }: { entry: CommentaryEntry }) {
  const { ball, payment, _score, narration, narrating } = entry;

  const runsBadgeClass = ball.wicket
    ? "runs-badge wicket"
    : ball.runs >= 6
      ? "runs-badge six"
      : ball.runs >= 4
        ? "runs-badge four"
        : "runs-badge";

  return (
    <div className={`ball-card ${ball.wicket ? "ball-card--wicket" : ""}`}>
      {/* Top row: over.ball + runs badge */}
      <div className="ball-card-header">
        <span className="ball-label">
          {ball.over}.{ball.ball}
        </span>
        <span className={runsBadgeClass}>{ball.wicket ? "W" : ball.runs}</span>
        <span className="ball-players">
          {ball.batsman} vs {ball.bowler}
        </span>
        {ball.extra && <span className="ball-extra">{ball.extra}</span>}
      </div>

      {/* LLM narration */}
      <div className="ball-narration">
        {narration}
        {narrating && <span className="narration-cursor">▌</span>}
      </div>

      {/* x402 payment pill */}
      <div className="ball-payment">
        <span className="payment-amount">
          −{payment.amount} {payment.currency}
        </span>
        <span className="payment-tx" title={payment.txHash}>
          {payment.txHash.slice(0, 10)}…
        </span>
      </div>
    </div>
  );
}
