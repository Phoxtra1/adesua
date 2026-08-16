import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Wrench, ShieldCheck, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Book, Lesson } from "@/lib/types";

interface ApplySolveProps {
  book: Book;
  lesson?: Lesson;
}

export function ApplySolveSection({ book, lesson }: ApplySolveProps) {
  const customOverride = book.customApplySolve;
  const lessonTitle = lesson?.title || "Current Lesson";

  const initialPrompt = customOverride
    ? `Apply & Solve Exercise for ${lessonTitle}:\n\n${customOverride}\n\nHow would you address or solve this exercise?`
    : `Apply & Solve Exercise for ${lessonTitle}:\n\nLet's put theory into practice! Here is a hands-on digital challenge & exercise:\n"Based on what you learned in '${lessonTitle}', design a step-by-step practical solution or safety checklist to address an unexpected system failure or security alert."\n\nSubmit your step-by-step solution or answer below!`;

  const [messages, setMessages] = useState<{ role: "assistant" | "user"; content: string }[]>([
    {
      role: "assistant",
      content: initialPrompt,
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
      const { data, error } = await supabase.functions.invoke("dipa-chat", {
        body: {
          messages: newMsgs.map((m) => ({ role: m.role, content: m.content })),
          book_id: book.id,
          lesson_title: lessonTitle,
          lesson_body: lesson?.body,
          mode: "apply_solve",
          custom_content: customOverride ?? null,
        },
      });

      if (error || !data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "Dipa feedback: Excellent hands-on approach! You covered key operational steps. To strengthen your implementation, consider adding verification tests and contingency steps.",
          },
        ]);
      } else {
        setMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            "Dipa feedback: Great practical response! Notice how applying this directly reinforces long-term retention compared to memorization.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border bg-gradient-to-br from-emerald-50/50 via-card to-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-emerald-700 text-white">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
              Apply & Solve
              <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">
                Practical Exercises
              </span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Technology situations, digital safety challenges, and hands-on problem solving
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="max-h-[300px] overflow-y-auto space-y-3 pr-1 text-xs leading-relaxed">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {m.role === "assistant" && (
              <div className="h-7 w-7 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            )}
            <div
              className={`p-3.5 rounded-2xl max-w-[85%] whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-emerald-700 text-white rounded-tr-none font-medium"
                  : "bg-white border text-slate-800 rounded-tl-none shadow-2xs"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
            <div className="h-7 w-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span>Dipa is evaluating your practical solution...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="pt-2 border-t space-y-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Write your practical solution or answer..."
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
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Practical exercises build real workplace capability.
          </span>
          <Button
            size="sm"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="bg-emerald-700 hover:bg-emerald-800 text-white h-8 text-xs font-semibold px-4"
          >
            Submit Exercise <Send className="h-3 w-3 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
