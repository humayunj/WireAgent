import { useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import "./App.css";
import { AgentMsg } from "./components/ui/agent-msg";
import { ToolCall } from "./components/ui/tool-call";
import { UserMsg } from "./components/ui/user-msg";
import { useAgent } from "./hooks/useAgent";
import { LiveCommentary } from "./components/ui/live-commentary";
import { LoginScreen } from "./components/login-screen";

function App() {
  const { ready, authenticated, user, logout } = usePrivy();
  const { messages, sendPrompt, busy, commentaryStopRef } = useAgent();
  const [input, setInput] = useState("");

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
      </div>
    );
  }

  if (!authenticated) {
    return <LoginScreen />;
  }

  return (
    <div className="flex flex-col h-screen p-4">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-gray-200">
        <span className="text-sm text-gray-500 truncate max-w-xs">
          {user?.email?.address ?? user?.wallet?.address ?? "Connected"}
        </span>
        <button
          onClick={logout}
          className="cursor-pointer rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-200"
        >
          Sign out
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {messages.map((msg) => {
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
              return (
                <ToolCall
                  key={msg.id}
                  toolName={msg.toolName!}
                  status={msg.status!}
                  result={msg.result}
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

      <input
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !busy) {
            sendPrompt(input);
            setInput("");
          }
        }}
        className="mt-4 p-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
        placeholder="Buy 5 tickets for LQ vs KK on Apr 14..."
        disabled={busy}
      />
    </div>
  );
}

export default App;
