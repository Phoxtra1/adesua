import { useState, useEffect, useRef } from "react";
import { Send, User as UserIcon, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cleanInline } from "@/lib/contentFormat";
import { askDipa } from "@/services/dipaChatService";
import dipaIcon from "@/assets/dipa-icon.png";

interface DipaChatProps {
  bookId?: string;
  initialPrompt?: string;
}

export function DipaChat({ bookId, initialPrompt }: DipaChatProps) {
  const [messages, setMessages] = useState<{ role: "user" | "assistant"; content: string }[]>([
    {
      role: "assistant",
      content: initialPrompt || "Hi! I am Dipa, your Official Super Intelligence learning companion. How can I help you master your study material today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const send = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || loading) return;

    if (!textToSend) setInput("");
    const newMessages = [...messages, { role: "user" as const, content: query }];
    setMessages(newMessages);
    setLoading(true);

    try {
      const res = await askDipa({
        messages: newMessages.map((m) => ({ role: m.role, content: m.content })),
        book_id: bookId ?? null,
      });

      if (res.reply) {
        setMessages((prev) => [...prev, { role: "assistant", content: res.reply }]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "Let's review this step-by-step. Feel free to ask about any specific paragraph or term in this lesson.",
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Let's review this step-by-step. Feel free to ask about any specific paragraph or term in this lesson.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, loading]);

  return (
    <div className="flex flex-col h-[420px] border rounded-2xl bg-card overflow-hidden shadow-sm">
      <div className="flex items-center justify-between px-4 py-3 bg-[#5B3E96] text-white">
        <div className="flex items-center gap-2">
          <img src={dipaIcon} alt="Dipa" className="h-5 w-5 rounded-full object-cover shrink-0 border border-purple-200" />
          <span className="font-bold text-xs uppercase tracking-wider">Official Dipa Super Intelligence</span>
        </div>
        <span className="text-[10px] bg-purple-900/40 px-2 py-0.5 rounded-full font-mono text-purple-200">
          Super Intelligence
        </span>
      </div>

      <div ref={containerRef} className="flex-1 p-4 space-y-3.5 overflow-y-auto bg-slate-50/50">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`flex gap-2.5 max-w-[88%] text-xs leading-relaxed ${
              m.role === "user" ? "ml-auto flex-row-reverse" : ""
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold overflow-hidden ${
                m.role === "user" ? "bg-[#E87A24] text-white" : "bg-[#5B3E96] text-white"
              }`}
            >
              {m.role === "user" ? <UserIcon className="h-3.5 w-3.5" /> : <img src={dipaIcon} alt="Dipa" className="w-full h-full object-cover" />}
            </div>
            <div
              className={`rounded-2xl px-4 py-2.5 shadow-sm whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-[#5B3E96] text-white rounded-tr-none"
                  : "bg-white text-slate-800 border border-slate-100 rounded-tl-none"
              }`}
            >
              {cleanInline(m.content)}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#5B3E96]" />
            <span>Dipa is reflecting...</span>
          </div>
        )}
      </div>

      <div className="flex gap-2 p-3 border-t bg-background">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Ask Dipa to explain, give examples, or quiz you..."
          className="text-xs h-9 bg-card"
        />
        <Button
          disabled={loading || !input.trim()}
          className="action-bg h-9 px-3.5 flex items-center justify-center font-bold text-xs"
          onClick={() => send()}
        >
          <Send className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
