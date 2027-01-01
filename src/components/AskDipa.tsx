import { useEffect, useRef, useState } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Book, Lesson } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";
import { askDipa } from "@/services/dipaChatService";
const dipaIcon = "/Dipa-icon.webp";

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

export function AskDipa({ book, lesson, topic, label = "Talk to Dipa", className = "", variant = "solid" }: AskDipaProps) {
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
      const res = await askDipa({
        messages: next.map((m) => ({ role: m.role, content: m.content })),
        book_id: book?.id ?? null,
        lesson_title: lesson?.title ?? topic ?? null,
        lesson_body: lesson?.body ?? null,
        mode: "study_help",
      });

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: res.reply || "I am here to help you understand this topic step-by-step. Feel free to ask more questions!",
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
        className={`${variant === "solid" ? "action-bg" : ""} text-xs font-bold gap-1.5 ${className}`}
      >
        <img src={dipaIcon} alt="Dipa" className="h-4 w-4 rounded-full object-cover shrink-0" /> {label}
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="flex h-dvh w-full flex-col gap-0 overflow-hidden border-l border-white/10 bg-[#0B1F4A] p-0 text-white sm:max-w-xl lg:max-w-2xl [&>button:last-child]:text-white [&>button:last-child]:ring-offset-[#0B1F4A] [&>button:last-child]:hover:bg-white/10"
        >
          <SheetHeader className="shrink-0 border-b border-white/10 bg-[#102B62] px-6 py-5 pr-14 text-left text-white">
            <SheetTitle className="flex items-center gap-3 text-lg font-semibold text-white">
              <img src={dipaIcon} alt="Dipa" className="h-10 w-10 rounded-full border border-white/25 object-cover" />
              <span>Talk to Dipa</span>
            </SheetTitle>
            <SheetDescription className="text-sm text-blue-100/85">
              Official Dipa Super Intelligence — {scope}
            </SheetDescription>
          </SheetHeader>

          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-6 py-6">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                  m.role === "user"
                    ? "ml-auto rounded-br-md bg-[#2454A6] text-white"
                    : "rounded-bl-md border border-white/10 bg-white/10 text-white"
                }`}
              >
                {cleanInline(m.content)}
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-blue-100/75">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
              </div>
            )}
          </div>

          {messages.length <= 1 && (
            <div className="shrink-0 border-t border-white/10 px-6 py-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-blue-100/70">Try asking</p>
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => ask(s)}
                    className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-left text-xs leading-relaxed text-white transition-colors hover:border-blue-200/60 hover:bg-white/10"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="shrink-0 border-t border-white/10 bg-[#081936] p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && ask(input)}
                placeholder="Ask about a topic, lesson or chapter…"
                className="h-11 border-white/20 bg-white/10 text-sm text-white placeholder:text-blue-100/55 focus-visible:ring-blue-200"
              />
              <Button
                className="h-11 w-11 shrink-0 bg-[#E87A24] p-0 text-white hover:bg-[#d96d1d]"
                disabled={loading}
                onClick={() => ask(input)}
                aria-label="Send message to Dipa"
              >
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </div>
            <p className="mt-2 text-[11px] text-blue-100/55">Your study companion, ready whenever you are.</p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
