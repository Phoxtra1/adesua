import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { useEntitlement } from "@/hooks/useEntitlement";
import { CODE_PRACTICE_CATALOG, type Technology, type PracticeLesson } from "@/lib/codePracticeData";
import { useCodePractice } from "@/lib/codePracticeStore";
import { executeCode, type ExecutionResult } from "@/lib/codeExecutionEngine";
import { LanguageSelector } from "@/components/code-practice/LanguageSelector";
import { CodeCampRoadmap } from "@/components/code-practice/CodeCampRoadmap";
import { CodeEditor } from "@/components/code-practice/CodeEditor";
import { OutputPanel } from "@/components/code-practice/OutputPanel";
import { LessonPanel } from "@/components/code-practice/LessonPanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Play, Lock, Compass, LayoutGrid } from "lucide-react";
import { toast } from "sonner";

export default function CodePracticePage() {
  const navigate = useNavigate();
  const params = useParams();
  const { hasAccess, ready: planReady } = useEntitlement();

  const activeTechId = useCodePractice((s) => s.activeTechId);
  const activeLessonId = useCodePractice((s) => s.activeLessonId);
  const activeStep = useCodePractice((s) => s.activeStep);
  const userCodeMap = useCodePractice((s) => s.userCode);
  const completedChallenges = useCodePractice((s) => s.completedChallenges);

  const setActiveTech = useCodePractice((s) => s.setActiveTech);
  const setActiveLesson = useCodePractice((s) => s.setActiveLesson);
  const setActiveStep = useCodePractice((s) => s.setActiveStep);
  const setCode = useCodePractice((s) => s.setCode);
  const resetCode = useCodePractice((s) => s.resetCode);
  const completeChallenge = useCodePractice((s) => s.completeChallenge);

  const [viewMode, setViewMode] = useState<"catalog" | "roadmap" | "workspace">("catalog");
  const [isRunning, setIsRunning] = useState(false);
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);

  // Mobile Workspace Tab ("learn" | "code" | "result")
  const [mobileTab, setMobileTab] = useState<"learn" | "code" | "result">("learn");

  // Sync route params if present
  useEffect(() => {
    if (params.lang) {
      const match = CODE_PRACTICE_CATALOG.find((t) => t.id === params.lang);
      if (match) {
        setActiveTech(match.id);
        setViewMode("roadmap");
      }
    }
  }, [params.lang]);

  const currentTech = CODE_PRACTICE_CATALOG.find((t) => t.id === activeTechId) || CODE_PRACTICE_CATALOG[0];
  const currentLesson =
    currentTech.lessons.find((l) => l.id === activeLessonId) || currentTech.lessons[0];

  const currentCode =
    userCodeMap[currentLesson.id] !== undefined
      ? userCodeMap[currentLesson.id]
      : currentLesson.steps.starterCode;

  // Real safe execution handler
  const handleRunCode = async () => {
    setIsRunning(true);
    try {
      const res = await executeCode(currentTech.id, currentCode);
      setExecutionResult(res);
      if (res.success) {
        toast.success("Code executed successfully!");
      } else {
        toast.error("Execution returned an error. Check the output panel.");
      }
    } catch (e: any) {
      toast.error("Execution failed: " + (e?.message || "Unknown error"));
    } finally {
      setIsRunning(false);
      // On mobile, switch to result tab automatically after running
      setMobileTab("result");
    }
  };

  // Validate challenge solution
  const handleValidateChallenge = async () => {
    setIsRunning(true);
    try {
      const res = await executeCode(currentTech.id, currentCode);
      setExecutionResult(res);

      const expected = currentLesson.steps.expectedOutput;
      const regexStr = currentLesson.steps.validationRegex;

      let passed = false;
      if (regexStr) {
        const re = new RegExp(regexStr, "i");
        passed = re.test(res.stdout) || re.test(currentCode);
      } else if (expected) {
        passed = res.stdout.toLowerCase().includes(expected.toLowerCase());
      } else {
        passed = res.success && res.stdout.trim().length > 0;
      }

      if (passed) {
        completeChallenge(currentLesson.id);
        toast.success("🎉 Challenge Passed! Excellent work.");
      } else {
        toast.error("Challenge not passed yet. Modify your code and try again.");
      }
    } catch {
      toast.error("Failed to evaluate challenge.");
    } finally {
      setIsRunning(false);
      setMobileTab("result");
    }
  };

  // Enforce Access Control check
  if (planReady && !hasAccess("basic")) {
    return (
      <UserLayout activeKey="library">
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center max-w-md mx-auto space-y-4">
          <div className="h-16 w-16 rounded-full bg-purple-100 text-[#5B3E96] flex items-center justify-center">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-slate-900">Adesua Code Practice</h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Code Practice is an exclusive feature included in the <strong className="text-[#5B3E96]">Basic Plan</strong>. Upgrade your subscription to access practical programming environments.
          </p>
          <Button
            className="action-bg w-full font-bold text-sm py-5"
            onClick={() => navigate("/dashboard/subscription")}
          >
            Upgrade to Basic Plan
          </Button>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout activeKey="library">
      {viewMode === "catalog" ? (
        <div className="space-y-6">
          <LanguageSelector
            onSelectTechnology={(techId) => {
              setActiveTech(techId);
              setViewMode("roadmap");
            }}
          />
        </div>
      ) : viewMode === "roadmap" ? (
        <CodeCampRoadmap
          technology={currentTech}
          onSelectLesson={(lessonId) => {
            setActiveLesson(lessonId);
            setViewMode("workspace");
          }}
          onBackToCatalog={() => setViewMode("catalog")}
          onOpenWorkspace={() => setViewMode("workspace")}
        />
      ) : (
        <div className="space-y-4 min-h-[85vh] flex flex-col">
          {/* Header Navigation & Lesson Selection */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-2xl border shadow-xs">
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("catalog")}
                className="h-8 px-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                <LayoutGrid className="h-3.5 w-3.5 mr-1 text-slate-500" /> Catalog
              </Button>
              <div className="h-4 w-px bg-slate-200" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("roadmap")}
                className="h-8 px-2 text-xs font-semibold text-[#5B3E96] hover:bg-purple-50"
              >
                <Compass className="h-3.5 w-3.5 mr-1" /> Track Roadmap
              </Button>
              <div className="h-4 w-px bg-slate-200" />
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-sm text-slate-900">{currentTech.name}</span>
                <Badge variant="outline" className="text-[10px]">
                  {currentTech.badge}
                </Badge>
              </div>
            </div>

            {/* Lesson Picker Dropdown */}
            <div className="flex items-center gap-2">
              <select
                value={currentLesson.id}
                onChange={(e) => setActiveLesson(e.target.value)}
                className="h-8 rounded-lg border bg-background px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#5B3E96]"
              >
                {currentTech.lessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.lessonTitle}
                  </option>
                ))}
              </select>

              <Button
                className="action-bg h-8 text-xs font-bold gap-1.5 px-4 shadow-sm"
                onClick={handleRunCode}
                disabled={isRunning}
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Run Code
              </Button>
            </div>
          </div>

          {/* MOBILE TABS SWITCHER (Visible only on mobile devices) */}
          <div className="flex md:hidden rounded-xl border bg-slate-200/60 p-1 text-xs font-semibold">
            <button
              onClick={() => setMobileTab("learn")}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === "learn" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600"
              }`}
            >
              📖 Learn
            </button>
            <button
              onClick={() => setMobileTab("code")}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === "code" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-[#5B3E96]"
              }`}
            >
              💻 Code
            </button>
            <button
              onClick={() => setMobileTab("result")}
              className={`flex-1 py-2 text-center rounded-lg transition-all ${
                mobileTab === "result" ? "bg-white text-[#5B3E96] shadow-xs font-bold" : "text-slate-600"
              }`}
            >
              ⚡ Result
            </button>
          </div>

          {/* DESKTOP 3-COLUMN WORKSPACE: Learn | Code | Result */}
          <div className="flex-1 grid gap-4 grid-cols-1 md:grid-cols-12 min-h-[600px]">
            {/* COLUMN 1: LEARN & STEPS (Desktop always visible, Mobile tab controlled) */}
            <div
              className={`md:col-span-4 flex flex-col ${
                mobileTab === "learn" ? "block" : "hidden md:flex"
              }`}
            >
              <LessonPanel
                lesson={currentLesson}
                allLessons={currentTech.lessons}
                onSelectLesson={setActiveLesson}
                activeStep={activeStep}
                onStepChange={setActiveStep}
                onApplyCode={(c) => setCode(currentLesson.id, c)}
                onValidateChallenge={handleValidateChallenge}
                challengePassed={completedChallenges.includes(currentLesson.id)}
                onRunCode={handleRunCode}
              />
            </div>

            {/* COLUMN 2: CODE EDITOR (Desktop always visible, Mobile tab controlled) */}
            <div
              className={`md:col-span-4 flex flex-col min-h-[400px] ${
                mobileTab === "code" ? "block" : "hidden md:flex"
              }`}
            >
              <CodeEditor
                code={currentCode}
                onChange={(c) => setCode(currentLesson.id, c)}
                onReset={() => resetCode(currentLesson.id, currentLesson.steps.starterCode)}
                language={currentTech.name.toLowerCase()}
              />
            </div>

            {/* COLUMN 3: OUTPUT / RESULT (Desktop always visible, Mobile tab controlled) */}
            <div
              className={`md:col-span-4 flex flex-col min-h-[350px] ${
                mobileTab === "result" ? "block" : "hidden md:flex"
              }`}
            >
              <OutputPanel
                technologyId={currentTech.id}
                result={executionResult}
                isRunning={isRunning}
                onClear={() => setExecutionResult(null)}
                code={currentCode}
              />
            </div>
          </div>
        </div>
      )}
    </UserLayout>
  );
}
