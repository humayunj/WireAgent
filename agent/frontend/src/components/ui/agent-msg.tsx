import ReactMarkdown from "react-markdown";
import { WireAgentLogo } from "./logo";

export function AgentMsg({
  text,
  streaming,
}: {
  text: string;
  streaming?: boolean;
}) {
  if (!text && !streaming) return null;

  return (
    <div className="flex flex-col gap-1.5 mb-4 animate-fade-in">
      <div className="flex items-center gap-2">
        <WireAgentLogo size={20} />
        <span className="text-[11px] font-medium text-wire-muted">
          WireAgent
        </span>
      </div>
      <div className="ml-7 max-w-[85%]">
        <div className="text-base text-wire-text leading-relaxed">
          <ReactMarkdown
            components={{
              p: ({ children }) => (
                <p className="mb-2 last:mb-0">{children}</p>
              ),
              h1: ({ children }) => (
                <h1 className="text-lg font-semibold text-white mb-2">
                  {children}
                </h1>
              ),
              h2: ({ children }) => (
                <h2 className="text-base font-semibold text-white mb-1">
                  {children}
                </h2>
              ),
              strong: ({ children }) => (
                <strong className="text-wire-accent-2 font-semibold">
                  {children}
                </strong>
              ),
              em: ({ children }) => (
                <em className="text-wire-muted italic">{children}</em>
              ),
              code: ({ children }) => (
                <code className="bg-wire-surface-2 text-wire-accent-2 font-mono text-xs px-1.5 py-0.5 rounded">
                  {children}
                </code>
              ),
              pre: ({ children }) => (
                <pre className="bg-wire-surface-2 border border-wire-border rounded-lg p-3 my-2 overflow-x-auto font-mono text-xs text-wire-text">
                  {children}
                </pre>
              ),
              ul: ({ children }) => (
                <ul className="list-disc list-inside mb-2 space-y-1 text-wire-text">
                  {children}
                </ul>
              ),
              ol: ({ children }) => (
                <ol className="list-decimal list-inside mb-2 space-y-1 text-wire-text">
                  {children}
                </ol>
              ),
              li: ({ children }) => (
                <li className="text-wire-text">{children}</li>
              ),
            }}
          >
            {text}
          </ReactMarkdown>

          {streaming && (
            <span className="inline-block w-1.5 h-4 bg-wire-accent rounded-sm ml-0.5 animate-pulse align-middle" />
          )}
        </div>
      </div>
    </div>
  );
}
