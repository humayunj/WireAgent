import { useEffect, useState } from "react";
import type { Payment } from "../../hooks/usePayments";
import { formatUnits } from "viem";

function elapsedSecondsSince(startedAt: number) {
  return Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
}

function ElapsedTimer({ startedAt }: { startedAt: number }) {
  const [elapsed, setElapsed] = useState(() => elapsedSecondsSince(startedAt));

  useEffect(() => {
    const id = setInterval(
      () => setElapsed(elapsedSecondsSince(startedAt)),
      1000,
    );
    return () => clearInterval(id);
  }, [startedAt]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <span className="tabular-nums font-mono text-xs text-wire-amber">
      {mins > 0 && `${mins}m `}
      {secs}s
    </span>
  );
}

function formatDuration(start: number, end: number) {
  const ms = Math.max(0, end - start);
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const STATUS_CFG = {
  pending: {
    dot: "bg-wire-accent animate-pulse",
    badge: "text-wire-accent-2 border-wire-accent/30 bg-wire-accent/10",
    label: "PROCESSING",
    border: "border-wire-accent/20",
  },
  settled: {
    dot: "bg-wire-green",
    badge: "text-wire-green border-wire-green/30 bg-wire-green/10",
    label: "SETTLED",
    border: "border-wire-green/20",
  },
  failed: {
    dot: "bg-wire-red",
    badge: "text-wire-red border-wire-red/30 bg-wire-red/10",
    label: "FAILED",
    border: "border-wire-red/20",
  },
} as const;

export function PaymentCard({ payment }: { payment: Payment }) {
  const cfg = STATUS_CFG[payment.status];

  return (
    <div
      className={`rounded-xl border bg-wire-surface overflow-hidden animate-slide-up ${cfg.border}`}
    >
      {payment.status === "pending" && (
        <div className="h-0.5 bg-gradient-to-r from-transparent via-wire-accent to-transparent animate-shimmer" />
      )}

      <div className="flex items-center gap-2 px-3 py-2.5">
        <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />
        <span className="text-xs font-medium text-wire-text">
          Agent WireFluid Payment
        </span>
        <span
          className={`ml-auto text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded-full border ${cfg.badge}`}
        >
          {cfg.label}
        </span>
      </div>

      <div className="px-3 pb-3 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-wire-muted">Amount</span>
          <span className="text-sm font-semibold text-white tabular-nums">
            PKR{" "}
            {Intl.NumberFormat("en-PK").format(
              Number(formatUnits(BigInt(payment.amount), 6)),
            )}
          </span>
        </div>
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] text-wire-muted">To</span>

          <a
            className="text-xs font-mono text-white tabular-nums"
            href={`https://wirefluidscan.com/address/${payment.payTo}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {payment.payTo
              ? `${payment.payTo.slice(0, 10)}..${payment.payTo.slice(-8)}`
              : "NA"}
          </a>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-[11px] text-wire-muted">Time</span>
          {payment.status === "pending" ? (
            <ElapsedTimer startedAt={payment.startedAt} />
          ) : payment.settledAt ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-wire-green">
              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
              </svg>
              {formatDuration(payment.startedAt, payment.settledAt)}
            </span>
          ) : null}
        </div>

        {payment.items.map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-[11px] text-wire-muted"
          >
            <span className="truncate">{item.matchId}</span>
            <span className="shrink-0 ml-2 text-wire-text">
              {item.qty}x {item.tier}
            </span>
          </div>
        ))}

        {payment.settlement?.transaction && (
          <div className="pt-1.5 border-t border-wire-border">
            <a
              href={`https://wirefluidscan.com/tx/${payment.settlement.transaction}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] text-wire-accent-2/60 hover:text-wire-accent-2 break-all font-mono transition-colors"
            >
              WireFluid Tx: {payment.settlement.transaction.slice(0, 10)}...
              {payment.settlement.transaction?.slice(-8)}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
