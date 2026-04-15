import { useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import "./App.css";
import { AgentMsg } from "./components/ui/agent-msg";
import { PaymentCard } from "./components/ui/payment-card";
import { ToolCall } from "./components/ui/tool-call";
import { UserMsg } from "./components/ui/user-msg";
import { useAgent } from "./hooks/useAgent";
import { usePayments } from "./hooks/usePayments";
import { LiveCommentary } from "./components/ui/live-commentary";
import { LoginScreen } from "./components/login-screen";

function App() {
  const { ready, authenticated, user, logout } = usePrivy();
  const { messages, sendPrompt, busy, commentaryStopRef } = useAgent();
  const { payments } = usePayments();
  const [input, setInput] = useState("");

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="flex flex-col h-screen">
      {/* top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-zinc-950">
        <span className="text-sm font-semibold text-white">WireAgent</span>
        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-500 truncate max-w-xs">
            {user?.email?.address ?? user?.wallet?.address ?? "Connected"}
          </span>
          <button
            onClick={logout}
            className="cursor-pointer rounded-lg bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-700 hover:text-zinc-200"
          >
            Sign out
          </button>
        </div>
      </div>

      {/* main content: chat left, payments right */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left: Chat ────────────────────────────────────── */}
        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex-1 overflow-y-auto p-4">
            {messages.map((msg) => {
              switch (msg.role) {
                case "user":
                  return <UserMsg key={msg.id} text={msg.text!} />;
                case "agent":
                  return (
                    <AgentMsg
                      key={msg.id}
                      text={msg.text!}
                      streaming={msg.streaming}
                    />
                  );
                case "tool":
                  return (
                    <ToolCall
                      key={msg.id}
                      toolName={msg.toolName!}
                      status={msg.status!}
                      result={msg.result}
                    />
                  );
                case "tickets":
                  return (
                    <ToolCall
                      key={msg.id}
                      toolName={msg.toolName!}
                      status={msg.status!}
                      result={msg.result}
                    />
                  );
                case "x402":
                  return (
                    <ToolCall
                      key={msg.id}
                      toolName={msg.toolName!}
                      status={msg.status!}
                      result={msg.result}
                    />
                  );
                case "commentary":
                  return (
                    <LiveCommentary
                      key={msg.id}
                      matchId={msg.matchId!}
                      ref={(ref) => {
                        if (ref) {
                          commentaryStopRef.current = ref.stopStream;
                        }
                      }}
                    />
                  );
              }
            })}
          </div>

          <div className="p-4 border-t border-zinc-800">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !busy) {
                  sendPrompt(input);
                  setInput("");
                }
              }}
              className="w-full p-3 rounded-xl bg-zinc-900 border border-zinc-700 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder="Buy 5 tickets for LQ vs KK on Apr 14..."
              disabled={busy}
            />
          </div>
        </div>

        {/* ── Right: x402 Payments ──────────────────────────── */}
        <div className="w-80 shrink-0 border-l border-zinc-800 bg-zinc-950 flex flex-col">
          <div className="px-4 py-3 border-b border-zinc-800">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              x402 Payments
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3">
            {payments.length === 0 ? (
              <p className="text-xs text-zinc-600 text-center mt-8">
                No payments yet. Payments will appear here when you purchase
                tickets.
              </p>
            ) : (
              payments.map((p) => <PaymentCard key={p.id} payment={p} />)
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
