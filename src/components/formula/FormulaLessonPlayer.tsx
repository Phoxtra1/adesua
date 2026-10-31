import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { askDipa } from "@/services/dipaChatService";
import type { FormulaLesson } from "@/lib/formulaLessonEngine";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BookOpen, Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Volume2, Send, Sparkles, ExternalLink, MessageCircle } from "lucide-react";

interface FormulaLessonPlayerProps {
  lesson: FormulaLesson;
}

export const FormulaLessonPlayer: React.FC<FormulaLessonPlayerProps> = ({ lesson }) => {
  const navigate = useNavigate();
  const [stageIndex, setStageIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [narration, setNarration] = useState(false);
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([]);
  const [asking, setAsking] = useState(false);
  const [practiceResponses, setPracticeResponses] = useState<Record<number, string>>({});
  const [practiceFeedback, setPracticeFeedback] = useState<Record<number, string>>({});
  const [checkingPractice, setCheckingPractice] = useState<Record<number, boolean>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stage = lesson.stages[stageIndex];

  const speak = (value: string) => {
    if (!narration || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(value));
  };
  const moveTo = (index: number) => {
    const next = Math.max(0, Math.min(lesson.stages.length - 1, index));
    setStageIndex(next);
  };

  useEffect(() => {
    if (!playing) return;
    if (stageIndex >= lesson.stages.length - 1) {
      setPlaying(false);
      return;
    }
    const spokenLength = (stage?.explanation || "").trim().split(/\s+/).filter(Boolean).length;
    timerRef.current = setTimeout(() => setStageIndex((current) => Math.min(lesson.stages.length - 1, current + 1)), Math.max(5200, spokenLength * 360) / speed);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [playing, stageIndex, speed, lesson.stages.length, stage?.explanation]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  }, []);

  useEffect(() => {
    if (narration && stage) speak([stage.title, stage.explanation, stage.display || ""].filter(Boolean).join(". "));
  // Narration is intentionally synchronized to stage changes and the toggle.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageIndex, narration]);

  const handleCheckPractice = async (index: number) => {
    const item = lesson.practiceQuestions[index];
    const responseText = (practiceResponses[index] || "").trim();
    if (!item || !responseText || checkingPractice[index]) return;
    setCheckingPractice((current) => ({ ...current, [index]: true }));
    setPracticeFeedback((current) => ({ ...current, [index]: "" }));
    try {
      const evaluationPrompt = [
        "Evaluate this learner's answer using the lesson context and the private answer guidance supplied in the lesson data.",
        "Be specific and constructive. Identify what is correct, what is missing or inaccurate, and how to improve it.",
        "For an essay or extended response, assess structure, relevance, clarity, evidence and factual accuracy rather than expecting an identical sample answer.",
        "Do not invent facts or marking criteria. If the response is incomplete, ask for the missing part.",
        `Practice question: ${item.question}`,
        `Skill being assessed: ${item.expectedSkill}`,
        `Learner response: ${responseText}`,
        `Private expected-answer guidance: ${item.expectedAnswer || "Use the lesson's established facts and principles."}`,
        `Marking points: ${(item.markingPoints || []).join("; ") || "Use the expected skill and lesson content."}`,
      ].join("\n\n");
      const response = await askDipa({
        mode: "formula_lesson_followup",
        lesson_title: lesson.title,
        lesson_body: JSON.stringify(lesson).slice(0, 12000),
        user_level: lesson.level,
        category: lesson.subject,
        messages: [{ role: "user", content: evaluationPrompt }],
      });
      if (!response.reply?.trim()) throw new Error(response.error || "No practice feedback was returned.");
      setPracticeFeedback((current) => ({ ...current, [index]: response.reply }));
    } catch (error: any) {
      toast.error(error?.message || "Adesua could not evaluate this answer.");
    } finally {
      setCheckingPractice((current) => ({ ...current, [index]: false }));
    }
  };

  const handleAsk = async () => {
    const trimmed = question.trim();
    if (!trimmed || asking) return;
    const nextMessages = [...messages, { role: "user" as const, content: trimmed }];
    setMessages(nextMessages);
    setQuestion("");
    setAsking(true);
    try {
      const response = await askDipa({
        mode: "formula_lesson_followup",
        lesson_title: lesson.title,
        lesson_body: JSON.stringify(lesson).slice(0, 12000),
        user_level: lesson.level,
        category: lesson.subject,
        messages: nextMessages.map((item) => ({ role: item.role, content: item.content })),
      });
      if (!response.reply?.trim()) throw new Error(response.error || "No teaching response was returned.");
      setMessages((current) => [...current, { role: "assistant", content: response.reply }]);
    } catch (error: any) {
      toast.error(error?.message || "The instructor could not answer that question.");
      setMessages((current) => current.slice(0, -1));
      setQuestion(trimmed);
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-purple-200 dark:border-purple-900">
        <CardHeader className="border-b bg-gradient-to-r from-purple-50/80 to-background dark:from-purple-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[#5B3E96] text-white">{lesson.subject}</Badge>
                <Badge variant="secondary">{lesson.level}</Badge>
                <Badge variant="outline" className="capitalize">{lesson.mode.replace("_", " ")}</Badge>
              </div>
              <CardTitle className="text-xl md:text-2xl">{lesson.title}</CardTitle>
              <p className="text-sm text-muted-foreground">{lesson.overview}</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Sparkles className="h-4 w-4"/> Progressive lesson</div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-4 md:p-5">
          {lesson.formula && stageIndex === lesson.stages.length - 1 && (
            <div className="rounded-xl bg-slate-950 px-4 py-5 text-center text-lg md:text-2xl font-mono font-bold text-amber-300 whitespace-pre-wrap">
              {lesson.formula}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold uppercase tracking-wide text-purple-700 dark:text-purple-300">
              Teaching sequence · Stage {stageIndex + 1} of {lesson.stages.length}
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant={narration ? "default" : "outline"} onClick={() => setNarration((value) => !value)} className="h-8 gap-1.5 text-xs"><Volume2 className="h-3.5 w-3.5"/> Audio</Button>
              <select aria-label="Lesson playback speed" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="h-8 rounded-md border border-input bg-background px-2 text-xs">
                <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={1.5}>1.5×</option><option value={2}>2×</option>
              </select>
            </div>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-[#5B3E96] transition-all" style={{ width: `${((stageIndex + 1) / lesson.stages.length) * 100}%` }}/>
          </div>
          <div className="min-h-[190px] rounded-xl border bg-card p-4 md:p-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-xs font-bold text-purple-800 dark:bg-purple-900 dark:text-purple-100">{stageIndex + 1}</span>
              <h3 className="text-base font-bold">{stage?.title}</h3>
              {stage?.date && <Badge variant="outline">{stage.date}</Badge>}
            </div>
            <p className="text-sm leading-7 whitespace-pre-wrap">{stage?.explanation}</p>
            {stage?.display && (
              <div className="rounded-lg border border-purple-200 bg-purple-50/60 p-4 font-mono text-sm md:text-base leading-7 whitespace-pre-wrap text-slate-900 dark:border-purple-800 dark:bg-purple-950/30 dark:text-purple-100">
                {stage.display}
              </div>
            )}
            {!!stage?.annotations?.length && (
              <div className="grid gap-2 sm:grid-cols-2">
                {stage.annotations.map((item, index) => (
                  <div key={`${item.label}-${index}`} className="rounded-lg border bg-muted/30 p-3">
                    <div className="font-mono text-sm font-bold text-purple-700 dark:text-purple-300">{item.label}</div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.meaning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="outline" size="sm" disabled={stageIndex === 0} onClick={() => moveTo(stageIndex - 1)}><ChevronLeft className="mr-1 h-4 w-4"/>Previous</Button>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => { setPlaying(false); setStageIndex(0); }}><RotateCcw className="mr-1 h-3.5 w-3.5"/>Restart</Button>
              <Button size="sm" onClick={() => { if (playing) setPlaying(false); else { if (stageIndex >= lesson.stages.length - 1) setStageIndex(0); setPlaying(true); } }}>
                {playing ? <><Pause className="mr-1 h-3.5 w-3.5"/>Pause</> : <><Play className="mr-1 h-3.5 w-3.5"/>Play lesson</>}
              </Button>
            </div>
            <Button variant="outline" size="sm" disabled={stageIndex >= lesson.stages.length - 1} onClick={() => moveTo(stageIndex + 1)}>Next<ChevronRight className="ml-1 h-4 w-4"/></Button>
          </div>
          {stageIndex === lesson.stages.length - 1 && !!lesson.symbols?.length && (
            <div className="space-y-2 border-t pt-4">
              <h3 className="flex items-center gap-2 text-sm font-bold"><BookOpen className="h-4 w-4 text-purple-600"/>Symbols and terminology</h3>
              <div className="grid gap-2 sm:grid-cols-2">
                {lesson.symbols.map((item, index) => <div key={`${item.symbol}-${index}`} className="flex items-start gap-3 rounded-lg border p-3"><span className="min-w-12 rounded bg-muted px-2 py-1 text-center font-mono font-bold">{item.symbol}</span><div className="text-xs"><p>{item.meaning}</p>{item.unit && <p className="mt-1 text-muted-foreground">Unit: {item.unit}</p>}</div></div>)}
              </div>
            </div>
          )}
          {stageIndex === lesson.stages.length - 1 && !!lesson.keyPoints.length && (
            <div className="space-y-2 border-t pt-4">
              <h3 className="text-sm font-bold">Key points to remember</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">{lesson.keyPoints.map((item, index) => <li key={index}>{item}</li>)}</ul>
            </div>
          )}
          {stageIndex === lesson.stages.length - 1 && !!lesson.examples.length && (
            <div className="space-y-3 border-t pt-4">
              <h3 className="text-sm font-bold">Worked examples</h3>
              {lesson.examples.map((example, index) => (
                <Card key={index} className="bg-muted/20">
                  <CardContent className="space-y-2 p-4">
                    <h4 className="text-sm font-semibold">{example.title}</h4>
                    {example.prompt && <p className="text-sm">{example.prompt}</p>}
                    <ol className="list-decimal space-y-1 pl-5 text-sm leading-relaxed">{example.walkthrough.map((step, stepIndex) => <li key={stepIndex}>{step}</li>)}</ol>
                    {example.answer && <p className="rounded-md bg-emerald-50 p-3 text-sm font-semibold text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">Answer: {example.answer}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {stageIndex === lesson.stages.length - 1 && !!lesson.practiceQuestions.length && (
            <div className="space-y-2 border-t pt-4">
              <h3 className="text-sm font-bold">Your turn</h3>
              {lesson.practiceQuestions.map((item, index) => (
                <div key={index} className="space-y-2 rounded-lg border p-3">
                  <p className="text-sm font-medium">{index + 1}. {item.question}</p>
                  <p className="text-xs text-muted-foreground">Skill: {item.expectedSkill}</p>
                  <Textarea
                    value={practiceResponses[index] || ""}
                    onChange={(event) => setPracticeResponses((current) => ({ ...current, [index]: event.target.value }))}
                    placeholder="Write your answer or working here..."
                    rows={lesson.mode === "essay" ? 7 : 4}
                    className="text-sm"
                  />
                  <Button size="sm" variant="outline" disabled={!(practiceResponses[index] || "").trim() || !!checkingPractice[index]} onClick={() => void handleCheckPractice(index)}>
                    {checkingPractice[index] ? "Checking your work..." : "Check my answer"}
                  </Button>
                  {!!practiceFeedback[index] && <div className="rounded-lg bg-muted/60 p-3 text-sm leading-relaxed whitespace-pre-wrap"><p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-muted-foreground">Instructor feedback</p>{practiceFeedback[index]}</div>}
                </div>
              ))}
            </div>
          )}
          {lesson.practicalPrompt && stageIndex === lesson.stages.length - 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 dark:border-indigo-900 dark:bg-indigo-950/20">
              <div><p className="text-sm font-bold">Continue with a visual practical</p><p className="text-xs text-muted-foreground">Open the existing Adesua Practical Studio with this lesson's drawing or simulation task.</p></div>
              <Button size="sm" onClick={() => navigate(`/dashboard/adesua-studio?${new URLSearchParams({ prompt: lesson.practicalPrompt || "", module: "universal" }).toString()}`)}><ExternalLink className="mr-1.5 h-3.5 w-3.5"/>Open Practical Studio</Button>
            </div>
          )}
          {stageIndex === lesson.stages.length - 1 && (
            <div className="border-t pt-4">
              <h3 className="text-sm font-bold">Lesson summary</h3>
              <p className="mt-2 text-sm leading-relaxed">{lesson.finalSummary}</p>
            </div>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2 text-sm"><MessageCircle className="h-4 w-4 text-purple-600"/>Ask about this lesson</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {messages.length > 0 && <div className="max-h-72 space-y-2 overflow-y-auto">{messages.map((item, index) => <div key={index} className={`rounded-lg p-3 text-sm whitespace-pre-wrap ${item.role === "user" ? "ml-8 bg-purple-50 dark:bg-purple-950/30" : "mr-8 bg-muted"}`}><div className="mb-1 text-[10px] font-bold uppercase text-muted-foreground">{item.role === "user" ? "You" : "Adesua instructor"}</div>{item.content}</div>)}</div>}
          <form onSubmit={(event) => { event.preventDefault(); void handleAsk(); }} className="flex gap-2">
            <Input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask why, request another example, or clarify a step..." disabled={asking}/>
            <Button type="submit" disabled={!question.trim() || asking} size="icon" aria-label="Send lesson question"><Send className="h-4 w-4"/></Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
