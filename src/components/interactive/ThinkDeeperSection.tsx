import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, BrainCircuit, Lightbulb, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { appwrite } from "@/lib/appwrite";
import type { Career } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";

interface ThinkDeeperProps {
  career: Career;
}

export function ThinkDeeperSection({ career }: ThinkDeeperProps) {
  const [messages, setMessages] = useState<{ role: "assistant" | "user"; content: string }[]>([
    {
      role: "assistant",
      content: career.customThinkDeeper
        ? `Welcome to Dipa for ${career.name}.\n\n${career.customThinkDeeper}\n\nShare your thoughts or decisions on this scenario below!`
        : `Welcome to Dipa for ${career.name}!\n\nHere is a real-life case study & scenario to consider:\n"Imagine you are working as a ${career.name}. You face an urgent technical and ethical challenge with limited budget and automated tools rapidly changing industry standards. How would you prioritize your decision-making and handle the risks involved?"\n\nHow would you solve this, and what factors guide your choices?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");

    const newMsgs = [...messages, { role: "user" as const, content: userMsg }];
    setMessages(newMsgs);
    setLoading(true);

    try {
      let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("dipa-chat", JSON.stringify({
          messages: newMsgs.map((m) => ({ role: m.role, content: m.content })),
          career_id: career.id,
          mode: "think_deeper",
          custom_content: career.customThinkDeeper ?? null,
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }

      const failure = error?.message || (data as { error?: string } | null)?.error;
      if (failure || !data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              failure === "unauthorized"
                ? "Please sign in to your learner account to continue this Dipa session."
                : `Dipa could not respond just now. ${failure ?? "Please try again in a moment."}`,
          },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      }
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Dipa could not be reached. ${
            e instanceof Error ? e.message : "Check your connection and try again."
          }`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border bg-gradient-to-br from-purple-50/60 via-card to-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-[#5B3E96] text-white">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
              Dipa
              <span className="text-[10px] font-semibold bg-[#5B3E96]/10 text-[#5B3E96] px-2 py-0.5 rounded-full">
                Interactive AI Guidance
              </span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Analyze scenarios, weigh perspectives, and solve real-world career challenges with Dipa
            </p>
          </div>
        </div>
      </div>

      {/* Messages Scroll Area */}
      <div ref={scrollRef} className="max-h-[320px] overflow-y-auto space-y-3 pr-1 text-xs leading-relaxed">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.role === "assistant" && (
              <div className="h-7 w-7 rounded-full bg-[#5B3E96] text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            )}
            <div
              className={`p-3.5 rounded-2xl max-w-[85%] whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-[#5B3E96] text-white rounded-tr-none font-medium"
                  : "bg-white border text-slate-800 rounded-tl-none shadow-2xs"
              }`}
            >
              {cleanInline(m.content)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
            <div className="h-7 w-7 rounded-full bg-[#5B3E96]/20 text-[#5B3E96] flex items-center justify-center animate-pulse">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span>Dipa is analyzing your reasoning...</span>
          </div>
        )}
      </div>

      {/* Input controls */}
      <div className="pt-2 border-t space-y-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Share your reasoning, solution, or questions with Dipa..."
          className="text-xs min-h-[60px] bg-white"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
        />
        <div className="flex justify-between items-center">
          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Lightbulb className="h-3 w-3 text-amber-500" />
            Press Shift+Enter for new line. Dipa guides your reasoning without simple right/wrong labels.
          </span>
          <Button
            size="sm"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="action-bg h-8 text-xs font-semibold px-4"
          >
            Submit Response <Send className="h-3 w-3 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
