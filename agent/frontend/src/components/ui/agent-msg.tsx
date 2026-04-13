// components/blocks/AgentBubble.tsx
import ReactMarkdown from "react-markdown";

export function AgentMsg({
  text,
  streaming,
}: {
  text: string;
  streaming?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 mb-4">
      <span className="text-xs text-zinc-500 font-mono">WireAgent</span>
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[88%] text-sm text-zinc-200 leading-relaxed">
        <ReactMarkdown
          components={{
            p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
            h1: ({ children }) => (
              <h1 className="text-base font-semibold text-white mb-2">
                {children}
              </h1>
            ),
            h2: ({ children }) => (
              <h2 className="text-sm font-semibold text-white mb-1">
                {children}
              </h2>
            ),
            strong: ({ children }) => (
              <strong className="text-green-400 font-semibold">
                {children}
              </strong>
            ),
            em: ({ children }) => (
              <em className="text-zinc-400 italic">{children}</em>
            ),
            code: ({ children }) => (
              <code className="bg-zinc-800 text-green-400 font-mono text-xs px-1.5 py-0.5 rounded">
                {children}
              </code>
            ),
            pre: ({ children }) => (
              <pre className="bg-zinc-800 border border-zinc-700 rounded-lg p-3 my-2 overflow-x-auto font-mono text-xs text-zinc-300">
                {children}
              </pre>
            ),
            ul: ({ children }) => (
              <ul className="list-disc list-inside mb-2 space-y-1 text-zinc-300">
                {children}
              </ul>
            ),
            ol: ({ children }) => (
              <ol className="list-decimal list-inside mb-2 space-y-1 text-zinc-300">
                {children}
              </ol>
            ),
            li: ({ children }) => <li className="text-zinc-300">{children}</li>,
          }}
        >
          {text}
        </ReactMarkdown>

        {streaming && (
          <span className="inline-block w-1.5 h-3.5 bg-green-400 rounded-sm ml-1 animate-pulse align-middle" />
        )}
      </div>
    </div>
  );
}
