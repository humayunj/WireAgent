import { useEffect, useMemo, useRef, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import "./App.css";
import { AgentMsg } from "./components/ui/agent-msg";
import { PaymentCard } from "./components/ui/payment-card";
import { ToolCall } from "./components/ui/tool-call";
import { UserMsg } from "./components/ui/user-msg";
import { useAgent } from "./hooks/useAgent";
import { useAgentWallet } from "./hooks/useAgentWallet";
import { usePayments } from "./hooks/usePayments";
import { LiveCommentary } from "./components/ui/live-commentary";
import { TicketCards } from "./components/ui/ticket-card";
import { LoginScreen } from "./components/login-screen";
import { WireAgentLogo } from "./components/ui/logo";
import { OnboardingScreen } from "./components/onboarding-screen";

function App() {
  const { ready, authenticated, user, logout } = usePrivy();
  const { messages, sendPrompt, busy, commentaryStopRef } = useAgent();
  const { payments } = usePayments();
  const { wallet: agentWallet, faucet, faucetLoading } = useAgentWallet();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const orderedMessages = useMemo(() => {
    const result: typeof messages = [];
    let i = 0;
    while (i < messages.length) {
      if (messages[i].role === "user") {
        result.push(messages[i++]);
        let agentMsg: (typeof messages)[number] | null = null;
        const rest: typeof messages = [];
        while (i < messages.length && messages[i].role !== "user") {
          if (messages[i].role === "agent") agentMsg = messages[i];
          else rest.push(messages[i]);
          i++;
        }
        result.push(...rest);
        if (agentMsg) result.push(agentMsg);
      } else {
        result.push(messages[i++]);
      }
    }
    return result;
  }, [messages]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-wire-bg">
        <div className="w-8 h-8 rounded-full border-2 border-wire-accent border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen />;
  }

  if (agentWallet && Number(agentWallet.balance) === 0) {
    return (
      <OnboardingScreen
        address={agentWallet.address}
        onFaucet={faucet}
        loading={faucetLoading}
      />
    );
  }

  return (
    <div className="flex flex-col h-screen bg-wire-bg">
      {/* ── Top bar ──────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-wire-border bg-wire-surface/60 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-2.5">
          <WireAgentLogo size={28} />
          <span className="text-sm font-semibold text-white tracking-tight">
            WireAgent
          </span>
          <span className="text-[10px] font-mono text-wire-accent-2 bg-wire-accent/10 px-1.5 py-0.5 rounded-full border border-wire-accent/20">
            x402
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-wire-muted truncate max-w-[200px] font-mono">
            {user?.email?.address ??
              (user?.wallet?.address
                ? `${user.wallet.address.slice(0, 6)}...${user.wallet.address.slice(-4)}`
                : "Connected")}
          </span>
          <button
            onClick={logout}
            className="cursor-pointer rounded-lg border border-wire-border bg-wire-surface px-3 py-1.5 text-xs font-medium text-wire-muted transition-colors hover:bg-wire-surface-2 hover:text-wire-text hover:border-wire-border-2"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* ── Main content ─────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">
        {/* ── Left: Chat ───────────────────────────────────── */}
        <div className="flex flex-col flex-1 min-w-0">
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-wire-accent/20 to-wire-accent-2/20 border border-wire-accent/20 flex items-center justify-center mb-4">
                  <svg
                    className="w-7 h-7 text-wire-accent-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z"
                    />
                  </svg>
                </div>
                <p className="text-base text-wire-muted mb-1">
                  What would you like to do?
                </p>
                <p className="text-sm text-wire-muted/60 max-w-xs mb-5">
                  Ask me to buy PSL tickets, check upcoming matches, or get live
                  commentary. Payments are handled via x402 on WireFluid.
                </p>
                <div className="flex flex-wrap justify-center gap-2 max-w-sm">
                  {[
                    "Buy 2 VIP tickets for the next match",
                    "Show me upcoming matches",
                    "Get live commentary for the next match",
                    "Get 1 standard ticket for Lahore vs Karachi",
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => {
                        sendPrompt(prompt);
                      }}
                      className="cursor-pointer text-xs text-wire-muted border border-wire-border rounded-lg px-3 py-1.5 hover:bg-wire-surface-2 hover:text-wire-text hover:border-wire-border-2 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {orderedMessages.map((msg) => {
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
                case "x402":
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
                    <TicketCards
                      key={msg.id}
                      tickets={msg.tickets ?? []}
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

          {/* ── Input ────────────────────────────────────── */}
          <div className="px-5 pb-5 pt-3 border-t border-wire-border bg-wire-bg">
            <div className="relative">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !busy && input.trim()) {
                    sendPrompt(input.trim());
                    setInput("");
                  }
                }}
                className="w-full pl-4 pr-12 py-3.5 rounded-xl bg-wire-surface border border-wire-border text-base text-white placeholder-wire-muted focus:outline-none focus:border-wire-accent/50 focus:ring-1 focus:ring-wire-accent/20 transition-all"
                placeholder="Buy 2 VIP tickets for Lahore vs Karachi..."
                disabled={busy}
              />
              <button
                onClick={() => {
                  if (!busy && input.trim()) {
                    sendPrompt(input.trim());
                    setInput("");
                  }
                }}
                disabled={busy || !input.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-wire-accent/80 hover:bg-wire-accent flex items-center justify-center text-white transition-colors disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
              >
                {busy ? (
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                ) : (
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ── Right: x402 Payments ────────────────────────── */}
        <aside className="w-80 shrink-0 border-l border-wire-border bg-wire-surface/40 flex flex-col">
          <div className="px-4 py-3 border-b border-wire-border flex items-center gap-2">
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
                d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
              />
            </svg>
            <h2 className="text-xs font-semibold text-wire-text tracking-wide">
              Agentic WireFluid Payments
              <span className="text-[10px] font-mono text-wire-accent-2 bg-wire-accent/10 px-1.5 py-0.5 rounded-full">
                x402
              </span>
            </h2>
            {payments.length > 0 && (
              <span className="ml-auto text-[10px] font-mono text-wire-accent-2 bg-wire-accent/10 px-1.5 py-0.5 rounded-full">
                {payments.length}
              </span>
            )}
          </div>

          {agentWallet && (
            <div className="px-4 py-3 border-b border-wire-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-wire-muted">Agent</span>
                <a
                  href={`https://wirefluidscan.com/address/${agentWallet.address}?tab=token_transfers`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-mono text-wire-text"
                >
                  {agentWallet.address.slice(0, 6)}...
                  {agentWallet.address.slice(-4)}
                </a>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-wire-muted">Balance</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white tabular-nums">
                    PKR{" "}
                    {Intl.NumberFormat("en-PK").format(
                      Number(agentWallet.balance),
                    )}
                  </span>
                  <button
                    onClick={faucet}
                    disabled={faucetLoading}
                    className={`cursor-pointer text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                      Number(agentWallet.balance) < 5000
                        ? "border-wire-accent bg-wire-accent/20 text-wire-accent-2 shadow-[0_0_8px_#7c5cfc80] animate-pulse hover:bg-wire-accent/30"
                        : "border-wire-accent/30 bg-wire-accent/10 text-wire-accent-2 hover:bg-wire-accent/20"
                    }`}
                  >
                    {faucetLoading ? (
                      <span className="flex items-center gap-1">
                        <span className="w-2.5 h-2.5 rounded-full border border-wire-accent-2/40 border-t-wire-accent-2 animate-spin" />
                        Getting PKR...
                      </span>
                    ) : (
                      "Get More PKR"
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {payments.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4">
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
                      d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                </div>
                <p className="text-xs text-wire-muted">No payments yet</p>
                <p className="text-[11px] text-wire-muted/50 mt-1">
                  On-chain payments will appear here when ageny pays for
                  something.
                </p>
              </div>
            ) : (
              payments.map((p) => <PaymentCard key={p.id} payment={p} />)
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default App;
