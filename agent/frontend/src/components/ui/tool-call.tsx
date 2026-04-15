import type { MessageStatus } from "../../hooks/useAgent";

interface Props {
  toolName: string;
  status: MessageStatus;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  result?: any;
}

const TOOL_META: Record<string, { label: string; icon: string }> = {
  get_matches: { label: "Fetching PSL matches", icon: "search" },
  purchase_tickets: { label: "Purchasing tickets", icon: "payment" },
  health_status: { label: "Checking health", icon: "health" },
  get_live_commentary: { label: "Starting live commentary", icon: "live" },
};

function ToolIcon({ type, spinning }: { type: string; spinning?: boolean }) {
  const cls = `w-4 h-4 ${spinning ? "animate-spin-slow" : ""}`;
  switch (type) {
    case "search":
      return (
        <svg
          className={cls}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
          />
        </svg>
      );
    case "payment":
      return (
        <svg
          className={cls}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V6m0 8v2m9-6a9 9 0 11-18 0 9 9 0 0118 0z"
          />
        </svg>
      );
    case "live":
      return (
        <svg
          className={cls}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
          />
        </svg>
      );
    default:
      return (
        <svg
          className={cls}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.573-1.066z"
          />
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      );
  }
}

const STATUS_CONFIG = {
  pending: {
    border: "border-wire-accent/40",
    glow: "animate-tool-pulse",
    dotCls: "bg-wire-accent animate-pulse",
    badgeCls: "text-wire-accent-2 border-wire-accent/30 bg-wire-accent/10",
    label: "RUNNING",
    shimmer: true,
  },
  done: {
    border: "border-wire-green/30",
    glow: "",
    dotCls: "bg-wire-green",
    badgeCls: "text-wire-green border-wire-green/30 bg-wire-green/10",
    label: "DONE",
    shimmer: false,
  },
  error: {
    border: "border-wire-red/30",
    glow: "",
    dotCls: "bg-wire-red",
    badgeCls: "text-wire-red border-wire-red/30 bg-wire-red/10",
    label: "FAILED",
    shimmer: false,
  },
} as const;

export function ToolCall({ toolName, status, result }: Props) {
  const meta = TOOL_META[toolName] ?? { label: toolName, icon: "default" };
  const cfg = STATUS_CONFIG[status];

  return (
    <div className="mb-3 max-w-md animate-slide-up">
      <div
        className={`relative rounded-xl border overflow-hidden bg-wire-surface ${cfg.border} ${cfg.glow}`}
      >
        {status === "pending" && (
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-transparent via-wire-accent to-transparent animate-shimmer" />
        )}

        <div className="flex items-center gap-3 px-4 py-3">
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              status === "pending"
                ? "bg-wire-accent/15 text-wire-accent-2"
                : status === "done"
                  ? "bg-wire-green/15 text-wire-green"
                  : "bg-wire-red/15 text-wire-red"
            }`}
          >
            <ToolIcon type={meta.icon} spinning={status === "pending"} />
          </div>

          <div className="flex-1 min-w-0">
            <span className="text-xs font-medium text-wire-text">
              {meta.label}
            </span>
          </div>

          <span
            className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full border ${cfg.badgeCls}`}
          >
            {cfg.label}
          </span>
        </div>

        {status === "done" && result && toolName !== "purchase_tickets" && (
          <div className="px-4 pb-3 pt-0">
            <div className="font-mono text-[11px] text-wire-muted leading-relaxed bg-wire-bg/50 rounded-lg px-3 py-2 overflow-hidden">
              {JSON.stringify(result).slice(0, 140)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
