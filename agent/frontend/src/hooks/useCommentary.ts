// hooks/useCommentary.ts
import { useState, useCallback, useRef } from "react";

// ── Types ──────────────────────────────────────────────────────────
export interface BallEvent {
  ballId: string;
  over: number;
  ball: number;
  batsman: string;
  bowler: string;
  runs: number;
  wicket: boolean;
  extra?: string;
  rawDesc: string;
  timestamp: number;
}

export interface Payment {
  amount: number;
  currency: string;
  txHash: string;
  status: string;
}

export interface Score {
  runs: number;
  wickets: number;
  overs: string;
}

export interface CommentaryEntry {
  id: string;
  ball: BallEvent;
  payment: Payment;
  score: Score;
  narration: string;
  narrating: boolean; // true while LLM tokens are still arriving
}

// ── Hook ───────────────────────────────────────────────────────────
export function useCommentary() {
  const [entries, setEntries] = useState<CommentaryEntry[]>([]);
  const [currentScore, setCurrentScore] = useState<Score | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [totalSpent, setTotalSpent] = useState(0);
  const eventSourceRef = useRef<EventSource | null>(null);
  const currentEntryIdRef = useRef<string | null>(null);

  const startStream = useCallback(
    (matchId: string) => {
      if (isLive) return;

      // reset
      setEntries([]);
      setCurrentScore(null);
      setTotalSpent(0);

      const url = `${import.meta.env.VITE_API_URL}/commentary/${encodeURIComponent(matchId)}/stream`;
      const es = new EventSource(url);
      eventSourceRef.current = es;
      setIsLive(true);

      es.onmessage = ({ data }) => {
        if (data === "[DONE]") {
          es.close();
          setIsLive(false);
          return;
        }

        const evt = JSON.parse(data);

        switch (evt.type) {
          // ── Raw ball data arrives instantly ─────────────────────
          case "ball": {
            const entryId = evt.ball.ballId;
            currentEntryIdRef.current = entryId;

            setEntries((prev) => [
              ...prev,
              {
                id: entryId,
                ball: evt.ball,
                payment: evt.payment,
                score: evt.score,
                narration: "",
                narrating: true,
              },
            ]);

            setCurrentScore(evt.score);
            setTotalSpent((prev) =>
              parseFloat((prev + evt.payment.amount).toFixed(4)),
            );
            break;
          }

          // ── LLM narration token streams in ─────────────────────
          case "narration": {
            const targetId = currentEntryIdRef.current;
            if (!targetId) break;

            setEntries((prev) =>
              prev.map((e) =>
                e.id === targetId
                  ? { ...e, narration: e.narration + evt.token }
                  : e,
              ),
            );
            break;
          }

          // ── LLM finished narrating this ball ───────────────────
          case "narration-done": {
            const targetId = currentEntryIdRef.current;
            if (!targetId) break;

            setEntries((prev) =>
              prev.map((e) =>
                e.id === targetId ? { ...e, narrating: false } : e,
              ),
            );
            break;
          }

          // ── End of over ────────────────────────────────────────
          case "over-summary": {
            setCurrentScore(evt.score);
            break;
          }
        }
      };

      es.onerror = () => {
        console.error("Commentary SSE error");
        es.close();
        setIsLive(false);
      };
    },
    [isLive],
  );

  const stopStream = useCallback(() => {
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
    setIsLive(false);
  }, []);

  return {
    entries,
    currentScore,
    isLive,
    totalSpent,
    startStream,
    stopStream,
  };
}
