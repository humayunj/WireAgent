import { WireAgentLogo } from "./ui/logo";

interface Props {
  address: string;
  onFaucet: () => void;
  loading: boolean;
}

export function OnboardingScreen({ address, onFaucet, loading }: Props) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-wire-bg relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-wire-accent/5 blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md px-6 relative z-10">
        <div className="rounded-2xl border border-wire-border bg-wire-surface/80 backdrop-blur-xl p-10 shadow-2xl">
          <div className="mb-8 text-center">
            <div className="inline-flex items-center gap-2 mb-4">
              <WireAgentLogo size={40} />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Your Agent is Ready
            </h1>
            <p className="mt-2 text-sm text-wire-muted">
              A dedicated wallet has been created for your AI agent to make
              on-chain payments via x402.
            </p>
          </div>

          <div className="rounded-xl border border-wire-border bg-wire-bg/60 p-4 mb-6">
            <span className="text-[11px] text-wire-muted block mb-1.5">
              Agent Address
            </span>
            <a
              href={`https://wirefluidscan.com/address/${address}?tab=token_transfers`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-mono text-wire-accent-2 break-all hover:underline"
            >
              {address}
            </a>
          </div>

          <p className="text-xs text-wire-muted text-center mb-5">
            Fund your agent with testnet PKR to start purchasing tickets.
          </p>

          <button
            onClick={onFaucet}
            disabled={loading}
            className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-wire-accent to-wire-accent-2 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-wire-accent/20 transition-all hover:shadow-wire-accent/40 hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-wire-accent/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                Getting PKR tokens...
              </span>
            ) : (
              "Get PKR Tokens"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
