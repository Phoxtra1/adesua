import React, { useState } from "react";
import { useExaminer, useOrgExaminations, useOrgMarkingItems, useOrgModerations } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  FileCheck,
  UserCheck,
  ArrowRight,
  MessageSquare,
  ShieldCheck,
} from "lucide-react";

export default function ModerationWorkspace() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const markingItems = useOrgMarkingItems();
  const moderations = useOrgModerations();
  const submitModeration = useExaminer((s) => s.submitModeration);
  const approveModeration = useExaminer((s) => s.approveModeration);

  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");
  const [selectedItemId, setSelectedItemId] = useState<string>(markingItems[0]?.id || "");

  React.useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];
  const examItems = markingItems.filter((m) => m.examId === activeExam?.id);

  React.useEffect(() => {
    if (examItems.length > 0 && (!selectedItemId || !examItems.some((i) => i.id === selectedItemId))) {
      setSelectedItemId(examItems[0].id);
    }
  }, [examItems, selectedItemId]);

  const activeItem = examItems.find((m) => m.id === selectedItemId) || examItems[0];

  const [moderatedMark, setModeratedMark] = useState<string>(
    activeItem?.examinerMark !== undefined ? String(activeItem.examinerMark) : "8"
  );
  const [modComments, setModComments] = useState<string>("");

  const handleApplyModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    const numMark = Number(moderatedMark);
    if (isNaN(numMark) || numMark < 0 || numMark > activeItem.maxMarks) {
      alert(`Moderated mark must be between 0 and ${activeItem.maxMarks}.`);
      return;
    }

    try {
      await submitModeration(activeItem.id, numMark, modComments || "Senior moderation verified.");
      alert(`Moderated mark of ${numMark}/${activeItem.maxMarks} applied successfully!`);
      setModComments("");
    } catch (error: any) {
      alert(error?.message || "The moderation could not be saved.");
    }
  };

  return (
    <ExaminerLayout
      title="Senior Moderation Workspace"
      subtitle="Senior Examiner & Chief Examiner mark variance inspection and approval"
    >
      {/* Exam Selector */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 text-left">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Moderation Examination Workspace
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

        <Badge className="bg-amber-100 text-amber-900 border-none font-bold text-xs">
          Moderation Records Logged: {moderations.length}
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 text-left">
        {/* Left Column: Items Queue */}
        <div className="lg:col-span-5 rounded-3xl border bg-white p-5 shadow-sm space-y-4">
          <div className="border-b pb-3 flex items-center justify-between">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Exam Scripts Ready for Moderation
            </h3>
            <span className="text-xs text-slate-500 font-bold">
              {examItems.filter((i) => i.status === "moderated").length}/{examItems.length} Moderated
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {examItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedItemId(item.id);
                  setModeratedMark(
                    item.examinerMark !== undefined ? String(item.examinerMark) : "8"
                  );
                }}
                className={`w-full p-3.5 rounded-2xl border text-left transition-all space-y-1.5 ${
                  item.id === activeItem?.id
                    ? "border-amber-400 bg-amber-50/70 shadow-sm"
                    : "border-slate-200 bg-slate-50/50 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-slate-900 truncate">
                    Q: {item.questionTitle}
                  </span>
                  <Badge
                    className={
                      item.status === "moderated"
                        ? "bg-emerald-100 text-emerald-800 text-[9px] border-none"
                        : "bg-amber-100 text-amber-900 text-[9px] border-none"
                    }
                  >
                    {item.status === "moderated" ? "MODERATED" : "PENDING MODERATION"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono">
                  <span>Cand: {item.candidateId}</span>
                  <span>
                    Mark: <strong>{item.examinerMark ?? item.dipaSuggestedMark ?? 0}</strong>/{item.maxMarks}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right Column: Moderation Action Form & Audit */}
        {activeItem && (
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">
                    Senior Examiner Moderation
                  </span>
                  <h3 className="font-serif text-base font-bold text-slate-900">
                    Review Question {activeItem.questionId} (Candidate: {activeItem.candidateId})
                  </h3>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  Script: {activeItem.scriptId}
                </Badge>
              </div>

              {/* Score Comparison */}
              <div className="grid grid-cols-3 gap-3 p-4 rounded-2xl bg-slate-50 border text-center">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">DIPA Suggested Score</span>
                  <span className="font-mono font-bold text-sm text-[#5B3E96]">
                    {activeItem.dipaSuggestedMark}/{activeItem.maxMarks}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Teacher Mark</span>
                  <span className="font-mono font-bold text-sm text-purple-700">
                    {activeItem.examinerMark ?? "Unmarked"}/{activeItem.maxMarks}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Moderator Status</span>
                  <Badge className="bg-amber-100 text-amber-900 border-none text-[10px] mt-1 font-bold">
                    {activeItem.status === "moderated" ? "APPROVED" : "REVIEW NEEDED"}
                  </Badge>
                </div>
              </div>

              {/* Moderation Override Form */}
              <form onSubmit={handleApplyModeration} className="space-y-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800 block">
                    Adjusted Moderated Mark (Max: {activeItem.maxMarks})
                  </label>
                  <Input
                    type="number"
                    min={0}
                    max={activeItem.maxMarks}
                    value={moderatedMark}
                    onChange={(e) => setModeratedMark(e.target.value)}
                    className="font-mono text-sm font-bold bg-slate-50 border-amber-300"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-800 block">
                    Senior Moderation Comments & Variance Rationale
                  </label>
                  <Textarea
                    rows={3}
                    placeholder="Enter reason for mark adjustment or moderation sign-off..."
                    value={modComments}
                    onChange={(e) => setModComments(e.target.value)}
                    className="text-xs bg-slate-50"
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs py-4 rounded-xl shadow-md"
                >
                  Apply & Record Moderated Mark
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
      {moderations.filter((record) => record.examId === activeExam?.id).length > 0 && (
        <div className="rounded-2xl border bg-card p-5 text-left">
          <h3 className="mb-3 font-serif text-base font-bold text-foreground">Moderation approvals</h3>
          <div className="space-y-2">
            {moderations.filter((record) => record.examId === activeExam?.id).map((record) => (
              <div key={record.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs">
                <div><strong>{record.questionId}</strong> · {record.originalMark} → {record.moderatedMark} · {record.moderatorName}</div>
                {record.status === "pending" ? <Button size="sm" onClick={() => void approveModeration(record.id).catch((error) => alert(error?.message || "Approval could not be saved."))}>Approve</Button> : <Badge variant="outline">Approved</Badge>}
              </div>
            ))}
          </div>
        </div>
      )}
    </ExaminerLayout>
  );
}
