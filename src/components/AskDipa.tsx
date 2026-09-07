import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { appwrite } from "@/lib/appwrite";
import type { Book, Lesson } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";

interface AskDipaProps {
  /** Optional material context so Dipa answers about the open book. */
  book?: Book;
  lesson?: Lesson;
  /** Extra topic hint shown to the learner and passed to Dipa. */
  topic?: string;
  label?: string;
  className?: string;
  variant?: "solid" | "outline";
}

type Msg = { role: "assistant" | "user"; content: string };

export function AskDipa({ book, lesson, topic, label = "Ask Dipa", className = "", variant = "solid" }: AskDipaProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const scope = lesson?.title || book?.title || topic || "your studies";
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content: `Hi, I'm Dipa. Ask me anything about ${scope} — a topic, a chapter, a tricky concept, or how to revise for it.`,
    },
  ]);

  const suggestions = book?.kind === "third_party"
    ? [
        `Explain the proverbs and idioms in ${scope}`,
        `What does the key expression in this section mean in context?`,
        `Explain this stanza / passage and its literary devices`,
        `Provide a contextual analysis of this chapter`,
      ]
    : [
        `Explain the key ideas in ${scope} simply`,
        `Give me 3 practice questions on ${scope}`,
        `Summarise this chapter in bullet points`,
        `How does ${scope} apply in real life?`,
      ];

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, loading, open]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || loading) return;
    setInput("");
    const next = [...messages, { role: "user" as const, content: q }];
    setMessages(next);
    setLoading(true);
    try {
      let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("dipa-chat", JSON.stringify({
          messages: next.map((m) => ({ role: m.role, content: m.content })),
          book_id: book?.id ?? null,
          lesson_title: lesson?.title ?? topic ?? null,
          lesson_body: lesson?.body ?? null,
          mode: "study_help",
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }
      const reply = (data as { reply?: string } | null)?.reply;
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            reply ||
            (error?.message
              ? `I could not reach the tutor service just now (${error.message}). Please try again.`
              : "I could not generate an answer right now. Please try again."),
        },
      ]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: e instanceof Error ? e.message : "Something went wrong. Try again." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        onClick={() => setOpen(true)}
        variant={variant === "outline" ? "outline" : "default"}
        className={`${variant === "solid" ? "action-bg" : ""} text-xs font-bold ${className}`}
      >
        <Sparkles className="mr-1.5 h-3.5 w-3.5" /> {label}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="flex max-h-[85vh] w-[95vw] max-w-lg flex-col overflow-hidden p-0">
          <DialogHeader className="bg-[#5B3E96] px-5 py-4 text-left text-white">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <Sparkles className="h-4 w-4" /> Ask Dipa
            </DialogTitle>
            <DialogDescription className="text-xs text-white/80">
              Your Adesua learning assistant — {scope}
            </DialogDescription>
          </DialogHeader>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-xs leading-relaxed ${
                  m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "bg-muted text-slate-800"
                }`}
              >
                {cleanInline(m.content)}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Dipa is thinking…
              </div>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="flex flex-wrap gap-2 px-5 pb-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => ask(s)}
                  className="rounded-full border px-3 py-1.5 text-[11px] text-slate-700 transition-colors hover:border-[#5B3E96] hover:text-[#5B3E96]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <div className="flex gap-2 border-t p-3">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && ask(input)}
              placeholder="Ask about a topic, lesson or chapter…"
              className="text-xs"
            />
            <Button className="action-bg h-9 w-9 p-0" disabled={loading} onClick={() => ask(input)}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
