// hooks/useAgent.ts
import { fetchEventSource } from "@microsoft/fetch-event-source";
import { usePrivy } from "@privy-io/react-auth";
import { produce } from "immer";
import { useCallback, useRef, useState } from "react";

// ── Types ─────────────────────────────────────────────────────────
export type MessageRole =
  | "user"
  | "agent"
  | "tool"
  | "x402"
  | "tickets"
  | "commentary";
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

  // commentary
  matchId?: string;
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
  const { getAccessToken } = usePrivy();
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState(false);

  const messagesRef = useRef<Message[]>(messages);
  messagesRef.current = messages;

  // maps toolCallId → messageId, lives outside React state
  const toolMsgMap = useRef<Record<string, string>>({});

  const commentaryStopRef = useRef<(() => void) | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // immer-powered updater — mutate draft directly
  const update = (recipe: (draft: Message[]) => void) =>
    setMessages(produce(recipe));

  const sendPrompt = useCallback(
    async (prompt: string) => {
      if (busy) return;
      setBusy(true);
      toolMsgMap.current = {};

      // stop active commentary if user sends a new prompt
      if (commentaryStopRef.current) {
        commentaryStopRef.current();
        commentaryStopRef.current = null;
      }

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

      // ── Build recent history for context ────────────────────────────
      const history = messagesRef.current
        .filter(
          (m): m is Message & { text: string } =>
            (m.role === "user" || m.role === "agent") &&
            !!m.text &&
            m.text.length > 0,
        )
        .slice(-6)
        .map((m) => ({
          role: m.role === "user" ? ("user" as const) : ("assistant" as const),
          content: m.text,
        }));

      // ── Open authenticated SSE connection ─────────────────────────
      const accessToken = await getAccessToken();

      const url = `${import.meta.env.VITE_API_URL}/agent/run`;

      const ctrl = new AbortController();
      abortRef.current = ctrl;

      fetchEventSource(url, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt, history }),
        onmessage({ data }) {
          if (!data || data === "[DONE]") {
            if (data === "[DONE]") {
              ctrl.abort();
              update((draft) => {
                const msg = draft.find((m) => m.id === agentMsgId);
                if (msg) msg.streaming = false;
                for (const m of draft) {
                  if (
                    (m.role === "tool" || m.role === "x402") &&
                    m.status === "pending"
                  ) {
                    m.status = "error";
                  }
                }
              });
              setBusy(false);
            }
            return;
          }

          let step;
          try {
            step = JSON.parse(data);
          } catch (error) {
            console.error("Error parsing step", error);
            return;
          }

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
                      role:
                        tc.toolName === "purchase_tickets" ? "x402" : "tool",
                      toolName: tc.toolName,
                      status: "pending",
                      amount:
                        tc.toolName === "purchase_tickets"
                          ? calcAmount(tc.args?.items ?? [])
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
            case "commentary-start": {
              update((draft) => {
                draft.push({
                  id: uuid(),
                  role: "commentary",
                  matchId: step.matchId,
                });
                const agentMsg = draft.find((m) => m.id === agentMsgId);
                if (agentMsg) {
                  agentMsg.streaming = false;
                  agentMsg.text = "Starting live commentary…";
                }
              });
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
        },
        onerror(err) {
          console.error("SSE error", err);
          update((draft) => {
            const msg = draft.find((m) => m.id === agentMsgId);
            if (msg) {
              msg.streaming = false;
              msg.text = "Something went wrong.";
            }
            for (const m of draft) {
              if (
                (m.role === "tool" || m.role === "x402") &&
                m.status === "pending"
              ) {
                m.status = "error";
              }
            }
          });
          setBusy(false);
          throw err; // stops fetchEventSource from retrying
        },
      });
    },
    [busy, getAccessToken],
  );

  const clearMessages = useCallback(() => setMessages([]), []);

  return { messages, sendPrompt, busy, clearMessages, commentaryStopRef };
}
