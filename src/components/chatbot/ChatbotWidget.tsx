import { useState } from "react";
import { MessageSquare, X, Send } from "lucide-react";

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! How can the AGIS team help you today?" },
  ]);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((m) => [...m, { role: "user", text: input.trim() }]);
    // Stub bot reply
    setTimeout(() => {
      setMessages((m) => [...m, { role: "bot", text: "Thanks for your message. A team member will follow up shortly." }]);
    }, 800);
    setInput("");
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gold text-gold-foreground flex items-center justify-center shadow-lg hover:bg-gold/90 transition-colors z-50"
        title="Chat with us"
      >
        <MessageSquare className="h-6 w-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-80 h-96 bg-card border border-border/50 rounded-2xl shadow-xl flex flex-col z-50 overflow-hidden">
      <div className="p-3 bg-gold/10 flex items-center justify-between border-b border-border/50">
        <span className="text-sm font-semibold text-foreground">AGIS Assistant</span>
        <button onClick={() => setOpen(false)}><X className="h-4 w-4 text-muted-foreground" /></button>
      </div>
      <div className="flex-1 p-3 overflow-y-auto space-y-2">
        {messages.map((m, i) => (
          <div key={i} className={`text-sm p-2 rounded-xl max-w-[85%] ${m.role === "user" ? "bg-gold/10 ml-auto" : "bg-muted"}`}>
            {m.text}
          </div>
        ))}
      </div>
      <div className="p-2 border-t border-border/50 flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleSend()}
          className="flex-1 px-3 py-2 bg-muted rounded-lg text-sm placeholder:text-muted-foreground focus:outline-none"
          placeholder="Type a message..."
        />
        <button onClick={handleSend} className="p-2 text-gold hover:text-gold/80">
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
