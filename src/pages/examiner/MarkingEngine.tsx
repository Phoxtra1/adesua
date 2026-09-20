import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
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
  const examinations = useExaminer((s) => s.examinations);
  const markingItems = useExaminer((s) => s.markingItems);
  const scripts = useExaminer((s) => s.scripts);
  const claimMarkingItem = useExaminer((s) => s.claimMarkingItem);
  const submitExaminerMark = useExaminer((s) => s.submitExaminerMark);
  const flagUnclearHandwriting = useExaminer((s) => s.flagUnclearHandwriting);
  const seedDemoMarkingQueue = useExaminer((s) => s.seedDemoMarkingQueue);

  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");
  const [selectedItemId, setSelectedItemId] = useState<string>(markingItems[0]?.id || "");

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];
  const examItems = markingItems.filter((m) => {
    if (m.examId !== activeExam?.id) return false;
    if (currentExaminer?.role === "examiner") {
      return !m.examinerId || m.examinerId === currentExaminer.examinerId || m.examinerId === currentExaminer.id;
    }
    return true;
  });
  const activeItem = examItems.find((m) => m.id === selectedItemId) || examItems[0];
  const activeScript = scripts.find((s) => s.id === activeItem?.scriptId);
  const activeQuestion = activeExam?.questions.find((q) => q.id === activeItem?.questionId);

  // Form states for examiner override
  const [overrideMark, setOverrideMark] = useState<string>(
    activeItem?.examinerMark !== undefined
      ? String(activeItem.examinerMark)
      : String(activeItem?.dipaSuggestedMark ?? 8)
  );
  const [comments, setComments] = useState<string>(activeItem?.examinerComments || "");
  const [claimError, setClaimError] = useState<string | null>(null);
  const testMode = isPlatformTestMode();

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
      subtitle="DIPA-matched scheme evaluation with mandatory examiner review and override authority"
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
            {examinations.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.code}) — {e.subject}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
            Assigned Items: {examItems.length}
          </Badge>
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
                <p className="text-[11px] text-slate-500">Scan candidate booklets or load demo test scripts to populate this queue.</p>
                {testMode && <Button
                  size="sm"
                  onClick={() => seedDemoMarkingQueue()}
                  className="bg-purple-700 text-white font-bold text-xs hover:bg-purple-800 w-full"
                >
                  <PlusCircle className="h-3.5 w-3.5 mr-1" /> Load Demo Test Scripts
                </Button>}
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
                When examination booklets are scanned, DIPA AI automatically matches handwritten candidate responses against your uploaded marking scheme. Select an item from the queue or click below to populate test scripts.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {testMode && <Button
                onClick={() => seedDemoMarkingQueue()}
                className="bg-[#5B3E96] text-white font-bold text-xs"
              >
                <PlusCircle className="h-4 w-4 mr-1.5" /> Populate Demo Test Scripts
              </Button>}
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

                <div className="aspect-[4/3] rounded-2xl bg-slate-950 overflow-hidden relative border border-slate-200">
                  <img
                    src={
                      activeItem.studentAnswerImage ||
                      activeScript?.pages[0]?.imageUrl ||
                      "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"
                    }
                    alt="Student Handwritten Answer"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Uploaded Marking Scheme Reference Card */}
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-1.5">
                  <div className="flex items-center justify-between font-bold text-amber-950">
                    <span className="flex items-center gap-1.5">
                      <FileCheck2 className="h-4 w-4 text-amber-700" />
                      Uploaded Marking Scheme
                    </span>
                    <span className="text-[10px] font-mono text-amber-800">Strict Fairness Benchmark</span>
                  </div>
                  <p className="text-[11px] text-amber-900 leading-relaxed font-sans">
                    {activeQuestion?.markingScheme || "Step 1: Formula expansion (+2m). Step 2: Intermediate steps (+4m). Step 3: Final answer (+4m)."}
                  </p>
                </div>

                <div className="p-3 bg-slate-50 rounded-2xl border text-xs space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">OCR Extracted Text Response</span>
                  <p className="text-slate-800 italic font-sans">{activeItem.studentAnswerText}</p>
                </div>
              </div>

              {/* DIPA Evaluation & Examiner Override Panel */}
              <div className="rounded-3xl border bg-white p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-purple-600" />
                    <span className="font-bold text-xs text-slate-900">DIPA Evaluation</span>
                  </div>
                  <Badge className="bg-purple-100 text-purple-800 border-none font-bold text-[10px]">
                    Scheme Match Confidence: {activeItem.dipaConfidence ?? 92}%
                  </Badge>
                </div>

                {/* DIPA Analysis Card */}
                <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-purple-950">
                    <span>DIPA Suggested Score:</span>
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
