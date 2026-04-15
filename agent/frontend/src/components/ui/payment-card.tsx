import { useEffect, useState } from "react";
import type { Payment } from "../../hooks/usePayments";

function ElapsedTimer({ startedAt }: { startedAt: number }) {
  const [elapsed, setElapsed] = useState(() =>
    Math.floor((Date.now() - startedAt) / 1000),
  );

  useEffect(() => {
    const id = setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt) / 1000)),
      1000,
    );
    return () => clearInterval(id);
  }, [startedAt]);

  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <span className="tabular-nums font-mono text-xs text-amber-400">
      {mins > 0 && `${mins}m `}
      {secs}s
    </span>
  );
}

function formatDuration(start: number, end: number) {
  const ms = end - start;
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const STATUS_STYLES = {
  pending: {
    dot: "bg-amber-400 animate-pulse",
    badge: "text-amber-400 border-amber-400/30 bg-amber-400/10",
    label: "PROCESSING",
  },
  settled: {
    dot: "bg-green-400",
    badge: "text-green-400 border-green-400/30 bg-green-400/10",
    label: "SETTLED",
  },
  failed: {
    dot: "bg-red-400",
    badge: "text-red-400 border-red-400/30 bg-red-400/10",
    label: "FAILED",
  },
} as const;

export function PaymentCard({ payment }: { payment: Payment }) {
  const style = STATUS_STYLES[payment.status];

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800">
        <span className={`w-2 h-2 rounded-full shrink-0 ${style.dot}`} />
        <span className="text-xs font-semibold text-zinc-300">
          Agent Payment
        </span>
        <span
          className={`ml-auto text-[10px] font-mono px-2 py-0.5 rounded border ${style.badge}`}
        >
          {style.label}
        </span>
      </div>

      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-500">Amount</span>
          <span className="text-sm font-semibold text-white">
            PKR {Intl.NumberFormat("en-PK").format(payment.amount)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-zinc-500">Duration</span>
          {payment.status === "pending" ? (
            <ElapsedTimer startedAt={payment.startedAt} />
          ) : payment.settledAt ? (
            <span className="text-xs font-mono text-green-400">
              {formatDuration(payment.startedAt, payment.settledAt)}
            </span>
          ) : null}
        </div>

        {payment.items.map((item, i) => (
          <div
            key={i}
            className="flex items-center justify-between text-xs text-zinc-400"
          >
            <span className="truncate">{item.matchId}</span>
            <span className="shrink-0 ml-2">
              {item.qty}x {item.tier}
            </span>
          </div>
        ))}

        {payment.txHash && (
          <div className="pt-1 border-t border-zinc-800">
            <span className="text-[10px] text-zinc-600 break-all font-mono">
              tx:{" "}
              <a
                href={`https://wirefluidscan.com/tx/${payment.txHash}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {payment.txHash.slice(0, 10)}...{payment.txHash.slice(-10)}
              </a>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
