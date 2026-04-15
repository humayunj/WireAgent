import type { Ticket } from "../../hooks/useAgent";

interface Props {
  tickets: Ticket[];
}

export function TicketCards({ tickets }: Props) {
  return (
    <div className="mb-3 max-w-md animate-slide-up space-y-2">
      {tickets.map((t) => (
        <div
          key={t.ticketId}
          className="relative rounded-xl border border-wire-green/20 bg-wire-surface overflow-hidden"
        >
          {/* Perforated edge effect */}
          <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-wire-accent via-wire-accent-2 to-wire-accent rounded-l-xl" />

          <div className="pl-4 pr-4 py-3 ml-1">
            {/* Header: match + tier badge */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white leading-tight truncate">
                  {t.match}
                </p>
                <p className="text-[11px] text-wire-muted mt-0.5">{t.venue}</p>
              </div>
              <span
                className={`shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                  t.tier === "vip"
                    ? "text-wire-amber border-wire-amber/30 bg-wire-amber/10"
                    : "text-wire-accent-2 border-wire-accent/30 bg-wire-accent/10"
                }`}
              >
                {t.tier.toUpperCase()}
              </span>
            </div>

            {/* Details grid */}
            <div className="grid grid-cols-3 gap-x-3 gap-y-1.5 mb-2">
              <Detail label="Date" value={formatDate(t.date)} />
              <Detail label="Seat" value={t.seat} />
              <Detail
                label="Ticket ID"
                value={t.ticketId.replace("PSL-", "").slice(0, 8)}
              />
            </div>

            {/* Dashed separator */}
            <div className="border-t border-dashed border-wire-border my-2" />

            {/* Footer */}
            <div className="flex items-center gap-1.5">
              <svg
                className="w-3.5 h-3.5 text-wire-green"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              <span className="text-[10px] font-medium text-wire-green">
                Confirmed
              </span>
              <span className="ml-auto text-[10px] font-mono text-wire-muted/50">
                via x402
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] text-wire-muted">{label}</p>
      <p className="text-xs font-medium text-wire-text truncate">{value}</p>
    </div>
  );
}

function formatDate(raw: string): string {
  try {
    return new Date(raw).toLocaleDateString("en-PK", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return raw;
  }
}
