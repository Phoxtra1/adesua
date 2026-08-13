import { useState, useEffect, useRef } from "react";
import { Sparkles, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const canned = [
  "I've broken this down into simpler concepts. Try to focus on the core objectives first.",
  "Let's review this step-by-step. Let me know if you need a practice question.",
  "That's correct! Applying these skills to a practical scenario is the best way to master them.",
  "I suggest exploring related careers or academic programs that leverage this knowledge."
];

export function DipaChat() {
  const [messages, setMessages] = useState<{ me: boolean; text: string }[]>([
    {
      me: false,
      text: "Hi! I am Dipa, your personalized Adesua assistant. How can I help you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  const send = () => {
    if (!input.trim()) return;
    const text = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { me: true, text }]);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { me: false, text: canned[prev.length % canned.length] },
      ]);
    }, 600);
  };

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  return (
    <div className="flex flex-col h-[400px] border rounded-2xl bg-card overflow-hidden shadow-sm">
      <div className="flex items-center gap-2 px-4 py-3 bg-[#5B3E96] text-white">
        <Sparkles className="h-4 w-4" />
        <span className="font-semibold text-sm">Dipa AI Assistant</span>
      </div>
      <div ref={containerRef} className="flex-1 p-4 space-y-3 overflow-y-auto">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[80%] rounded-2xl px-4 py-2 text-xs leading-relaxed ${
              m.me
                ? "ml-auto bg-primary text-primary-foreground"
                : "bg-muted text-slate-800"
            }`}
          >
            {m.text}
          </div>
        ))}
      </div>
      <div className="flex gap-2 p-3 border-t bg-background">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask Dipa anything..."
          className="text-xs"
        />
        <Button className="action-bg h-9 w-9 p-0 flex items-center justify-center" onClick={send}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
