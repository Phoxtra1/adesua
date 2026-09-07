import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, BookOpen, MessageSquare, Lightbulb, HeartHandshake } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { appwrite } from "@/lib/appwrite";
import type { Book, Lesson } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";

interface LiteratureReflectionProps {
  book: Book;
  lesson?: Lesson;
}

export function LiteratureReflectionSection({ book, lesson }: LiteratureReflectionProps) {
  const customReflection = book.customReflection;
  const chapterTitle = lesson?.title || "Chapter Discussion";
  const rawBody = (lesson?.body || "").trim().replace(/^[#\s=*-]+/, "");
  const excerpt = rawBody ? rawBody.slice(0, 150) : "";

  const buildInitialPrompt = () =>
    customReflection
      ? `Guided Literature Reflection for '${book.title}' (${chapterTitle}):\n\n${customReflection}\n\nShare your thoughts or answer the discussion prompt below!`
      : `Dipa Literature Analysis & Reflection for '${book.title}' (${chapterTitle}):\n\n` +
        (excerpt ? `📖 Chapter Excerpt:\n"${excerpt}${rawBody.length > 150 ? "..." : ""}"\n\n` : "") +
        `📖 Literature Meaning:\nExploring themes, narrative depth, and symbolic meaning behind this chapter.\n\n` +
        `❓ Reflection & Life Application Questions:\n` +
        `1. What core choices or themes in this chapter resonated most with you?\n` +
        `2. How do the events or character decisions apply to your daily life and relationships?\n\n` +
        `Join the guided discussion below with Dipa AI!`;

  const [messages, setMessages] = useState<{ role: "assistant" | "user"; content: string }[]>(() => [
    {
      role: "assistant",
      content: buildInitialPrompt(),
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([
      {
        role: "assistant",
        content: buildInitialPrompt(),
      },
    ]);
    setInput("");
  }, [book.id, lesson, lesson?.title, lesson?.body, customReflection]);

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
          book_id: book.id,
          lesson_title: chapterTitle,
          lesson_body: lesson?.body,
          mode: "reflection",
          custom_content: customReflection ?? null,
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }

      if (error || !data?.reply) {
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              "Dipa Literature Reflection:\nThank you for sharing your thoughts! Connecting character motivations to real-world choices deepens both literary appreciation and personal wisdom. How do you think the characters might resolve their choices in upcoming chapters?",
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
            "Dipa Literature Reflection:\nInsightful reflection! Literature provides a powerful lens through which we better understand human experiences.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mt-8 rounded-2xl border bg-gradient-to-br from-amber-50/60 via-card to-white p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-amber-600 text-white">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
              Interactive Literature Companion
              <span className="text-[10px] font-semibold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">
                Meaning & Reflection
              </span>
            </h3>
            <p className="text-xs text-muted-foreground">
              Explore chapter meanings, discussion prompts, and life application with Dipa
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
              <div className="h-7 w-7 rounded-full bg-amber-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
            )}
            <div
              className={`p-3.5 rounded-2xl max-w-[85%] whitespace-pre-wrap ${
                m.role === "user"
                  ? "bg-amber-600 text-white rounded-tr-none font-medium"
                  : "bg-white border text-slate-800 rounded-tl-none shadow-2xs"
              }`}
            >
              {cleanInline(m.content)}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
            <div className="h-7 w-7 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center animate-pulse">
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <span>Dipa is reflecting on your literary response...</span>
          </div>
        )}
      </div>

      {/* Input */}
      <div className="pt-2 border-t space-y-2">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Share your literary thoughts, reflections, or questions..."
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
            <HeartHandshake className="h-3.5 w-3.5 text-amber-600" />
            Engaging literature builds empathy, reasoning, and practical wisdom.
          </span>
          <Button
            size="sm"
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="bg-amber-600 hover:bg-amber-700 text-white h-8 text-xs font-semibold px-4"
          >
            Submit Reflection <Send className="h-3 w-3 ml-1.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
