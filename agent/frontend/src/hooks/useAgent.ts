// hooks/useAgent.ts
import { useState, useCallback, useRef } from "react";
import { produce } from "immer";

// ── Types ─────────────────────────────────────────────────────────
export type MessageRole = "user" | "agent" | "tool" | "x402" | "tickets";
export type MessageStatus = "pending" | "done" | "error";

export interface Message {
  id: string;
  role: MessageRole;
  text?: string;
  streaming?: boolean;
  // tool / x402
  toolName?: string;
  status?: MessageStatus;
  result?: unknown;
  amount?: number;
  txHash?: string;
  // tickets
  tickets?: Ticket[];
}

export interface Ticket {
  ticketId: string;
  match: string;
  date: string;
  venue: string;
  tier: string;
  seat: string;
}

// ── Helpers ───────────────────────────────────────────────────────
const uuid = () => crypto.randomUUID();

function calcAmount(items: { qty: number; tier: string }[]) {
  return items.reduce(
    (sum, i) => sum + i.qty * (i.tier === "vip" ? 900 : 500),
    0,
  );
}

// ── Hook ──────────────────────────────────────────────────────────
export function useAgent() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);

  // maps toolCallId → messageId, lives outside React state
  const toolMsgMap = useRef<Record<string, string>>({});

  // immer-powered updater — mutate draft directly
  const update = (recipe: (draft: Message[]) => void) =>
    setMessages(produce(recipe));

  const sendPrompt = useCallback(
    async (prompt: string) => {
      if (busy) return;
      setBusy(true);
      toolMsgMap.current = {};

      // ── Push user bubble ─────────────────────────────────────────
      update((draft) => {
        draft.push({ id: uuid(), role: "user", text: prompt });
      });

      // ── Push empty agent reply (will fill via tokens) ────────────
      const agentMsgId = uuid();
      update((draft) => {
        draft.push({
          id: agentMsgId,
          role: "agent",
          text: "",
          streaming: true,
        });
      });

      // ── Open SSE connection ───────────────────────────────────────
      const url = `${import.meta.env.VITE_API_URL}/agent/run?prompt=${encodeURIComponent(prompt)}`;
      const evtSource = new EventSource(url);

      evtSource.onmessage = ({ data }) => {
        if (data === "[DONE]") {
          evtSource.close();
          update((draft) => {
            const msg = draft.find((m) => m.id === agentMsgId);
            if (msg) msg.streaming = false;
          });
          setBusy(false);
          return;
        }

        const step = JSON.parse(data);

        switch (step.type) {
          // ── Model decided to call a tool ──────────────────────────
          case "tool-calls": {
            step.toolCalls.forEach(
              (tc: {
                toolCallId: string;
                toolName: string;
                args: { items: { qty: number; tier: string }[] };
              }) => {
                const msgId = uuid();
                toolMsgMap.current[tc.toolCallId] = msgId;

                update((draft) => {
                  draft.push({
                    id: msgId,
                    role: tc.toolName === "purchase_tickets" ? "x402" : "tool",
                    toolName: tc.toolName,
                    status: "pending",
                    amount:
                      tc.toolName === "purchase_tickets"
                        ? calcAmount(tc.args.items ?? [])
                        : undefined,
                  });
                });
              },
            );
            break;
          }

          // ── Tool finished executing ───────────────────────────────
          case "tool-results": {
            step.toolResults.forEach(
              (tr: {
                toolCallId: string;
                result: { txHash: string; tickets: Ticket[] };
              }) => {
                const msgId = toolMsgMap.current[tr.toolCallId];
                if (!msgId) return;

                update((draft) => {
                  const msg = draft.find((m) => m.id === msgId);
                  if (!msg) return;

                  msg.status = "done";
                  msg.result = tr.result;

                  if (tr.result?.txHash) msg.txHash = tr.result.txHash;
                });

                // tickets come in as a separate block below the x402 block
                if (tr.result?.tickets) {
                  update((draft) => {
                    draft.push({
                      id: uuid(),
                      role: "tickets",
                      tickets: tr.result.tickets,
                    });
                  });
                }
              },
            );
            break;
          }

          // ── Streaming text token ──────────────────────────────────
          case "token": {
            update((draft) => {
              const msg = draft.find((m) => m.id === agentMsgId);
              if (msg) msg.text += step.token;
            });
            break;
          }
        }
      };

      evtSource.onerror = (ev) => {
        console.error("Error", ev);
        evtSource.close();
        update((draft) => {
          console.log("draft", draft);
          const msg = draft.find((m) => m.id === agentMsgId);
          if (msg) {
            msg.streaming = false;
            msg.text = "Something went wrong.";
          }
        });
        setBusy(false);
      };
    },
    [busy],
  );

  const clearMessages = useCallback(() => setMessages([]), []);

  return { messages, sendPrompt, busy, clearMessages };
}
