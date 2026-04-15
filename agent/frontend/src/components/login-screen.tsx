import { useLogin, usePrivy } from "@privy-io/react-auth";
import { WireAgentLogo } from "./ui/logo";

const FEATURES = [
  {
    title: "The Problem",
    text: "Buying PSL cricket tickets means clunky booking flows, comparing prices across matches, and handling payments manually. What if an AI could do it all in one conversation?",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z"
      />
    ),
  },
  {
    title: "How It Works",
    text: 'Every user gets a dedicated AI agent with its own on-chain wallet on WireFluid. Say "Buy 2 VIP tickets for Lahore vs Karachi" and the agent fetches matches, picks the right one, and pays autonomously.',
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456z"
      />
    ),
  },
  {
    title: "Built on WireFluid",
    text: "All payments settle on the WireFluid blockchain \u2014 a fast, low-cost EVM chain for real-world payments. The agent holds PKR tokens and transacts natively on-chain. Built for the WireFluid Hackathon.",
    icon: (
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
    ),
  },
  {
    title: "Powered by x402",
    text: "The x402 protocol turns HTTP 402 into a machine-readable payment flow. The ticket server responds with payment requirements, the agent signs a transaction on WireFluid, and settles in seconds \u2014 no human approval.",
    icon: (
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
      />
    ),
  },
];

export function LoginScreen() {
  const { ready } = usePrivy();
  const { login } = useLogin();

  return (
    <div className="flex min-h-screen items-center justify-center bg-wire-bg relative overflow-hidden px-4 py-10">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-wire-accent/5 blur-[140px] pointer-events-none" />

      <div className="w-full max-w-2xl relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2.5 mb-4">
            <WireAgentLogo size={44} className="shadow-lg shadow-wire-accent/20" />
            <span className="text-2xl font-bold tracking-tight text-white">
              WireAgent
            </span>
          </div>
          <p className="text-sm text-wire-muted max-w-sm mx-auto">
            An AI agent that autonomously purchases PSL tickets using on-chain
            payments on WireFluid
          </p>
        </div>

        {/* Feature cards */}
        <div className="grid grid-cols-2 gap-3 mb-8">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-xl border border-wire-border bg-wire-surface/70 backdrop-blur-sm p-4 hover:border-wire-border-2 transition-colors"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-lg bg-wire-accent/10 flex items-center justify-center shrink-0">
                  <svg
                    className="w-4 h-4 text-wire-accent-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    {f.icon}
                  </svg>
                </div>
                <span className="text-xs font-semibold text-wire-text">
                  {f.title}
                </span>
              </div>
              <p className="text-[12px] leading-relaxed text-wire-muted">
                {f.text}
              </p>
            </div>
          ))}
        </div>

        {/* Sign in */}
        <div className="max-w-xs mx-auto">
          <button
            disabled={!ready}
            onClick={() => login({ loginMethods: ["github", "google", "email", "wallet"] })}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-wire-accent to-wire-accent-2 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-wire-accent/20 transition-all hover:shadow-wire-accent/40 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-wire-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {ready ? "Get Started" : "Loading..."}
          </button>
          <p className="mt-4 text-center text-xs text-wire-muted">
            Sign in with email or an external wallet
          </p>
        </div>
      </div>
    </div>
  );
}
