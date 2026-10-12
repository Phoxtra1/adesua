import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useExaminer, useOrgExaminations, useOrgMarkingItems, useOrgScripts } from "@/lib/examinerStore";
import { isPlatformTestMode } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Lock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Sparkles,
  Eye,
  AlertTriangle,
  FileCheck2,
  ScanLine,
  PlusCircle,
} from "lucide-react";

export default function MarkingEngine() {
  const navigate = useNavigate();
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const markingItems = useOrgMarkingItems();
  const scripts = useOrgScripts();
  const claimMarkingItem = useExaminer((s) => s.claimMarkingItem);
  const submitExaminerMark = useExaminer((s) => s.submitExaminerMark);
  const flagUnclearHandwriting = useExaminer((s) => s.flagUnclearHandwriting);
  const saveScriptAnnotations = useExaminer((s) => s.saveScriptAnnotations);

  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");
  const [selectedItemId, setSelectedItemId] = useState<string>(markingItems[0]?.id || "");

  React.useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];
  const examItems = markingItems.filter((m) => {
    if (m.examId !== activeExam?.id) return false;
    if (currentExaminer?.role === "examiner") {
      return !m.examinerId || m.examinerId === currentExaminer.examinerId || m.examinerId === currentExaminer.id;
    }
    return true;
  });

  React.useEffect(() => {
    if (examItems.length > 0 && (!selectedItemId || !examItems.some((i) => i.id === selectedItemId))) {
      setSelectedItemId(examItems[0].id);
    }
  }, [examItems, selectedItemId]);

  const activeItem = examItems.find((m) => m.id === selectedItemId) || examItems[0];
  const activeScript = scripts.find((s) => s.id === activeItem?.scriptId);
  // The marking queue references marking-scheme IDs. The fallback keeps old
  // marking queues readable until all pre-separation records have rolled over.
  const activeScheme = activeExam?.markingSchemes?.find((q) => q.id === activeItem?.questionId);
  const activeQuestion = activeScheme
    || activeExam?.questions.find((q) => q.id === activeItem?.questionId);
  // The scheme stays independent, but objective response capture is associated
  // with the printed paper's question ID. Match by question number/label.
  const activePaperQuestion = activeExam?.questions.find((question, index) =>
    String(question.questionNumber || index + 1) === String(activeScheme?.questionLabel || "")
  );
  // Do not treat the configured answer key as the candidate's detected response.
  // An unrecognised/uncaptured response must be reviewed rather than marked correct by default.
  const activeObjectiveAnswer = activeScript?.objectiveAnswers?.[
    activePaperQuestion?.id || activeQuestion?.id || ""
  ];

  // Form states for examiner override
  const [overrideMark, setOverrideMark] = useState<string>(
    activeItem?.examinerMark !== undefined
      ? String(activeItem.examinerMark)
      : String(activeItem?.dipaSuggestedMark ?? 8)
  );
  const [comments, setComments] = useState<string>(activeItem?.examinerComments || "");
  const [claimError, setClaimError] = useState<string | null>(null);
  const testMode = isPlatformTestMode();

  // Real Pen-Style Interactive Overlay Marking State
  const [activeTool, setActiveTool] = useState<
    "pen" | "tick" | "cross" | "circle" | "highlight" | "strikethrough" | "text" | "score_box" | "eraser"
  >("pen");
  const [annotations, setAnnotations] = useState<Record<number, any[]>>({});
  const [activePageNum, setActivePageNum] = useState<number>(1);
  const [pendingText, setPendingText] = useState<string>("");
  const [pendingScore, setPendingScore] = useState<string>("");
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPath, setCurrentPath] = useState<string>("");
  const scriptContainerRef = useRef<HTMLDivElement | null>(null);

  const handleClaim = async (itemId: string) => {
    setClaimError(null);
    const res = await claimMarkingItem(itemId);
    if (!res.success) {
      setClaimError(res.error || "Cannot lock marking item.");
    }
  };

  const handleSubmitMark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const numMark = Number(overrideMark);
    if (isNaN(numMark) || numMark < 0 || numMark > activeItem.maxMarks) {
      alert(`Mark must be a valid number between 0 and ${activeItem.maxMarks}.`);
      return;
    }

    try {
      await submitExaminerMark(activeItem.id, numMark, comments);
      alert(`Mark of ${numMark}/${activeItem.maxMarks} submitted successfully!`);
    } catch (error: any) {
      setClaimError(error?.message || "The mark could not be saved.");
    }
  };

  const handleFlagHandwriting = () => {
    if (!activeItem) return;
    const reason = prompt(
      "Describe handwriting issue for Results Release team review:",
      "Unclear Handwriting — Student writing is illegible on scanned script. Flagged for manual verification before results approval."
    );
    if (reason !== null) {
      void flagUnclearHandwriting(activeItem.id, reason)
        .then(() => alert("Script flagged as Unclear Handwriting! Sent to Results Release section for review."))
        .catch((error) => setClaimError(error?.message || "The handwriting flag could not be saved."));
    }
  };

  return (
    <ExaminerLayout
      title="Centralized Marking Engine"
      subtitle="Super intelligence scheme evaluation with mandatory examiner review and override authority"
    >
      {/* Exam Selector */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 text-left">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Active Examination Queue
          </span>
          <select
            value={selectedExamId}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="font-serif font-bold text-base bg-transparent text-slate-900 focus:outline-none cursor-pointer"
          >
            {examinations.length === 0 ? (
              <option value="">No Examinations Available (Click Create Examination)</option>
            ) : (
              examinations.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.code}) — {e.subject}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
            Assigned Items: {examItems.length}
          </Badge>
          <Button
            size="sm"
            onClick={() => navigate("/examiner/exams")}
            className="bg-[#5B3E96] text-white font-bold text-xs hover:bg-[#422D70]"
          >
            <PlusCircle className="h-3.5 w-3.5 mr-1" /> Create Examination
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 text-left">
        {/* Left Column: Script Queue List */}
        <div className="lg:col-span-4 rounded-3xl border bg-white p-5 shadow-sm space-y-4">
          <div className="border-b pb-3 flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Question Script Queue
            </h3>
            <span className="text-xs text-slate-500 font-bold">
              {examItems.filter((i) => i.status === "examiner_marked").length}/{examItems.length} Marked
            </span>
          </div>

          <div className="space-y-2 max-h-[550px] overflow-y-auto pr-1">
            {examItems.length === 0 ? (
              <div className="p-6 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
                <FileText className="h-8 w-8 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-700">No Scripts in Queue</p>
                <p className="text-[11px] text-slate-500">Scan candidate booklets to populate this queue.</p>
              </div>
            ) : (
              examItems.map((item) => {
                const isSelected = item.id === activeItem?.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setSelectedItemId(item.id);
                      setOverrideMark(
                        item.examinerMark !== undefined
                          ? String(item.examinerMark)
                          : String(item.dipaSuggestedMark ?? 8)
                      );
                      setComments(item.examinerComments || "");
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-left transition-all space-y-1.5 ${
                      isSelected
                        ? "border-[#5B3E96] bg-purple-50/70 shadow-sm"
                        : "border-slate-200 bg-slate-50/50 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-900 truncate">
                        Q: {item.questionTitle}
                      </span>
                      <Badge
                        className={
                          item.status === "examiner_marked"
                            ? "bg-emerald-100 text-emerald-800 text-[9px] border-none font-bold"
                            : item.status === "unclear_handwriting"
                            ? "bg-rose-100 text-rose-800 text-[9px] border-none font-bold"
                            : "bg-purple-100 text-purple-800 text-[9px] border-none font-bold"
                        }
                      >
                        {item.status === "examiner_marked"
                          ? "MARKED"
                          : item.status === "unclear_handwriting"
                          ? "UNCLEAR HANDWRITING"
                          : "DIPA EVALUATED"}
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>Candidate: {item.candidateId}</span>
                      <span>Max: {item.maxMarks} Marks</span>
                    </div>

                    {item.claimedBy && (
                      <div className="flex items-center gap-1 text-[10px] text-purple-700 font-bold">
                        <Lock className="h-3 w-3" /> Locked by {item.claimedBy}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Split Screen Script Viewer & Marking Workspace */}
        {!activeItem ? (
          <div className="lg:col-span-8 rounded-3xl border bg-white p-8 shadow-sm flex flex-col items-center justify-center text-center min-h-[400px] space-y-4">
            <div className="h-16 w-16 rounded-full bg-purple-50 text-purple-700 flex items-center justify-center">
              <FileCheck2 className="h-8 w-8" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="font-serif text-lg font-bold text-slate-900">Marking Engine Workspace Ready</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                When examination booklets are scanned, DIPA SI automatically matches handwritten candidate responses against your uploaded marking scheme. Select an item from the queue or scan booklets to begin.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/examiner/document-scanner")}
                className="font-bold text-xs"
              >
                <ScanLine className="h-4 w-4 mr-1.5" /> Go to Document Scanner
              </Button>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              {/* Original Student Script Viewer & Uploaded Scheme */}
              <div className="rounded-3xl border bg-white p-5 shadow-sm space-y-3 flex flex-col justify-between">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-[#5B3E96]" />
                    <span className="font-bold text-xs text-slate-900">
                      Original Answer Script (Candidate: {activeItem.candidateId})
                    </span>
                  </div>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    Script ID: {activeItem.scriptId}
                  </Badge>
                </div>

                {/* Real Pen-Style Marking Toolbar */}
                <div className="p-2.5 rounded-2xl bg-purple-950 text-white space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-purple-800 pb-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-purple-300">Pen Marking Tools:</span>
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "pen" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "pen" ? "bg-purple-600 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("pen")}
                      >
                        🖊️ Pen
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "tick" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "tick" ? "bg-emerald-600 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("tick")}
                      >
                        ✓ Tick
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "cross" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "cross" ? "bg-rose-600 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("cross")}
                      >
                        ✗ Cross
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "circle" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "circle" ? "bg-amber-600 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("circle")}
                      >
                        ◯ Circle
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "highlight" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "highlight" ? "bg-yellow-500 text-slate-900" : "text-purple-200"}`}
                        onClick={() => setActiveTool("highlight")}
                      >
                        🖍️ Highlight
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "strikethrough" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "strikethrough" ? "bg-rose-700 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("strikethrough")}
                      >
                        ― Strike
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "text" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "text" ? "bg-blue-600 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("text")}
                      >
                        💬 Comment
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "score_box" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "score_box" ? "bg-emerald-700 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("score_box")}
                      >
                        📦 Score Box
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={activeTool === "eraser" ? "default" : "ghost"}
                        className={`h-7 px-2 text-[10px] font-bold ${activeTool === "eraser" ? "bg-slate-700 text-white" : "text-purple-200"}`}
                        onClick={() => setActiveTool("eraser")}
                      >
                        🧹 Eraser
                      </Button>
                    </div>
                  </div>

                  {activeTool === "text" && (
                    <div className="flex gap-2">
                      <Input
                        placeholder="Type comment to place on script..."
                        value={pendingText}
                        onChange={(e) => setPendingText(e.target.value)}
                        className="h-7 text-[11px] bg-purple-900 border-purple-700 text-white"
                      />
                    </div>
                  )}

                  {activeTool === "score_box" && (
                    <div className="flex gap-2">
                      <Input
                        type="number"
                        placeholder="Score (e.g. +4)"
                        value={pendingScore}
                        onChange={(e) => setPendingScore(e.target.value)}
                        className="h-7 text-[11px] bg-purple-900 border-purple-700 text-white font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* Interactive Annotation Canvas Viewport */}
                <div
                  ref={scriptContainerRef}
                  className="aspect-[4/3] rounded-2xl bg-slate-950 overflow-hidden relative border border-slate-200 cursor-crosshair select-none"
                  onMouseDown={(e) => {
                    if (activeTool !== "pen" && activeTool !== "highlight") {
                      // Click to place stamp annotations
                      if (!scriptContainerRef.current) return;
                      const rect = scriptContainerRef.current.getBoundingClientRect();
                      const x = ((e.clientX - rect.left) / rect.width) * 100;
                      const y = ((e.clientY - rect.top) / rect.height) * 100;

                      const pageAnns = annotations[activePageNum] || [];

                      if (activeTool === "eraser") {
                        // Remove nearest annotation
                        const filtered = pageAnns.filter((ann) => Math.hypot(ann.x - x, ann.y - y) > 5);
                        setAnnotations({ ...annotations, [activePageNum]: filtered });
                        return;
                      }

                      const newAnn = {
                        id: `ANN-${Date.now()}`,
                        pageNumber: activePageNum,
                        type: activeTool,
                        x,
                        y,
                        text: activeTool === "text" ? pendingText || "Checked" : undefined,
                        score: activeTool === "score_box" ? Number(pendingScore) || 2 : undefined,
                      };

                      setAnnotations({ ...annotations, [activePageNum]: [...pageAnns, newAnn] });
                      if (activeScript) {
                        void saveScriptAnnotations(activeScript.id, { ...annotations, [activePageNum]: [...pageAnns, newAnn] });
                      }
                      return;
                    }

                    // Freehand pen drawing
                    if (!scriptContainerRef.current) return;
                    const rect = scriptContainerRef.current.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    setIsDrawing(true);
                    setCurrentPath(`M ${x} ${y}`);
                  }}
                  onMouseMove={(e) => {
                    if (!isDrawing || !scriptContainerRef.current) return;
                    const rect = scriptContainerRef.current.getBoundingClientRect();
                    const x = ((e.clientX - rect.left) / rect.width) * 100;
                    const y = ((e.clientY - rect.top) / rect.height) * 100;
                    setCurrentPath((prev) => `${prev} L ${x} ${y}`);
                  }}
                  onMouseUp={() => {
                    if (!isDrawing) return;
                    setIsDrawing(false);
                    if (currentPath) {
                      const pageAnns = annotations[activePageNum] || [];
                      const strokeAnn = {
                        id: `STROKE-${Date.now()}`,
                        pageNumber: activePageNum,
                        type: "pen_stroke",
                        x: 0,
                        y: 0,
                        pathData: currentPath,
                        color: activeTool === "highlight" ? "rgba(234,179,8,0.4)" : "#e11d48",
                      };
                      setAnnotations({ ...annotations, [activePageNum]: [...pageAnns, strokeAnn] });
                      setCurrentPath("");
                      if (activeScript) {
                        void saveScriptAnnotations(activeScript.id, { ...annotations, [activePageNum]: [...pageAnns, strokeAnn] });
                      }
                    }
                  }}
                >
                  <img
                    src={
                      activeItem.studentAnswerImage ||
                      activeScript?.pages[0]?.imageUrl ||
                      "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"
                    }
                    alt="Student Handwritten Answer"
                    className="w-full h-full object-cover pointer-events-none"
                  />

                  {/* SVG Rendered Saved Pen Annotations */}
                  <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                    {/* Active stroke being drawn */}
                    {isDrawing && currentPath && (
                      <path
                        d={currentPath}
                        fill="none"
                        stroke={activeTool === "highlight" ? "rgba(234, 179, 8, 0.5)" : "#e11d48"}
                        strokeWidth={activeTool === "highlight" ? "4" : "1"}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Saved page annotations */}
                    {(annotations[activePageNum] || []).map((ann) => {
                      if (ann.type === "pen_stroke" && ann.pathData) {
                        return (
                          <path
                            key={ann.id}
                            d={ann.pathData}
                            fill="none"
                            stroke={ann.color || "#e11d48"}
                            strokeWidth="1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        );
                      }
                      if (ann.type === "tick") {
                        return (
                          <text key={ann.id} x={ann.x} y={ann.y} fill="#16a34a" fontSize="6" fontWeight="bold" textAnchor="middle">
                            ✓
                          </text>
                        );
                      }
                      if (ann.type === "cross") {
                        return (
                          <text key={ann.id} x={ann.x} y={ann.y} fill="#dc2626" fontSize="6" fontWeight="bold" textAnchor="middle">
                            ✗
                          </text>
                        );
                      }
                      if (ann.type === "circle") {
                        return (
                          <circle key={ann.id} cx={ann.x} cy={ann.y} r="3" fill="none" stroke="#d97706" strokeWidth="0.8" />
                        );
                      }
                      if (ann.type === "strikethrough") {
                        return (
                          <line key={ann.id} x1={ann.x - 4} y1={ann.y} x2={ann.x + 4} y2={ann.y} stroke="#dc2626" strokeWidth="1" />
                        );
                      }
                      if (ann.type === "text" && ann.text) {
                        return (
                          <g key={ann.id}>
                            <rect x={ann.x - 1} y={ann.y - 3} width={ann.text.length * 1.8 + 2} height="4" fill="#1e1b4b" rx="0.5" />
                            <text x={ann.x} y={ann.y} fill="#ffffff" fontSize="2.5" fontWeight="bold">
                              {ann.text}
                            </text>
                          </g>
                        );
                      }
                      if (ann.type === "score_box") {
                        return (
                          <g key={ann.id}>
                            <rect x={ann.x - 3} y={ann.y - 3} width="8" height="5" fill="#15803d" rx="1" stroke="#ffffff" strokeWidth="0.3" />
                            <text x={ann.x1 || ann.x} y={ann.y + 0.5} fill="#ffffff" fontSize="3" fontWeight="bold" textAnchor="middle">
                              +{ann.score || 1}
                            </text>
                          </g>
                        );
                      }
                      return null;
                    })}
                  </svg>
                </div>

                {/* Uploaded Marking Scheme Reference Card */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-amber-950">
                    <span className="flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-amber-700" />
                      Saved Marking Scheme {(activeScheme?.type || activeQuestion?.type) === "objective" ? "(Objective Question)" : "(Theory Question)"}
                    </span>
                    <span className="text-[10px] font-mono text-amber-800">Max Score: {activeScheme?.maxMarks || activeQuestion?.maxMarks || activeItem.maxMarks}m</span>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-amber-900 leading-relaxed">
                    <div>
                      <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">Question:</span>
                      <p className="font-medium text-amber-950">{activeScheme?.title || activeQuestion?.title || activeItem.questionTitle}</p>
                    </div>

                    <div>
                      <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">Marking Description:</span>
                      <p className="font-sans">
                        {activeScheme?.type === "objective"
                          ? `Correct Option: ${activeScheme.correctOption || "Not set"}${activeScheme.markingDescription ? `. ${activeScheme.markingDescription}` : ""}`
                          : activeQuestion?.type === "objective"
                            ? `Correct Option: ${activeQuestion.correctOption || "A"}. Options: ${activeQuestion.options?.map(o => `${o.key}: ${o.text}`).join(" | ")}`
                            : activeScheme?.markingDescription || activeQuestion?.markingDescription || activeQuestion?.markingScheme || activeItem.markingDescription || "Standard theory scheme"}
                      </p>
                    </div>

                    {(activeScheme?.markingInstructions || activeQuestion?.markingInstructions || activeItem.markingInstructions) && (
                      <div className="pt-1 border-t border-amber-200/80">
                        <span className="font-bold uppercase tracking-wider text-[10px] text-amber-800 block">Step-by-step Instructions & Partial Credit:</span>
                        <p className="font-mono text-[10px] whitespace-pre-line text-amber-950 bg-amber-100/50 p-2 rounded-lg mt-0.5">
                          {activeScheme?.markingInstructions || activeQuestion?.markingInstructions || activeItem.markingInstructions}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Candidate Answer Display / Objective Review */}
                {activeQuestion?.type === "objective" ? (
                  <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-200 text-xs space-y-2">
                    <span className="text-[10px] font-bold text-blue-900 uppercase block">Candidate Selected Option Identification</span>
                    <div className="flex items-center justify-between font-bold">
                      <span>Detected Selection:</span>
                      <Badge className="bg-blue-600 text-white font-mono text-xs">
                        Option {activeObjectiveAnswer || "Not detected"}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-blue-800">
                      Configured Correct Answer: <strong className="font-mono">{activeQuestion.correctOption || "Not configured"}</strong>.
                      {!activeObjectiveAnswer
                        ? " Candidate response was not detected; manual review is required."
                        : activeObjectiveAnswer === activeQuestion.correctOption
                          ? " Match verified."
                          : " Option mismatch; review the response before finalising marks."}
                    </p>
                  </div>
                ) : (
                  <div className="p-3 bg-slate-50 rounded-2xl border text-xs space-y-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">OCR Extracted Text Response</span>
                    <p className="text-slate-800 italic font-sans">{activeItem.studentAnswerText}</p>
                  </div>
                )}
              </div>

              {/* Scheme Match Evaluation & Examiner Override Panel */}
              <div className="rounded-3xl border bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    <span className="font-bold text-xs text-slate-900">Scheme Evaluation</span>
                  </div>
                  <Badge className="bg-purple-100 text-purple-800 border-none font-bold text-[10px]">
                    Scheme Match Confidence: {activeItem.dipaConfidence ?? 92}%
                  </Badge>
                </div>

                {/* Scheme Analysis Card */}
                <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-purple-950">
                    <span>Suggested Score:</span>
                    <span className="text-sm font-mono font-extrabold text-[#5B3E96]">
                      {activeItem.dipaSuggestedMark}/{activeItem.maxMarks}
                    </span>
                  </div>
                  <p className="text-[11px] text-purple-900 leading-relaxed font-sans">
                    {activeItem.dipaReasoning}
                  </p>
                  {activeItem.dipaSatisfiedCriteria && (
                    <div className="space-y-1 pt-1 border-t border-purple-200/60">
                      <span className="text-[10px] font-bold text-purple-800 uppercase block">Scheme Criteria Verified</span>
                      {activeItem.dipaSatisfiedCriteria.map((crit, idx) => (
                        <div key={idx} className="text-[10px] text-purple-900 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3 text-purple-600 shrink-0" />
                          <span>{crit}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Examiner Override Form */}
                <form onSubmit={handleSubmitMark} className="space-y-3 pt-1">
                  {claimError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{claimError}</span>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <Label className="text-xs font-bold text-slate-800">
                        Examiner Final Assigned Mark (Max: {activeItem.maxMarks})
                      </Label>
                      <button
                        type="button"
                        onClick={() => handleClaim(activeItem.id)}
                        className="text-[10px] font-bold text-purple-700 hover:underline inline-flex items-center gap-1"
                      >
                        <Lock className="h-3 w-3" /> Lock Item
                      </button>
                    </div>
                    <Input
                      type="number"
                      min={0}
                      max={activeItem.maxMarks}
                      value={overrideMark}
                      onChange={(e) => setOverrideMark(e.target.value)}
                      className="font-mono text-sm font-bold bg-slate-50 border-purple-300"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs font-bold text-slate-800">Examiner Comments / Feedback</Label>
                    <Textarea
                      rows={2}
                      placeholder="Add marking notes or scheme variance rationale..."
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      className="text-xs bg-slate-50"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-3.5 rounded-xl shadow-md"
                  >
                    Confirm & Submit Final Examiner Mark
                  </Button>

                  {/* Handwriting Illegibility Flagging */}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleFlagHandwriting}
                    className="w-full border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100 font-bold text-xs py-2.5 rounded-xl flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Unclear Handwriting — Request Results Release Review
                  </Button>
                </form>
              </div>
            </div>
          </div>
        )}
      </div>
    </ExaminerLayout>
  );
}
