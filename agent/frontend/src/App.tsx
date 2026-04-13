import { useState } from "react";
import "./App.css";
import { AgentMsg } from "./components/ui/agent-msg";
import { ToolCall } from "./components/ui/tool-call";
import { UserMsg } from "./components/ui/user-msg";
import { useAgent } from "./hooks/useAgent";

function App() {
  const { messages, sendPrompt, busy } = useAgent();
  const [input, setInput] = useState("");

  return (
    <div className="flex flex-col h-screen p-4">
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
            // case "x402":
            //   return (
            //     <X402Block
            //       key={msg.id}
            //       status={msg.status!}
            //       amount={msg.amount}
            //       txHash={msg.txHash}
            //     />
            //   );
            // case "tickets":
            //   return <TicketsBlock key={msg.id} tickets={msg.tickets!} />;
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
