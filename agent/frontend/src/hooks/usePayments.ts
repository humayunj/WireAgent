import { fetchEventSource } from "@microsoft/fetch-event-source";
import { usePrivy } from "@privy-io/react-auth";
import { produce } from "immer";
import { useCallback, useEffect, useRef, useState } from "react";

export type PaymentStatus = "pending" | "settled" | "failed";

export interface Payment {
  id: string;
  status: PaymentStatus;
  items: { matchId: string; qty: number; tier: string }[];
  amount: string;
  payTo?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  settlement: any;
  startedAt: number;
  settledAt?: number;
}

export function usePayments() {
  const { getAccessToken, authenticated } = usePrivy();
  const [payments, setPayments] = useState<Payment[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const update = (recipe: (draft: Payment[]) => void) =>
    setPayments(produce(recipe));

  const connect = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();

    const accessToken = await getAccessToken();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    const url = `${import.meta.env.VITE_API_URL}/payments/events`;

    fetchEventSource(url, {
      signal: ctrl.signal,
      headers: { Authorization: `Bearer ${accessToken}` },
      openWhenHidden: true,
      async onopen(res) {
        if (res.ok) return;
        if (res.status === 401 || res.status === 403) {
          throw new Error("Unauthorized");
        }
      },
      onmessage({ data }) {
        if (!data) return;

        let event: {
          id: string;
          type: string;
          items: { matchId: string; qty: number; tier: string }[];
          amount: string;
          payTo?: string;
          settlement?: unknown;
          result?: unknown;
          timestamp: number;
        };
        try {
          event = JSON.parse(data);
        } catch {
          return;
        }

        switch (event.type) {
          case "payment_started": {
            update((draft) => {
              draft.unshift({
                id: event.id,
                status: "pending",
                items: event.items,
                amount: event.amount,
                payTo: event.payTo,
                startedAt: event.timestamp,
                settlement: undefined,
              });
            });
            break;
          }
          case "payment_settled": {
            update((draft) => {
              const p = draft.find((p) => p.id === event.id);
              if (p) {
                p.status = "settled";
                p.settlement = event.settlement;
                p.settledAt = event.timestamp;
              }
            });
            break;
          }
          case "payment_failed": {
            update((draft) => {
              const p = draft.find((p) => p.id === event.id);
              if (p) {
                p.status = "failed";
                p.settledAt = event.timestamp;
              }
            });
            break;
          }
        }
      },
      onerror(err) {
        console.warn("Payment SSE disconnected, retrying…", err);
        // returning (not throwing) lets fetchEventSource auto-retry
      },
    });
  }, [getAccessToken]);

  useEffect(() => {
    if (!authenticated) return;
    connect();
    return () => abortRef.current?.abort();
  }, [authenticated, connect]);

  return { payments };
}
