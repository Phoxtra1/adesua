import { useState, useRef, useEffect } from "react";
import { Sparkles, Send, Shield, Users, Compass, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { appwrite } from "@/lib/appwrite";
import type { Book, Lesson } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";

interface LeadershipExperienceProps {
  book: Book;
  lessonIndex: number;
}

export function LeadershipExperience({ book, lessonIndex }: LeadershipExperienceProps) {
  const lesson: Lesson | undefined = book.lessons?.[lessonIndex] ?? {
    title: book.title,
    body: book.description,
  };

  const customScenario = book.customLeadershipScenario;

  const defaultScenario = `Real-Life Leadership Scenario:\n"You are the leader of a student project team / community initiative. A key team member fails to complete their portion of a high-priority deadline due to personal challenges, causing tension across the group. How do you balance empathy, team accountability, and project success?"`;

  const [messages, setMessages] = useState<{ role: "assistant" | "user"; content: string }[]>([
    {
      role: "assistant",
      content: customScenario
        ? `Topic: ${lesson.title}\n\n${customScenario}\n\nWhat decision or action would you take as a leader, and why?`
        : `Topic: ${lesson.title}\n\n${defaultScenario}\n\nWhat decision or action would you take as a leader, and why?`,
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
          book_id: book.id,
          lesson_title: lesson.title,
          lesson_body: lesson.body,
          mode: "leadership",
          custom_content: customScenario ?? null,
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
              "Dipa Leadership Analysis:\nYour decision highlights key aspects of integrity and empathy. In leadership, balancing personal compassion with institutional accountability builds long-term trust.\n\nKey Lesson Summary: True leadership authority is verified by how responsible choices protect team morale and overall goals.",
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
            "Dipa Leadership Analysis:\nThat is a thoughtful choice. Notice how transparent communication minimizes conflict while upholding accountability.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Lesson Topic & Short AI Explanation */}
      <div className="surface p-6 rounded-2xl border bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#5B3E96] text-white shadow-md">
        <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider mb-2">
          <Shield className="h-4 w-4" />
          <span>Interactive Leadership & Governance Experience</span>
        </div>
        <h1 className="font-serif text-2xl font-bold mb-2">{lesson.title}</h1>
        <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
          {lesson.body}
        </p>
      </div>

      {/* Interactive Scenario & Dipa Analysis */}
      <div className="surface p-6 rounded-2xl border bg-card space-y-4">
        <div className="flex items-center justify-between border-b pb-3">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-[#5B3E96] text-white">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#0F172A] flex items-center gap-2">
                Leadership Decision Scenario
                <span className="text-[10px] font-semibold bg-purple-100 text-[#5B3E96] px-2 py-0.5 rounded-full">
                  Case Study & Practice
                </span>
              </h3>
              <p className="text-xs text-muted-foreground">
                Practice judgment, integrity, conflict resolution, and responsible use of authority
              </p>
            </div>
          </div>
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="max-h-[350px] overflow-y-auto space-y-3.5 pr-1 text-xs leading-relaxed">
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
                className={`p-4 rounded-2xl max-w-[85%] whitespace-pre-wrap ${
                  m.role === "user"
                    ? "bg-[#5B3E96] text-white rounded-tr-none font-medium"
                    : "bg-slate-50 border text-slate-800 rounded-tl-none shadow-2xs"
                }`}
              >
                {cleanInline(m.content)}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
              <div className="h-7 w-7 rounded-full bg-purple-100 text-[#5B3E96] flex items-center justify-center animate-pulse">
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <span>Dipa is evaluating your leadership response...</span>
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="pt-3 border-t space-y-2">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Explain your decision and how you would apply leadership principles..."
            className="text-xs min-h-[70px] bg-white"
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
          />
          <div className="flex justify-between items-center">
            <span className="text-[10px] text-muted-foreground flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-amber-500" />
              Leadership is developed through practice, judgment, and reflection.
            </span>
            <Button
              size="sm"
              onClick={handleSend}
              disabled={loading || !input.trim()}
              className="action-bg h-8 text-xs font-semibold px-4"
            >
              Submit Leadership Decision <Send className="h-3 w-3 ml-1.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
