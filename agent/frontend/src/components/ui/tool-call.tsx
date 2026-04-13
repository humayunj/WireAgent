import type { MessageStatus } from "../../hooks/useAgent";

interface Props {
  toolName: string;
  status: MessageStatus;
  result?: unknown;
}

const TOOL_LABELS: Record<string, string> = {
  get_matches: "Fetching PSL matches",
  health_status: "Checking health status",
};

export function ToolCall({ toolName, status, result }: Props) {
  return (
    <div className="mb-4 max-w-[88%]">
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {/* header */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-zinc-800">
          <span
            className={`w-2 h-2 rounded-full ${
              status === "pending"
                ? "bg-amber-400 animate-pulse"
                : "bg-green-400"
            }`}
          />
          <span className="text-xs font-mono text-zinc-400">
            {TOOL_LABELS[toolName] ?? toolName}
          </span>
          <span
            className={`ml-auto text-xs font-mono px-2 py-0.5 rounded border ${
              status === "pending"
                ? "text-amber-400 border-amber-400/30 bg-amber-400/10"
                : "text-green-400 border-green-400/30 bg-green-400/10"
            }`}
          >
            {status === "pending" ? "CALLING" : "DONE"}
          </span>
        </div>

        {/* result preview */}
        {status === "done" && result && (
          <div className="px-4 py-2.5 font-mono text-xs text-zinc-500">
            {JSON.stringify(result).slice(0, 120)}…
          </div>
        )}
      </div>
    </div>
  );
}
