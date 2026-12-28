import { useState } from "react";
import { type PracticeLesson } from "@/lib/codePracticeData";
import { FormattedLessonText } from "./FormattedLessonText";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BookOpen,
  Code2,
  Brain,
  Play,
  Trophy,
  Hammer,
  CheckCircle,
  HelpCircle,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import { toast } from "sonner";

interface LessonPanelProps {
  lesson: PracticeLesson;
  allLessons?: PracticeLesson[];
  onSelectLesson?: (lessonId: string) => void;
  activeStep: "learn" | "try" | "challenge" | "build";
  onStepChange: (step: "learn" | "try" | "challenge" | "build") => void;
  onApplyCode: (code: string) => void;
  onValidateChallenge: () => void;
  challengePassed: boolean;
  onRunCode: () => void;
}

export function LessonPanel({
  lesson,
  allLessons = [],
  onSelectLesson,
  activeStep,
  onStepChange,
  onApplyCode,
  onValidateChallenge,
  challengePassed,
  onRunCode,
}: LessonPanelProps) {
  const [showHint, setShowHint] = useState(false);
  const [copiedExample, setCopiedExample] = useState(false);

  const { steps, miniProject } = lesson;

  const handleCopyExample = () => {
    onApplyCode(steps.codeExample);
    setCopiedExample(true);
    toast.success("Example code loaded into editor!");
    setTimeout(() => setCopiedExample(false), 2000);
  };

  return (
    <div className="flex flex-col h-full rounded-2xl border bg-card shadow-sm overflow-hidden">
      {/* Header Info */}
      <div className="border-b p-4 bg-purple-50/50 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96]">
            {lesson.moduleTitle}
          </span>
          <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px] font-bold">
            {lesson.lessonTitle}
          </Badge>
        </div>
        <h2 className="font-serif text-lg font-bold text-slate-900 line-clamp-1">{steps.title}</h2>
        <FormattedLessonText className="text-xs text-muted-foreground line-clamp-2">{lesson.description}</FormattedLessonText>

        {/* Multi-Example Tab Bar */}
        {allLessons.length > 1 && onSelectLesson && (
          <div className="pt-2 flex items-center gap-1.5 overflow-x-auto scrollbar-none border-t border-purple-200/50">
            <span className="text-[10px] font-bold text-[#5B3E96] shrink-0 uppercase tracking-wider">Examples:</span>
            {allLessons.map((l, idx) => (
              <button
                key={l.id}
                onClick={() => onSelectLesson(l.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 ${
                  l.id === lesson.id
                    ? "bg-[#5B3E96] text-white shadow-xs"
                    : "bg-white text-slate-700 hover:bg-purple-100/70 border border-slate-200"
                }`}
              >
                Ex {idx + 1}: {l.lessonTitle}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Progression Steps Navigation Bar */}
      <div className="flex border-b bg-slate-100/70 p-1 text-xs font-semibold overflow-x-auto custom-scrollbar">
        <button
          onClick={() => onStepChange("learn")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${
            activeStep === "learn" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Learn
        </button>

        <button
          onClick={() => onStepChange("try")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${
            activeStep === "try" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Try & Run
        </button>

        <button
          onClick={() => onStepChange("challenge")}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all whitespace-nowrap relative ${
            activeStep === "challenge" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          Challenge
          {challengePassed && (
            <CheckCircle className="h-3 w-3 text-emerald-600 ml-1 fill-emerald-100" />
          )}
        </button>

        {miniProject && (
          <button
            onClick={() => onStepChange("build")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all whitespace-nowrap ${
              activeStep === "build" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Hammer className="h-3.5 w-3.5 text-purple-600" />
            Build
          </button>
        )}
      </div>

      {/* Main Lesson Content Body */}
      <div className="flex-1 p-5 overflow-y-auto custom-scrollbar space-y-5 text-sm">
        {/* STEP 1: LEARN & EXAMPLE & UNDERSTAND */}
        {activeStep === "learn" && (
          <div className="space-y-5">
            {/* Learn Explanation */}
            <div className="rounded-xl border border-purple-100 bg-purple-50/30 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5B3E96]">
                <BookOpen className="h-4 w-4" />
                <span>Concept Overview</span>
              </div>
              <FormattedLessonText className="text-slate-700 leading-relaxed text-xs space-y-1.5">{steps.learnText}</FormattedLessonText>
            </div>

            {/* Example Snippet */}
            <div className="rounded-xl border bg-slate-900 text-slate-100 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Working Example</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyExample}
                  className="h-6 px-2 text-[10px] font-semibold text-purple-300 hover:text-white hover:bg-slate-800"
                >
                  {copiedExample ? <Check className="h-3 w-3 mr-1 text-emerald-400" /> : <Copy className="h-3 w-3 mr-1" />}
                  {copiedExample ? "Loaded to Editor" : "Load in Editor"}
                </Button>
              </div>
              <pre className="font-mono text-xs text-emerald-400 p-2.5 rounded-lg bg-slate-950/80 overflow-x-auto">
                {steps.codeExample}
              </pre>
            </div>

            {/* Understand Takeaways */}
            <div className="rounded-xl border bg-slate-50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <Brain className="h-4 w-4 text-[#5B3E96]" />
                <span>Understand: Key Takeaways</span>
              </div>
              <FormattedLessonText className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
                {steps.understandText}
              </FormattedLessonText>
            </div>

            <Button
              className="action-bg w-full font-bold text-xs gap-2"
              onClick={() => {
                onApplyCode(steps.starterCode);
                onStepChange("try");
              }}
            >
              Start Practice Activity <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {/* STEP 2: TRY & RUN */}
        {activeStep === "try" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
                <Code2 className="h-4 w-4 text-blue-600" />
                <span>Practice Activity Instruction</span>
              </div>
              <p className="text-xs text-blue-950 leading-relaxed">Edit the starter code, then select Run to see the result.</p>
            </div>

            <div className="p-4 rounded-xl border bg-slate-50 space-y-3">
              <span className="text-xs font-semibold text-slate-700 block">Actions:</span>
              <div className="flex flex-col gap-2">
                <Button className="action-bg w-full font-bold text-xs gap-2" onClick={onRunCode}>
                  <Play className="h-3.5 w-3.5 fill-current" /> Run & Execute Code
                </Button>

                <Button
                  variant="outline"
                  className="w-full text-xs font-semibold border-amber-200 text-amber-800 hover:bg-amber-50"
                  onClick={() => onApplyCode(steps.starterCode)}
                >
                  Reset to Starter Code
                </Button>
              </div>
            </div>

            <Button
              variant="secondary"
              className="w-full font-bold text-xs gap-2"
              onClick={() => onStepChange("challenge")}
            >
              Continue to Challenge <Trophy className="h-3.5 w-3.5 text-amber-600" />
            </Button>
          </div>
        )}

        {/* STEP 3: CHALLENGE */}
        {activeStep === "challenge" && (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <Trophy className="h-4 w-4 text-amber-600" />
                  <span>Practical Coding Challenge</span>
                </div>
                {challengePassed && (
                  <Badge className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] font-bold">
                    Completed ✨
                  </Badge>
                )}
              </div>
              <FormattedLessonText className="text-xs text-amber-950 font-medium leading-relaxed">{steps.challengeInstruction}</FormattedLessonText>
            </div>

            <div className="flex justify-between items-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHint(!showHint)}
                className="text-xs text-amber-800 hover:text-amber-900 flex items-center gap-1.5 p-0 h-auto"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                {showHint ? "Hide Hint" : "Need a Hint?"}
              </Button>
            </div>

            {showHint && (
              <div className="rounded-lg border border-amber-300/80 bg-amber-100/60 p-3 text-xs text-amber-900 leading-relaxed font-sans">
                <p className="mb-1 font-semibold">Hint</p>
                <FormattedLessonText>{steps.challengeHint}</FormattedLessonText>
              </div>
            )}

            <div className="space-y-2 pt-2">
              <Button className="action-bg w-full font-bold text-xs gap-2" onClick={onRunCode}>
                <Play className="h-3.5 w-3.5 fill-current" /> 1. Run Code Output
              </Button>

              <Button
                variant="outline"
                className="w-full font-bold text-xs border-purple-300 text-[#5B3E96] hover:bg-purple-50 gap-2"
                onClick={onValidateChallenge}
              >
                <Sparkles className="h-3.5 w-3.5 text-purple-600" /> 2. Validate Challenge Solution
              </Button>
            </div>

            {miniProject && (
              <Button
                variant="secondary"
                className="w-full font-bold text-xs gap-2 mt-4"
                onClick={() => onStepChange("build")}
              >
                Proceed to Mini-Project <Hammer className="h-3.5 w-3.5 text-purple-600" />
              </Button>
            )}
          </div>
        )}

        {/* STEP 4: BUILD (MINI-PROJECT) */}
        {activeStep === "build" && miniProject && (
          <div className="space-y-4">
            <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5B3E96]">
                <Hammer className="h-4 w-4" />
                <span>{miniProject.title}</span>
              </div>
              <FormattedLessonText className="text-xs text-slate-700 leading-relaxed">{miniProject.description}</FormattedLessonText>
            </div>

            <div className="rounded-xl border bg-slate-50 p-4 space-y-2">
              <span className="text-xs font-bold text-slate-800 block">Project Starter Code</span>
              <p className="text-xs text-slate-600">
                Click below to load the mini-project starter code directly into your editor environment.
              </p>
              <Button
                className="action-bg w-full font-bold text-xs gap-2 mt-2"
                onClick={() => onApplyCode(miniProject.starterCode)}
              >
                Load Project Starter Code <Code2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
