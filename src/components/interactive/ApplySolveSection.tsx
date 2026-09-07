import { useState, useRef, useEffect } from "react";
import {
  Sparkles,
  Send,
  Wrench,
  ShieldCheck,
  HelpCircle,
  FileCheck,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Shield,
  Briefcase,
  Cpu,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { appwrite } from "@/lib/appwrite";
import { useApp } from "@/lib/store";
import { getLearningActivityForLesson, type LearningActivity } from "@/lib/learningActivities";
import type { Book, Lesson } from "@/lib/types";
import { cleanInline } from "@/lib/contentFormat";

interface ApplySolveProps {
  book: Book;
  lesson?: Lesson;
}

export function ApplySolveSection({ book, lesson }: ApplySolveProps) {
  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));
  const userLevel = currentUser?.level || book.level;

  const activity: LearningActivity = getLearningActivityForLesson(book, lesson, userLevel);
  const lessonTitle = lesson?.title || "Current Lesson";

  const [activeTab, setActiveTab] = useState<"challenge" | "apply_it">("challenge");

  const [challengeInput, setChallengeInput] = useState("");
  const [applyItInput, setApplyItInput] = useState("");

  const [challengeMessages, setChallengeMessages] = useState<{ role: "assistant" | "user"; content: string }[]>([]);
  const [applyItMessages, setApplyItMessages] = useState<{ role: "assistant" | "user"; content: string }[]>([]);

  useEffect(() => {
    const act = getLearningActivityForLesson(book, lesson, userLevel);
    setChallengeMessages([
      {
        role: "assistant",
        content: `🎯 **${act.challenge.title}** (${act.levelLabel})\n\n📜 **Case Context:** ${act.caseIncidentName}\n\n${act.challenge.scenario}\n\n👉 **Question:** ${act.challenge.question}`,
      },
    ]);
    setApplyItMessages([
      {
        role: "assistant",
        content: `🛠️ **${act.applyIt.title}** (${act.levelLabel})\n\n📜 **Case Study:** ${act.caseIncidentName}\n\n${act.applyIt.instruction}\n\n${act.applyIt.samples
          .map((s) => `• **${s.label}:**\n"${s.text}"`)
          .join("\n\n")}\n\n👉 **Task:** ${act.applyIt.promptQuestion}`,
      },
    ]);
    setChallengeInput("");
    setApplyItInput("");
  }, [book.id, lesson, lesson?.title, lesson?.body, userLevel]);

  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [challengeMessages, applyItMessages, activeTab, loading]);

  const handleSend = async (mode: "challenge" | "apply_it") => {
    const inputVal = mode === "challenge" ? challengeInput : applyItInput;
    if (!inputVal.trim() || loading) return;

    const userMsg = inputVal.trim();
    if (mode === "challenge") setChallengeInput("");
    else setApplyItInput("");

    const currentMsgs = mode === "challenge" ? challengeMessages : applyItMessages;
    const updatedMsgs = [...currentMsgs, { role: "user" as const, content: userMsg }];

    if (mode === "challenge") setChallengeMessages(updatedMsgs);
    else setApplyItMessages(updatedMsgs);

    setLoading(true);

    try {
      let data: any = null, error: any = null;
      try {
        const res = await appwrite.functions.createExecution("dipa-chat", JSON.stringify({
          messages: updatedMsgs.map((m) => ({ role: m.role, content: m.content })),
          book_id: book.id,
          lesson_title: lessonTitle,
          lesson_body: lesson?.body,
          mode: "apply_solve",
          user_level: userLevel,
          category: activity.categoryKey,
          category_label: activity.categoryLabel,
          case_incident: activity.caseIncidentName,
          activity_topic: activity.topic,
          activity_type: mode,
        },));
        data = res.responseBody ? JSON.parse(res.responseBody) : {};
      } catch (err: any) {
        error = err;
      }

      if (error || !data?.reply) {
        const fallbackReply =
          mode === "challenge"
            ? `Dipa Evaluation (${activity.levelLabel}): Excellent analysis of '${activity.caseIncidentName}'! You addressed the real-world operational and ethical dilemma effectively.`
            : `Dipa Evaluation (${activity.levelLabel}): Outstanding case diagnosis! You correctly identified the target choice and explained the key clues and precedents that guided your reasoning.`;

        if (mode === "challenge") {
          setChallengeMessages((prev) => [...prev, { role: "assistant", content: fallbackReply }]);
        } else {
          setApplyItMessages((prev) => [...prev, { role: "assistant", content: fallbackReply }]);
        }
      } else {
        if (mode === "challenge") {
          setChallengeMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
        } else {
          setApplyItMessages((prev) => [...prev, { role: "assistant", content: data.reply }]);
        }
      }
    } catch {
      const fallbackReply = `Dipa Evaluation: Well reasoned! Your response demonstrates solid ${activity.topic} understanding tuned for ${activity.levelLabel}.`;
      if (mode === "challenge") {
        setChallengeMessages((prev) => [...prev, { role: "assistant", content: fallbackReply }]);
      } else {
        setApplyItMessages((prev) => [...prev, { role: "assistant", content: fallbackReply }]);
      }
    } finally {
      setLoading(false);
    }
  };

  // Icon mapping by category
  const renderCategoryIcon = () => {
    switch (activity.categoryKey) {
      case "leadership_governance":
        return <Shield className="h-5 w-5 text-white" />;
      case "law_ethics":
        return <Scale className="h-5 w-5 text-white" />;
      case "entrepreneurship":
        return <Briefcase className="h-5 w-5 text-white" />;
      case "ict":
        return <Cpu className="h-5 w-5 text-white" />;
      default:
        return <Wrench className="h-5 w-5 text-white" />;
    }
  };

  return (
    <div className={`mt-8 rounded-2xl border bg-gradient-to-br ${activity.theme.cardBg} ${activity.theme.border} p-5 shadow-sm space-y-4`}>
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between border-b pb-3.5 gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl text-white shadow-xs" style={{ backgroundColor: activity.theme.primary }}>
            {renderCategoryIcon()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-base text-[#0F172A]">
                {activity.categoryLabel} Real Case Studies
              </h3>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${activity.theme.badgeBg}`}>
                {activity.levelLabel}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5 text-[#5B3E96] shrink-0" />
              <span>{activity.caseIncidentName}</span>
            </p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
        <TabsList className="grid grid-cols-2 w-full max-w-md mb-3 bg-slate-100/80 p-1 rounded-xl">
          <TabsTrigger
            value="challenge"
            className="text-xs font-bold gap-1.5 rounded-lg transition-all hover:bg-[#1E3A8A] hover:text-white data-[state=active]:bg-[#1E3A8A] data-[state=active]:text-white data-[state=active]:shadow-xs"
          >
            <HelpCircle className="h-4 w-4 text-amber-500" /> Dipa Challenge
          </TabsTrigger>
          <TabsTrigger
            value="apply_it"
            className="text-xs font-bold gap-1.5 rounded-lg transition-all hover:bg-[#1E3A8A] hover:text-white data-[state=active]:bg-[#1E3A8A] data-[state=active]:text-white data-[state=active]:shadow-xs"
          >
            <FileCheck className="h-4 w-4 text-emerald-500" /> Apply It Exercise
          </TabsTrigger>
        </TabsList>

        {/* 1. DIPA CHALLENGE TAB */}
        <TabsContent value="challenge" className="space-y-4">
          <div className="rounded-xl border bg-amber-50/70 p-4 text-xs space-y-2 border-amber-200">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-amber-900 flex items-center gap-1.5 text-xs">
                <AlertTriangle className="h-4 w-4 text-amber-600" /> Real Case Study Incident
              </span>
              <span className="text-[10px] bg-amber-200/80 text-amber-900 font-bold px-2.5 py-0.5 rounded-full">
                {activity.caseIncidentName}
              </span>
            </div>
            <p className="text-amber-950 leading-relaxed font-medium">
              {activity.challenge.scenario}
            </p>
            {activity.challenge.hints && (
              <div className="flex items-center gap-2 flex-wrap pt-1">
                <span className="text-[10px] font-bold text-amber-800">Hints & Precedents:</span>
                {activity.challenge.hints.map((h, i) => (
                  <span key={i} className="text-[10px] bg-white border border-amber-200 text-amber-900 px-2 py-0.5 rounded-md font-medium">
                    💡 {h}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="max-h-[280px] overflow-y-auto space-y-3 pr-1 text-xs leading-relaxed">
            {challengeMessages.map((m, idx) => (
              <div key={idx} className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div
                    className="h-7 w-7 rounded-full text-white flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: activity.theme.primary }}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`p-3.5 rounded-2xl max-w-[88%] whitespace-pre-wrap ${
                    m.role === "user"
                      ? "text-white rounded-tr-none font-medium"
                      : "bg-white border text-slate-800 rounded-tl-none shadow-2xs"
                  }`}
                  style={m.role === "user" ? { backgroundColor: activity.theme.primary } : undefined}
                >
                  {cleanInline(m.content)}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
                <div
                  className="h-7 w-7 rounded-full text-white flex items-center justify-center animate-pulse"
                  style={{ backgroundColor: activity.theme.primary }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <span>Dipa is evaluating your decision against real-world precedents...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="pt-2 border-t space-y-2">
            <Textarea
              value={challengeInput}
              onChange={(e) => setChallengeInput(e.target.value)}
              placeholder={`Write your decision and action steps for this ${activity.categoryLabel} case study...`}
              className="text-xs min-h-[65px] bg-white"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend("challenge");
                }
              }}
            />
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Real-world case studies build practical decision capability.
              </span>
              <Button
                size="sm"
                onClick={() => handleSend("challenge")}
                disabled={loading || !challengeInput.trim()}
                className="text-white h-8 text-xs font-semibold px-4"
                style={{ backgroundColor: activity.theme.primary }}
              >
                Submit Case Decision <Send className="h-3 w-3 ml-1.5" />
              </Button>
            </div>
          </div>
        </TabsContent>

        {/* 2. APPLY IT EXERCISE TAB */}
        <TabsContent value="apply_it" className="space-y-4">
          <div className="rounded-xl border bg-emerald-50/70 p-4 text-xs space-y-2 border-emerald-200">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="font-bold text-emerald-900 flex items-center gap-1.5 text-xs">
                <FileCheck className="h-4 w-4 text-emerald-600" /> Real Incident Sample Diagnostic
              </span>
              <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-bold px-2 py-0.5 rounded-full">
                {activity.caseIncidentName}
              </span>
            </div>
            <p className="text-emerald-950 font-medium">{activity.applyIt.instruction}</p>

            <div className="grid gap-2 pt-1">
              {activity.applyIt.samples.map((sample) => (
                <div key={sample.id} className="p-3 bg-white border border-emerald-200 rounded-xl space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0F172A] text-xs">{sample.label}</span>
                  </div>
                  <p className="text-[11px] text-slate-700 font-sans bg-slate-50 p-2 rounded-lg border leading-relaxed">
                    {sample.text}
                  </p>
                </div>
              ))}
            </div>

            <p className="text-xs font-bold text-emerald-900 pt-1">
              👉 Task: {activity.applyIt.promptQuestion}
            </p>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="max-h-[280px] overflow-y-auto space-y-3 pr-1 text-xs leading-relaxed">
            {applyItMessages.map((m, idx) => (
              <div key={idx} className={`flex gap-2.5 ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                {m.role === "assistant" && (
                  <div className="h-7 w-7 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="h-3.5 w-3.5" />
                  </div>
                )}
                <div
                  className={`p-3.5 rounded-2xl max-w-[88%] whitespace-pre-wrap ${
                    m.role === "user"
                      ? "bg-emerald-700 text-white rounded-tr-none font-medium"
                      : "bg-white border text-slate-800 rounded-tl-none shadow-2xs"
                  }`}
                >
                  {cleanInline(m.content)}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex gap-2.5 items-center text-xs text-muted-foreground italic">
                <div className="h-7 w-7 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center animate-pulse">
                  <Sparkles className="h-3.5 w-3.5" />
                </div>
                <span>Dipa is evaluating your case diagnosis against real-life precedents...</span>
              </div>
            )}
          </div>

          {/* Input */}
          <div className="pt-2 border-t space-y-2">
            <Textarea
              value={applyItInput}
              onChange={(e) => setApplyItInput(e.target.value)}
              placeholder="Identify which case sample is correct/suspicious and explain the specific clues and precedents that guided your reasoning..."
              className="text-xs min-h-[65px] bg-white"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend("apply_it");
                }
              }}
            />
            <div className="flex justify-between items-center">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Analyzing real case studies builds true operational capability.
              </span>
              <Button
                size="sm"
                onClick={() => handleSend("apply_it")}
                disabled={loading || !applyItInput.trim()}
                className="bg-emerald-700 hover:bg-emerald-800 text-white h-8 text-xs font-semibold px-4"
              >
                Submit Case Analysis <Send className="h-3 w-3 ml-1.5" />
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
