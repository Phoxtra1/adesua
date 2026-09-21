import React, { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { useArena } from "@/lib/arenaStore";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Swords,
  Trophy,
  Target,
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Brain,
  ShieldCheck,
  Medal,
  BookOpen,
  Briefcase,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";

export default function AdesuaArena() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sourceId = searchParams.get("sourceId") || searchParams.get("bookId") || undefined;

  const currentUser = useApp((s) => s.currentUser());
  const userName = currentUser?.name || "Scholar";

  const {
    currentSessionQuestions,
    currentQuestionIndex,
    userScore,
    totalAnswered,
    currentDifficulty,
    strengths,
    improvementAreas,
    earnedArenaBadges,
    initArenaSession,
    submitAnswer,
    nextQuestion,
    getPerformanceMetrics,
  } = useArena();

  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answeredState, setAnsweredState] = useState<{ isCorrect: boolean; explanation: string } | null>(null);
  const [sessionCompleted, setSessionCompleted] = useState(false);

  useEffect(() => {
    initArenaSession(sourceId);
  }, [sourceId, initArenaSession]);

  const currentQ = currentSessionQuestions[currentQuestionIndex];
  const metrics = getPerformanceMetrics();
  const isLastQuestion = currentQuestionIndex >= currentSessionQuestions.length - 1;

  const handleSelectOption = (index: number) => {
    if (answeredState) return; // Prevent double answer
    setSelectedAnswer(index);
    const result = submitAnswer(index);
    setAnsweredState(result);

    if (result.isCorrect) {
      toast.success("Correct Answer! +10 Arena Points");
    } else {
      toast.error("Incorrect Answer. Review explanation below.");
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      setSessionCompleted(true);
      toast.success("Arena Session Completed! Achievements updated.");
    } else {
      setSelectedAnswer(null);
      setAnsweredState(null);
      nextQuestion();
    }
  };

  const handleRestart = () => {
    setSelectedAnswer(null);
    setAnsweredState(null);
    setSessionCompleted(false);
    initArenaSession(sourceId);
  };

  return (
    <UserLayout activeKey="capacity">
      <div className="max-w-5xl mx-auto space-y-6 pb-12">
        {/* Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-5">
          <div>
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 rounded-2xl bg-[#5B3E96] text-white flex items-center justify-center shadow-md">
                <Swords className="h-5 w-5" />
              </div>
              <div>
                <h1 className="display text-2xl font-bold text-foreground">Adesua Arena</h1>
                <p className="text-xs text-muted-foreground">
                  Dynamic Career Development Challenges & Scenario Practice
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="outline" className="text-xs font-bold px-3 py-1.5 border-purple-200 bg-purple-50 text-[#5B3E96] flex items-center gap-1.5">
              <Target className="h-3.5 w-3.5" /> Difficulty: {currentDifficulty.toUpperCase()}
            </Badge>
            <Badge className="bg-[#5B3E96] text-white text-xs font-bold px-3 py-1.5 flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-300" /> Score: {userScore} pts
            </Badge>
          </div>
        </div>

        {/* Top Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="surface p-4 rounded-2xl border bg-card space-y-1">
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Overall Accuracy</span>
            <div className="text-xl font-bold text-foreground flex items-center gap-1.5">
              <TrendingUp className="h-4 w-4 text-emerald-600" /> {metrics.accuracy}%
            </div>
          </div>

          <div className="surface p-4 rounded-2xl border bg-card space-y-1">
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Total Questions</span>
            <div className="text-xl font-bold text-foreground">{metrics.totalAttempts}</div>
          </div>

          <div className="surface p-4 rounded-2xl border bg-card space-y-1">
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Key Strength</span>
            <div className="text-xs font-bold text-[#5B3E96] truncate">{strengths[0] || "General Knowledge"}</div>
          </div>

          <div className="surface p-4 rounded-2xl border bg-card space-y-1">
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Development Area</span>
            <div className="text-xs font-bold text-amber-700 truncate">{improvementAreas[0] || "Diagnostic Clues"}</div>
          </div>
        </div>

        {/* Main Arena Content Container */}
        {sessionCompleted ? (
          <div className="surface p-8 rounded-3xl border bg-card text-center space-y-6">
            <div className="h-16 w-16 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <Trophy className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-serif font-bold text-foreground">Arena Round Completed!</h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Great effort, {userName}! Your performance metrics and achievements have been logged into your Career Development Portfolio.
              </p>
            </div>

            <div className="p-6 bg-slate-50 dark:bg-slate-900 rounded-2xl border max-w-lg mx-auto space-y-4 text-left">
              <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#5B3E96]" /> Arena Diagnostic Summary
              </h3>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Session Score:</span>
                  <span className="font-bold text-[#5B3E96] text-sm">{userScore} Points</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Historical Accuracy:</span>
                  <span className="font-bold text-emerald-600 text-sm">{metrics.accuracy}%</span>
                </div>
              </div>

              <div className="pt-2 border-t text-xs space-y-2">
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200">Demonstrated Strengths:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {strengths.map((s, i) => (
                      <Badge key={i} className="bg-emerald-50 text-emerald-800 border-emerald-200 text-[10px]">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Recommended Focus Areas:</span>
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {improvementAreas.map((ia, i) => (
                      <Badge key={i} variant="outline" className="border-amber-300 text-amber-900 bg-amber-50 text-[10px]">
                        {ia}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <Button onClick={handleRestart} className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs px-6 py-2.5 rounded-xl">
                <RotateCcw className="h-4 w-4 mr-2" /> Start Next Arena Round
              </Button>
              <Button variant="outline" onClick={() => navigate("/portfolio")} className="text-xs font-bold px-6 py-2.5 rounded-xl">
                View in Portfolio <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        ) : currentQ ? (
          <div className="surface p-6 sm:p-8 rounded-3xl border bg-card space-y-6 shadow-sm">
            {/* Question Header & Progress */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[#5B3E96]" /> Source: {currentQ.sourceTitle} ({currentQ.category})
                </span>
                <span>Question {currentQuestionIndex + 1} of {currentSessionQuestions.length}</span>
              </div>
              <Progress value={((currentQuestionIndex + 1) / currentSessionQuestions.length) * 100} className="h-2 bg-slate-100" />
            </div>

            {/* Scenario Box */}
            <div className="p-4 bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/50 rounded-2xl space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] dark:text-purple-300 block">
                Scenario Challenge
              </span>
              <p className="text-xs text-foreground font-medium leading-relaxed">
                {currentQ.scenario}
              </p>
            </div>

            {/* Question Text */}
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-bold text-foreground leading-snug">
                {currentQ.question}
              </h3>
            </div>

            {/* Options List */}
            <div className="space-y-3 pt-2">
              {currentQ.options.map((opt, idx) => {
                const isSelected = selectedAnswer === idx;
                const isCorrect = idx === currentQ.correctAnswerIndex;
                let btnStyle = "border-border hover:bg-muted text-foreground";

                if (answeredState) {
                  if (isCorrect) {
                    btnStyle = "border-emerald-500 bg-emerald-50 text-emerald-950 font-bold dark:bg-emerald-950/40 dark:text-emerald-200";
                  } else if (isSelected) {
                    btnStyle = "border-rose-500 bg-rose-50 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200";
                  } else {
                    btnStyle = "opacity-50 border-border";
                  }
                }

                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectOption(idx)}
                    disabled={!!answeredState}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3 text-xs ${btnStyle}`}
                  >
                    <span className="h-6 w-6 rounded-full border border-current flex items-center justify-center font-bold shrink-0 text-[11px]">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="flex-1 leading-snug pt-0.5">{opt}</span>
                    {answeredState && isCorrect && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />}
                    {answeredState && isSelected && !isCorrect && <XCircle className="h-5 w-5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Explanation & Feedback Box */}
            {answeredState && (
              <div className={`p-4 rounded-2xl border text-xs space-y-2 animate-in fade-in-50 ${
                answeredState.isCorrect ? "bg-emerald-50 border-emerald-200 text-emerald-950" : "bg-rose-50 border-rose-200 text-rose-950"
              }`}>
                <div className="flex items-center gap-2 font-bold">
                  {answeredState.isCorrect ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Correct Diagnostic Selection!
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-4 w-4 text-rose-600" /> Review Diagnostic Reasoning
                    </>
                  )}
                </div>
                <p className="leading-relaxed">{answeredState.explanation}</p>
                <div className="pt-2 flex justify-end">
                  <Button onClick={handleNext} className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-2 px-5 rounded-xl">
                    {isLastQuestion ? "Complete Arena Session" : "Next Question"} <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="surface p-10 text-center rounded-3xl border bg-card space-y-4">
            <HelpCircle className="h-10 w-10 text-muted-foreground mx-auto" />
            <p className="text-xs text-muted-foreground">No Arena questions available for this selection.</p>
            <Button onClick={() => initArenaSession()} className="bg-[#5B3E96] text-white text-xs font-bold">
              Load All Learning Content
            </Button>
          </div>
        )}
      </div>
    </UserLayout>
  );
}
