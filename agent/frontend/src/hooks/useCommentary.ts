// hooks/useCommentary.ts
import { useState, useCallback, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { fetchEventSource } from "@microsoft/fetch-event-source";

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
  const { getAccessToken } = usePrivy();
  const [entries, setEntries] = useState<CommentaryEntry[]>([]);
  const [currentScore, setCurrentScore] = useState<Score | null>(null);
  const [isLive, setIsLive] = useState(false);
  const [totalSpent, setTotalSpent] = useState(0);
  const abortRef = useRef<AbortController | null>(null);
  const currentEntryIdRef = useRef<string | null>(null);

  const startStream = useCallback(
    async (matchId: string) => {
      if (isLive) return;

      setEntries([]);
      setCurrentScore(null);
      setTotalSpent(0);
      setIsLive(true);

      const token = await getAccessToken();
      const url = `${import.meta.env.VITE_API_URL}/commentary/${encodeURIComponent(matchId)}/stream`;

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      fetchEventSource(url, {
        signal: ctrl.signal,
        headers: { Authorization: `Bearer ${token}` },
        onmessage({ data }) {
          if (!data || data === "[DONE]") {
            if (data === "[DONE]") {
              ctrl.abort();
              setIsLive(false);
            }
            return;
          }

          let evt;
          try {
            evt = JSON.parse(data);
          } catch {
            return;
          }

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
        },
        onerror(err) {
          console.error("Commentary SSE error", err);
          setIsLive(false);
          throw err;
        },
      });
    },
    [isLive, getAccessToken],
  );

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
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
