import { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { UserLayout } from "./UserLayout";
import { useEntitlement } from "@/hooks/useEntitlement";
import { CODE_PRACTICE_CATALOG, type Technology, type PracticeLesson } from "@/lib/codePracticeData";
import { useCodePractice } from "@/lib/codePracticeStore";
import { LanguageSelector } from "@/components/code-practice/LanguageSelector";
import { CodeCampRoadmap } from "@/components/code-practice/CodeCampRoadmap";
import { CodeEditor } from "@/components/code-practice/CodeEditor";
import { OutputPanel } from "@/components/code-practice/OutputPanel";
import { FormattedLessonText } from "@/components/code-practice/FormattedLessonText";
import { executeCode, type ExecutionResult } from "@/lib/codeExecutionEngine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Lock,
  Loader2,
  Compass,
  LayoutGrid,
  Terminal,
  Sparkles,
  Copy,
  Check,
  CheckCircle2,
  FileCode,
  Code2,
  Cpu,
  Layers,
  AlertTriangle,
  Lightbulb,
  Search,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Play,
  RotateCcw,
  Eye,
} from "lucide-react";
import { toast } from "sonner";

function getEditorSource(technologyId: string, source: string): string {
  if (technologyId === "css") {
    const styleBlock = source.match(/<style[^>]*>([\s\S]*?)<\/style>/i);
    return styleBlock?.[1]?.trim() || source.trim();
  }
  return source;
}

function getCssPreviewHtml(source: string): string {
  const withoutStyle = source.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "");
  const body = withoutStyle.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (body?.[1]) return body[1].trim();
  return withoutStyle
    .replace(/<!doctype[^>]*>/gi, "")
    .replace(/<\/?(?:html|head|body)[^>]*>/gi, "")
    .trim();
}

export default function CodePracticePage() {
  const navigate = useNavigate();
  const params = useParams();
  const { hasAccess, ready: planReady } = useEntitlement();

  const activeTechId = useCodePractice((s) => s.activeTechId);
  const activeLessonId = useCodePractice((s) => s.activeLessonId);
  const userCode = useCodePractice((s) => s.userCode);
  const saveLessonCode = useCodePractice((s) => s.setCode);
  const resetLessonCode = useCodePractice((s) => s.resetCode);
  const setActiveTech = useCodePractice((s) => s.setActiveTech);
  const setActiveLesson = useCodePractice((s) => s.setActiveLesson);

  const [viewMode, setViewMode] = useState<"catalog" | "roadmap" | "study">("catalog");
  const [copiedCode, setCopiedCode] = useState(false);
  const [lessonSearchQuery, setLessonSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"theory" | "blueprint" | "applications" | "pitfalls" | "terminal">("theory");
  const [terminalView, setTerminalView] = useState<"code" | "preview">("code");
  const [executionResult, setExecutionResult] = useState<ExecutionResult | null>(null);
  const [isExecuting, setIsExecuting] = useState(false);

  // Sync route params if present
  useEffect(() => {
    if (params.lang) {
      const match = CODE_PRACTICE_CATALOG.find((t) => t.id === params.lang);
      if (match) {
        setActiveTech(match.id);
        setViewMode("study");
      }
    }
  }, [params.lang, setActiveTech]);

  const currentTech = useMemo(
    () => CODE_PRACTICE_CATALOG.find((t) => t.id === activeTechId) || CODE_PRACTICE_CATALOG[0],
    [activeTechId]
  );

  const currentLesson = useMemo(
    () => currentTech.lessons.find((l) => l.id === activeLessonId) || currentTech.lessons[0],
    [currentTech, activeLessonId]
  );

  const filteredLessons = useMemo(() => {
    if (!lessonSearchQuery.trim()) return currentTech.lessons;
    const q = lessonSearchQuery.toLowerCase();
    return currentTech.lessons.filter(
      (l) =>
        l.lessonTitle.toLowerCase().includes(q) ||
        l.moduleTitle.toLowerCase().includes(q) ||
        l.description.toLowerCase().includes(q) ||
        l.steps.title.toLowerCase().includes(q)
    );
  }, [currentTech.lessons, lessonSearchQuery]);

  const starterCode = useMemo(
    () => getEditorSource(currentTech.id, currentLesson.steps.starterCode || currentLesson.steps.codeExample),
    [currentTech.id, currentLesson]
  );
  const currentCode = getEditorSource(currentTech.id, userCode[currentLesson.id] ?? starterCode);

  useEffect(() => {
    setExecutionResult(null);
    setIsExecuting(false);
  }, [currentTech.id, currentLesson.id]);

  const handleRunPracticeCode = async () => {
    if (isExecuting) return;
    setIsExecuting(true);
    setExecutionResult(null);
    try {
      // JavaScript web projects run inside the isolated visual preview frame,
      // where DOM, canvas, events, and animations are available.
      if (currentTech.id === "javascript") {
        setExecutionResult({
          success: true,
          stdout: "",
          stderr: "",
          executionTimeMs: 0,
        });
      } else {
        const output = await executeCode(currentTech.id, currentCode);
        setExecutionResult(output);
      }
    } catch (error) {
      setExecutionResult({
        success: false,
        stdout: "",
        stderr: error instanceof Error ? error.message : "The code could not be executed.",
        executionTimeMs: 0,
        errorHint: "Check the code and try again. Make sure the selected language matches the sample.",
      });
    } finally {
      setIsExecuting(false);
      setTerminalView("preview");
    }
  };

  const currentIndex = currentTech.lessons.findIndex((l) => l.id === currentLesson.id);
  const prevLesson = currentIndex > 0 ? currentTech.lessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < currentTech.lessons.length - 1 ? currentTech.lessons[currentIndex + 1] : null;

  const handleCopyCode = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    toast.success("Code blueprint copied to clipboard!");
    setTimeout(() => setCopiedCode(false), 2000);
  };

  // Do not render paid content while the subscription is still being verified.
  if (!planReady) {
    return (
      <UserLayout activeKey="code-practice">
        <div className="flex min-h-[60vh] items-center justify-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Verifying your Growth subscription…
        </div>
      </UserLayout>
    );
  }

  // Enforce Access Control check
  if (!hasAccess("growth")) {
    return (
      <UserLayout activeKey="code-practice">
        <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center max-w-md mx-auto space-y-4">
          <div className="h-16 w-16 rounded-full bg-purple-100 text-[#5B3E96] flex items-center justify-center shadow-xs">
            <Lock className="h-8 w-8" />
          </div>
          <h1 className="text-2xl font-bold font-serif text-slate-900">
            Code Practice
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Code Practice is a Growth feature with guided programming lessons, practical coding exercises and a hands-on workspace across supported languages. Upgrade to the{" "}
            <strong className="text-[#5B3E96]">Growth Plan</strong> to unlock the full Code Practice experience.
          </p>
          <Button
            className="action-bg w-full font-bold text-sm py-5 shadow-sm"
            onClick={() => navigate("/dashboard/subscription")}
          >
            Upgrade to Growth Plan
          </Button>
        </div>
      </UserLayout>
    );
  }

  return (
    <UserLayout activeKey="code-practice">
      {viewMode === "catalog" ? (
        <div className="space-y-6">
          <LanguageSelector
            onSelectTechnology={(techId) => {
              setActiveTech(techId);
              setViewMode("study");
            }}
          />
        </div>
      ) : viewMode === "roadmap" ? (
        <CodeCampRoadmap
          technology={currentTech}
          onSelectLesson={(lessonId) => {
            setActiveLesson(lessonId);
            setViewMode("study");
          }}
          onBackToCatalog={() => setViewMode("catalog")}
          onOpenWorkspace={() => setViewMode("study")}
        />
      ) : (
        /* KNOWLEDGE BASE & CODE THEORY STUDY ENVIRONMENT (NO CODING TERMINALS) */
        <div className="space-y-5 min-h-[85vh] flex flex-col pb-12">
          {/* Top Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-4 rounded-2xl border shadow-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("catalog")}
                className="h-8 px-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg"
              >
                <LayoutGrid className="h-3.5 w-3.5 mr-1 text-slate-500" /> Catalog
              </Button>
              <div className="h-4 w-px bg-slate-200" />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode("roadmap")}
                className="h-8 px-2.5 text-xs font-semibold text-[#5B3E96] hover:bg-purple-50 rounded-lg"
              >
                <Compass className="h-3.5 w-3.5 mr-1" /> Track Roadmap
              </Button>
              <div className="h-4 w-px bg-slate-200" />
              <div className="flex items-center gap-2">
                <span className="font-serif font-bold text-sm text-slate-900">{currentTech.name}</span>
                <Badge variant="outline" className="text-[10px] font-semibold">
                  {currentTech.badge}
                </Badge>
                <Badge className="bg-purple-100 text-[#5B3E96] border-0 text-[10px] font-semibold">
                  {currentTech.lessons.length} Modules
                </Badge>
              </div>
            </div>

          </div>

          {/* 2-Column Responsive Layout: Lesson Navigator + Rich Educational Content */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
            {/* LEFT COLUMN: MODULE & LESSON CURRICULUM NAVIGATOR */}
            <div className="lg:col-span-4 flex flex-col gap-3">
              <div className="bg-card rounded-2xl border p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold text-slate-900 flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[#5B3E96]" />
                    Curriculum Modules
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {currentIndex + 1} of {currentTech.lessons.length}
                  </span>
                </div>

                {/* Lesson Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={lessonSearchQuery}
                    onChange={(e) => setLessonSearchQuery(e.target.value)}
                    placeholder="Search topics, syntax, or concepts..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#5B3E96]"
                  />
                </div>

                {/* Lesson Items */}
                <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
                  {filteredLessons.map((l, idx) => {
                    const isSelected = l.id === currentLesson.id;
                    return (
                      <button
                        key={l.id}
                        onClick={() => setActiveLesson(l.id)}
                        className={`w-full text-left p-3 rounded-xl transition-all border ${
                          isSelected
                            ? "bg-purple-50/80 border-[#5B3E96]/40 text-[#5B3E96] shadow-xs font-semibold"
                            : "bg-white border-transparent hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            {l.moduleTitle}
                          </span>
                          {isSelected && (
                            <Badge className="bg-[#5B3E96] text-white text-[9px] px-1.5 py-0 border-0">
                              Active
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-900 line-clamp-1">
                          {l.lessonTitle}
                        </div>
                        <FormattedLessonText className="mt-0.5 text-[11px] text-slate-500 line-clamp-2">{l.description}</FormattedLessonText>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Language Architecture Fact Card */}
              <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-purple-400" />
                  <h4 className="font-serif text-xs font-bold text-slate-100">
                    {currentTech.name} Technical Profile
                  </h4>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/50">
                    <span className="text-slate-400 block text-[10px]">Category</span>
                    <span className="font-semibold capitalize text-slate-200">
                      {currentTech.category.replace("_", " ")}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800/70 border border-slate-700/50">
                    <span className="text-slate-400 block text-[10px]">Level Target</span>
                    <span className="font-semibold text-slate-200">{currentTech.badge}</span>
                  </div>
                </div>
                <FormattedLessonText className="text-[11px] text-slate-300 leading-relaxed">{currentTech.description}</FormattedLessonText>
              </div>
            </div>

            {/* RIGHT COLUMN: RICH EDUCATIONAL CONTENT, THEORY & BLUEPRINTS (NO TERMINALS) */}
            <div className="lg:col-span-8 flex flex-col gap-4">
              {/* Lesson Title Banner */}
              <div className="bg-card rounded-2xl border p-5 shadow-xs space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#5B3E96]">
                    {currentLesson.moduleTitle}
                  </span>
                  <Badge variant="outline" className="text-xs font-semibold text-slate-600 bg-slate-50">
                    Theory & Practical Concept
                  </Badge>
                </div>
                <h2 className="text-xl sm:text-2xl font-bold font-serif text-slate-900">
                  {currentLesson.steps.title || currentLesson.lessonTitle}
                </h2>
                <FormattedLessonText className="text-xs sm:text-sm text-slate-600 leading-relaxed">{currentLesson.description}</FormattedLessonText>

                {/* Section Content Tabs */}
                <div className="flex border-t pt-3 gap-2 overflow-x-auto">
                  <button
                    onClick={() => setActiveTab("theory")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      activeTab === "theory"
                        ? "bg-[#5B3E96] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" /> 1. Theory & Core Concept
                  </button>
                  <button
                    onClick={() => setActiveTab("blueprint")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      activeTab === "blueprint"
                        ? "bg-[#5B3E96] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" /> 2. Annotated Code Blueprint
                  </button>
                  <button
                    onClick={() => setActiveTab("applications")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      activeTab === "applications"
                        ? "bg-[#5B3E96] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" /> 3. Real-World Applications
                  </button>
                  <button
                    onClick={() => setActiveTab("pitfalls")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      activeTab === "pitfalls"
                        ? "bg-[#5B3E96] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" /> 4. Best Practices & Pitfalls
                  </button>
                  <button
                    onClick={() => setActiveTab("terminal")}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                      activeTab === "terminal"
                        ? "bg-[#5B3E96] text-white shadow-xs"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    <Terminal className="h-3.5 w-3.5" /> 5. Practice Terminal
                  </button>
                </div>
              </div>

              {/* TAB 1: THEORY & CORE CONCEPTS */}
              {activeTab === "theory" && (
                <div className="bg-card rounded-2xl border p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-900 border-b pb-3">
                    <BookOpen className="h-5 w-5 text-[#5B3E96]" />
                    <h3 className="font-serif text-base font-bold">
                      Theoretical Foundations & Execution Model
                    </h3>
                  </div>

                  <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line space-y-3">
                    <FormattedLessonText className="space-y-2">{currentLesson.steps.learnText}</FormattedLessonText>
                  </div>

                  {/* Deep architectural callout */}
                  <div className="rounded-xl bg-purple-50/70 border border-purple-200/60 p-4 space-y-2">
                    <h4 className="text-xs font-bold text-[#5B3E96] flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5" /> Key Architectural Principles
                    </h4>
                    <FormattedLessonText className="text-xs text-slate-700 leading-relaxed space-y-1.5">
                      {currentLesson.steps.understandText}
                    </FormattedLessonText>
                  </div>
                </div>
              )}

              {/* TAB 2: ANNOTATED CODE BLUEPRINT */}
              {activeTab === "blueprint" && (
                <div className="bg-card rounded-2xl border p-6 shadow-xs space-y-4">
                  <div className="flex items-center justify-between border-b pb-3">
                    <div className="flex items-center gap-2 text-slate-900">
                      <Code2 className="h-5 w-5 text-[#5B3E96]" />
                      <h3 className="font-serif text-base font-bold">
                        Syntax Blueprint & Code Anatomy
                      </h3>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyCode(currentLesson.steps.codeExample)}
                      className="h-7 text-xs font-semibold gap-1.5"
                    >
                      {copiedCode ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedCode ? "Copied" : "Copy Code"}
                    </Button>
                  </div>

                  {/* Syntax Box */}
                  <div className="relative rounded-xl overflow-hidden border bg-slate-950 text-slate-100 font-mono text-xs shadow-inner">
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-900/90 border-b border-slate-800 text-[11px] text-slate-400">
                      <span>example.{currentTech.id === "python" ? "py" : currentTech.id === "javascript" ? "js" : currentTech.id === "typescript" ? "ts" : currentTech.id === "java" ? "java" : currentTech.id === "cpp" ? "cpp" : currentTech.id === "html" ? "html" : currentTech.id === "css" ? "css" : currentTech.id === "php" ? "php" : "txt"}</span>
                      <span className="uppercase text-[10px] font-bold text-purple-400">{currentTech.name}</span>
                    </div>
                    <pre className="p-4 overflow-x-auto leading-relaxed">
                      <code>{currentLesson.steps.codeExample}</code>
                    </pre>
                  </div>

                  <div className="rounded-xl bg-slate-50 border p-4 space-y-2">
                    <h4 className="text-xs font-bold text-slate-900">Structural Breakdown:</h4>
                    <FormattedLessonText className="text-xs text-slate-600 leading-relaxed space-y-1.5">
                      {currentLesson.steps.understandText}
                    </FormattedLessonText>
                  </div>
                </div>
              )}

              {/* TAB 3: REAL-WORLD APPLICATIONS */}
              {activeTab === "applications" && (
                <div className="bg-card rounded-2xl border p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-900 border-b pb-3">
                    <Layers className="h-5 w-5 text-[#5B3E96]" />
                    <h3 className="font-serif text-base font-bold">
                      Industry Applications & Enterprise Use Cases
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border p-4 bg-slate-50 space-y-2">
                      <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                        <Cpu className="h-4 w-4 text-[#5B3E96]" />
                        Production Deployment Context
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        In production environments, {currentTech.name} is leveraged by high-throughput systems, cloud microservices, and distributed applications to handle asynchronous workflows and scalable compute pipelines.
                      </p>
                    </div>

                    <div className="rounded-xl border p-4 bg-slate-50 space-y-2">
                      <h4 className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 text-[#5B3E96]" />
                        Maintainability & Clean Architecture
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Writing clean, predictable, and modular {currentTech.name} code ensures separation of concerns, testability, and deterministic state transitions across large engineering teams.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: BEST PRACTICES & PITFALLS */}
              {activeTab === "pitfalls" && (
                <div className="bg-card rounded-2xl border p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 text-slate-900 border-b pb-3">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    <h3 className="font-serif text-base font-bold">
                      Engineering Best Practices & Critical Pitfalls
                    </h3>
                  </div>

                  <div className="space-y-3">
                    <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-1.5">
                      <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                        Common Anti-Patterns to Avoid
                      </h4>
                      <p className="text-xs text-amber-800 leading-relaxed">
                        Avoid tight coupling, unhandled boundary cases, unvalidated input parsing, and implicit type coercion. Always prefer descriptive identifiers, explicit error handling, and robust logging.
                      </p>
                    </div>

                    <div className="rounded-xl border border-green-200 bg-green-50/60 p-4 space-y-1.5">
                      <h4 className="text-xs font-bold text-green-900 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                        Recommended Industry Patterns
                      </h4>
                      <p className="text-xs text-green-800 leading-relaxed">
                        Write unit tests for core logical branches, adhere to idiomatic style guides (e.g. PEP 8 for Python, ESLint/Prettier for JS/TS), and benchmark memory allocation when processing large datasets.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "terminal" && (
                <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 bg-[#111c31] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-emerald-400">
                        <Terminal className="h-4 w-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-bold text-white">Terminal</h3>
                        <p className="text-xs text-slate-400">{currentTech.name} · {currentLesson.lessonTitle}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex rounded-lg bg-slate-900 p-1">
                        <button type="button" onClick={() => setTerminalView("code")} className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${terminalView === "code" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}`}>
                          <Code2 className="mr-1.5 inline h-3.5 w-3.5" /> Code
                        </button>
                        <button type="button" onClick={() => setTerminalView("preview")} className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${terminalView === "preview" ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}`}>
                          <Eye className="mr-1.5 inline h-3.5 w-3.5" /> Preview
                        </button>
                      </div>
                      <Button variant="outline" size="sm" className="h-8 border-slate-600 bg-transparent text-xs text-slate-200 hover:bg-slate-800" onClick={() => { resetLessonCode(currentLesson.id, starterCode); setExecutionResult(null); setTerminalView("code"); }}>
                        <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset
                      </Button>
                      <Button size="sm" className="h-8 bg-emerald-600 text-white hover:bg-emerald-700 text-xs" onClick={handleRunPracticeCode} disabled={isExecuting || !currentCode.trim()}>
                        {isExecuting ? <><span className="mr-1.5 h-3 w-3 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Running</> : <><Play className="mr-1.5 h-3.5 w-3.5 fill-current" /> Run</>}
                      </Button>
                    </div>
                  </div>

                  <div className="h-[min(68vh,720px)] min-h-[520px] overflow-hidden bg-[#0F172A]">
                    {terminalView === "code" ? (
                      <div className="h-full min-w-0">
                        <CodeEditor
                          key={currentTech.id + "-" + currentLesson.id}
                          embedded
                          code={currentCode}
                          language={currentTech.name}
                          onChange={(nextCode) => { saveLessonCode(currentLesson.id, nextCode); setExecutionResult(null); }}
                          onReset={() => { resetLessonCode(currentLesson.id, starterCode); setExecutionResult(null); }}
                        />
                      </div>
                    ) : (
                      <div className="h-full min-w-0 bg-white">
                        <OutputPanel
                          key={currentTech.id + "-" + currentLesson.id + "-output"}
                          embedded
                          technologyId={currentTech.id}
                          result={executionResult}
                          isRunning={isExecuting}
                          onClear={() => setExecutionResult(null)}
                          code={currentCode}
                          previewHtml={currentTech.id === "css" ? getCssPreviewHtml(currentLesson.steps.starterCode) : undefined}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bottom Pagination & Navigation */}
              <div className="flex items-center justify-between gap-3 pt-2">
                {prevLesson ? (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveLesson(prevLesson.id)}
                    className="text-xs font-semibold gap-1.5 rounded-xl border-slate-300"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Previous: {prevLesson.lessonTitle}
                  </Button>
                ) : (
                  <div />
                )}

                {nextLesson && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setActiveLesson(nextLesson.id)}
                    className="text-xs font-semibold gap-1.5 rounded-xl border-slate-300"
                  >
                    Next: {nextLesson.lessonTitle} <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </UserLayout>
  );
}
