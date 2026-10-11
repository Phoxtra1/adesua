import React, { useState } from "react";
import { useExaminer, useOrgExaminations, useOrgUsers } from "@/lib/examinerStore";
import type { ExaminationStatus, ExamType } from "@/lib/types";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { CandidateQrGenerator } from "@/components/examiner/CandidateQrGenerator";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  FileSpreadsheet,
  PlusCircle,
  Users,
  QrCode,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Clock,
  BookOpen,
  ArrowRight,
  UserPlus,
} from "lucide-react";

type OptionStyle = "alpha" | "numeric" | "roman";
const ROMAN = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii"];
function optionKey(idx: number, style: OptionStyle): string {
  if (style === "numeric") return String(idx + 1);
  if (style === "roman") return ROMAN[idx] || String(idx + 1);
  let n = idx, s = "";
  do { s = String.fromCharCode(65 + (n % 26)) + s; n = Math.floor(n / 26) - 1; } while (n >= 0);
  return s;
}
function freshOptions() {
  const t = Date.now();
  return [0, 1, 2, 3].map((i) => ({ id: `o${t}${i}`, text: "" }));
}

export default function ExamManagement() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const examinations = useOrgExaminations();
  const createExamination = useExaminer((s) => s.createExamination);
  const updateExaminationStatus = useExaminer((s) => s.updateExaminationStatus);
  const addCandidatesToExam = useExaminer((s) => s.addCandidatesToExam);
  const addQuestionsToExam = useExaminer((s) => s.addQuestionsToExam);
  const updateQuestionMarkingScheme = useExaminer((s) => s.updateQuestionMarkingScheme);
  const deleteQuestionFromExam = useExaminer((s) => s.deleteQuestionFromExam);
  const assignExamStaff = useExaminer((s) => s.assignExamStaff);
  const inviteStaff = useExaminer((s) => s.inviteStaff);
  const users = useOrgUsers();

  // Modal dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [candidateDialogOpen, setCandidateDialogOpen] = useState(false);
  const [questionDialogOpen, setQuestionDialogOpen] = useState(false);
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [qrDialogOpen, setQrDialogOpen] = useState(false);
  const [deleteConfirmQId, setDeleteConfirmQId] = useState<string | null>(null);

  const [selectedExamId, setSelectedExamId] = useState<string | null>(
    examinations[0]?.id || null
  );

  // Workspace Tab State
  const [activeTab, setActiveTab] = useState<"overview" | "set_questions" | "marking_scheme" | "paper_export">("overview");

  // Form states
  const [examName, setExamName] = useState("");
  const [examCode, setExamCode] = useState("");
  const [academicYear, setAcademicYear] = useState("2025/2026");
  const [termSemester, setTermSemester] = useState("Term 2");
  const [levelClass, setLevelClass] = useState("SHS 3");
  const [subject, setSubject] = useState("Core Mathematics");
  const [examType, setExamType] = useState<ExamType>("mock");

  // Candidate Import Form
  const [candidateRawText, setCandidateRawText] = useState(
    ""
  );

  // Question Set Form State
  const [qType, setQType] = useState<"objective" | "theory">("objective");
  const [qTitle, setQTitle] = useState("");
  const [qMaxMarks, setQMaxMarks] = useState("10");
  const [qScheme, setQScheme] = useState("");
  const [qRubrics, setQRubrics] = useState("");
  // Objective fields
  const [objOptions, setObjOptions] = useState<{ id: string; text: string }[]>(freshOptions);
  const [optStyle, setOptStyle] = useState<OptionStyle>("alpha");
  const [correctIdx, setCorrectIdx] = useState(0);
  const [objInstructions, setObjInstructions] = useState("Circle or select the correct option for each question.");
  // Theory fields
  const [subQText, setSubQText] = useState("(a) State the main formula (2 marks)\n(b) Solve for x giving your answer to 2 decimal places (8 marks)");
  const [theoryInstructions, setTheoryInstructions] = useState("Show all working clearly in the spaces provided below each question.");

  // Marking Scheme Setup Editing Form State
  const [schemeEditingQId, setSchemeEditingQId] = useState<string | null>(null);
  const [schemeQuestionTitle, setSchemeQuestionTitle] = useState("");
  const [schemeQuestionMaxMarks, setSchemeQuestionMaxMarks] = useState("10");
  const [schemeDescriptionText, setSchemeDescriptionText] = useState("");
  const [schemeInstructionsText, setSchemeInstructionsText] = useState("");
  const [schemeSuccessMsg, setSchemeSuccessMsg] = useState<string | null>(null);

  // Staff Invite Form
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<any>("examiner");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteSuccessMsg, setInviteSuccessMsg] = useState<string | null>(null);
  const [invitedUserId, setInvitedUserId] = useState<string | null>(null);
  const [assignedMarkers, setAssignedMarkers] = useState<string[]>([]);
  const [assignedModerators, setAssignedModerators] = useState<string[]>([]);
  const [actionError, setActionError] = useState<string | null>(null);

  React.useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examName || !examCode) return;

    try {
      setActionError(null);
      const created = await createExamination({
        name: examName,
        code: examCode,
        organizationId: currentOrg?.id || currentExaminer?.organizationId || "ORG-DEFAULT",
        academicYear,
        termSemester,
        levelClass,
        subject,
        examType,
        examDate: new Date().toISOString().split("T")[0],
        durationMinutes: 120,
        status: "draft",
        questions: [],
        candidates: [],
        assignedExaminerIds: [],
        assignedModeratorIds: [],
      });

      setSelectedExamId(created.id);
      setCreateDialogOpen(false);
      setExamName("");
      setExamCode("");
    } catch (error: any) {
      setActionError(error?.message || "The examination could not be saved.");
    }
  };

  const handleAddCandidates = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !candidateRawText.trim()) return;

    const lines = candidateRawText.split("\n").filter((l) => l.trim().length > 0);
    const candidateList = lines.map((l) => {
      const parts = l.split(",").map((p) => p.trim());
      return {
        name: parts[0] || "Student",
        classLevel: parts[1] || "SHS 3",
        seatNumber: parts[2] || undefined,
        email: parts[3] || undefined,
      };
    });
    const bad = candidateList.find((c) => c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email));
    if (bad) { setActionError(`"${bad.email}" is not a valid email address (${bad.name}).`); return; }

    try { await addCandidatesToExam(selectedExamId, candidateList); setCandidateDialogOpen(false); }
    catch (error: any) { setActionError(error?.message || "Candidates could not be saved."); }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !qTitle) return;

    const parsedSubQs = subQText
      .split("\n")
      .filter((l) => l.trim().length > 0)
      .map((l, idx) => {
        const label = l.match(/^\([a-z0-9]+\)/i)?.[0] || `(${String.fromCharCode(97 + idx)})`;
        const text = l.replace(/^\([a-z0-9]+\)/i, "").trim();
        const markMatch = l.match(/(\d+)\s*marks?/i);
        const m = markMatch ? Number(markMatch[1]) : 2;
        return { id: `SUB-${idx + 1}`, label, text: text || l, maxMarks: m };
      });

    let finalOptions: { key: string; text: string }[] | undefined;
    let correctKey: string | undefined;
    if (qType === "objective") {
      const filled = objOptions.map((o, i) => ({ ...o, origIdx: i })).filter((o) => o.text.trim().length > 0);
      if (filled.length < 2) { setActionError("Add at least two answer options."); return; }
      if (!filled.some((o) => o.origIdx === correctIdx)) { setActionError("Tick the correct answer (it must have text)."); return; }
      finalOptions = filled.map((o, i) => ({ key: optionKey(i, optStyle), text: o.text.trim() }));
      correctKey = finalOptions[filled.findIndex((o) => o.origIdx === correctIdx)].key;
    }

    try {
      setActionError(null);
      await addQuestionsToExam(selectedExamId, [
        {
          type: qType,
          title: qTitle,
          maxMarks: Number(qMaxMarks) || (qType === "objective" ? 1 : 10),
          markingScheme: qScheme || (qType === "objective" ? `Correct option: ${correctKey}` : "Standard theory scheme"),
          rubrics: qRubrics ? qRubrics.split("\n").filter((r) => r.trim().length > 0) : [],
          options: finalOptions,
          correctOption: correctKey,
          subQuestions: qType === "theory" && parsedSubQs.length > 0 ? parsedSubQs : undefined,
          sectionInstructions: qType === "objective" ? objInstructions : theoryInstructions,
        },
      ]);

      // Keep the form open for the next question, ready for consistent entry
      setQTitle("");
      setQScheme("");
      setQRubrics("");
      setObjOptions(freshOptions());
      setCorrectIdx(0);
    } catch (error: any) { setActionError(error?.message || "The question could not be saved."); }
  };

  const handleDeleteQuestion = async (qId: string) => {
    if (!selectedExamId) return;
    try {
      await deleteQuestionFromExam(selectedExamId, qId);
      setDeleteConfirmQId(null);
    } catch (error: any) {
      setActionError(error?.message || "The question could not be deleted.");
    }
  };

  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName) return;

    const res = await inviteStaff(inviteName, inviteRole, inviteEmail);
    if (res.success && res.user) {
      setInvitedUserId(res.user.id);
      setInviteSuccessMsg(`Invited ${res.user.name}! Assigned Examiner ID: ${res.user.examinerId} (temporary PIN: ${res.user.pin})`);
      setInviteName("");
      setInviteEmail("");
    } else setActionError(res.error || "The staff account could not be created.");
  };

  const statusOptions: ExaminationStatus[] = [
    "draft",
    "ready",
    "processing",
    "marking",
    "moderation",
    "completed",
    "results_ready",
    "released",
  ];

  return (
    <ExaminerLayout
      title="Examination Setup & Staff Management"
      subtitle="Chief Examiner Control Console"
      actions={
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold rounded-xl"
            onClick={() => setInviteDialogOpen(true)}
          >
            <UserPlus className="h-4 w-4 mr-1.5 text-purple-600" /> Invite Staff / Teacher
          </Button>
          <Button
            className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs rounded-xl shadow-xs"
            onClick={() => setCreateDialogOpen(true)}
          >
            <PlusCircle className="h-4 w-4 mr-1.5" /> Create New Exam
          </Button>
        </div>
      }
    >
      {/* Exam Selector Bar */}
      {actionError && <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{actionError}</div>}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 text-left">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Active Examination Workspace
          </span>
          <select
            value={selectedExamId || ""}
            onChange={(e) => setSelectedExamId(e.target.value)}
            className="font-serif font-bold text-base bg-transparent text-slate-900 focus:outline-none cursor-pointer"
          >
            {examinations.length === 0 ? (
              <option value="">No Examinations Available (Click Create New Exam)</option>
            ) : (
              examinations.map((exam) => (
                <option key={exam.id} value={exam.id}>
                  {exam.name} ({exam.code}) — {exam.subject}
                </option>
              ))
            )}
          </select>
        </div>

        {activeExam && (
          <div className="flex items-center gap-3">
            <div className="flex rounded-xl bg-slate-100 p-1 border">
              <button
                onClick={() => setActiveTab("overview")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "overview" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Overview & Roster
              </button>
              <button
                onClick={() => setActiveTab("set_questions")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "set_questions" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Set Questions ({activeExam.questions.length})
              </button>
              <button
                onClick={() => setActiveTab("marking_scheme")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "marking_scheme" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Marking Scheme Setup
              </button>
              <button
                onClick={() => setActiveTab("paper_export")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "paper_export" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Paper Preparation & QR
              </button>
            </div>

            <select
              value={activeExam.status}
              onChange={(e) => updateExaminationStatus(activeExam.id, e.target.value as ExaminationStatus)}
              className="text-xs font-bold bg-purple-50 text-[#5B3E96] border border-purple-200 rounded-xl px-3 py-1.5 uppercase cursor-pointer"
            >
              {statusOptions.map((st) => (
                <option key={st} value={st}>
                  {st.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {!activeExam && (
        <div className="rounded-3xl border border-dashed border-purple-200 bg-white p-12 shadow-sm text-center space-y-4">
          <div className="h-16 w-16 rounded-full bg-purple-50 text-[#5B3E96] flex items-center justify-center mx-auto">
            <FileSpreadsheet className="h-8 w-8" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="font-serif text-lg font-bold text-slate-900">No Examinations Created Yet</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Create your school's examination, define question rubrics, and import candidate rosters to get started.
            </p>
          </div>
          <Button
            className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md"
            onClick={() => setCreateDialogOpen(true)}
          >
            <PlusCircle className="h-4 w-4 mr-2" /> Create First Examination
          </Button>
        </div>
      )}

      {activeExam && activeTab === "overview" && (
        <div className="grid gap-6 lg:grid-cols-12 text-left">
          {/* Exam Details & Rubric Config */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-base font-bold text-slate-900">
                  Examination Questions Overview ({activeExam.questions.length})
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold text-[#5B3E96] border-purple-200 bg-purple-50"
                  onClick={() => setActiveTab("set_questions")}
                >
                  + Open Set Questions Workspace
                </Button>
              </div>

              {activeExam.questions.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
                  No questions configured yet. Click above to open Set Questions workspace.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeExam.questions.map((q) => (
                    <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Q{q.questionNumber}. {q.title}</span>
                        <div className="flex items-center gap-2">
                          <Badge className={q.type === "objective" ? "bg-blue-100 text-blue-800 border-none text-[10px]" : "bg-purple-100 text-[#5B3E96] border-none text-[10px]"}>
                            {q.type === "objective" ? "OBJECTIVE" : "THEORY"} · {q.maxMarks} Marks
                          </Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-[10px] font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-50 rounded-lg"
                            onClick={() => setDeleteConfirmQId(q.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-600 font-sans">{q.markingScheme}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Candidate Roster Setup */}
            <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900">
                    Candidate Roster ({activeExam.candidates?.length || 0})
                  </h3>
                  <p className="text-xs text-slate-500">Candidate Name and Index Number identify student papers.</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    className="bg-[#5B3E96] text-white font-bold text-xs"
                    onClick={() => setCandidateDialogOpen(true)}
                  >
                    + Import Candidate Roster
                  </Button>
                </div>
              </div>

              {(!activeExam.candidates || activeExam.candidates.length === 0) ? (
                <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
                  No candidates registered for this exam yet.
                </div>
              ) : (
                <div className="divide-y max-h-[260px] overflow-y-auto pr-1">
                  {activeExam.candidates.map((cand) => (
                    <div key={cand.id} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-900 block">{cand.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          Index No: {cand.indexNumber || cand.seatNumber || cand.candidateId} · Class: {cand.classLevel}{cand.email ? ` · ${cand.email}` : " · No email"}
                        </span>
                      </div>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        ID: {cand.candidateId}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Assigned Staff & Exam Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-base font-bold text-slate-900">
                  School Examination Staff ({users.length})
                </h3>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-xs font-bold text-[#5B3E96]"
                  onClick={() => setInviteDialogOpen(true)}
                >
                  + Invite Staff
                </Button>
              </div>

              <div className="space-y-3">
                {users.map((u) => (
                  <div key={u.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 block">{u.name}</span>
                      <span className="text-[10px] font-mono text-purple-700">{u.examinerId}</span>
                    </div>
                    <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px] font-bold capitalize">
                      {u.role.replace("_", " ")}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SET QUESTIONS WORKSPACE TAB */}
      {activeExam && activeTab === "set_questions" && (
        <div className="space-y-6 text-left">
          <div className="p-6 rounded-3xl border bg-white shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b pb-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">Set Questions Workspace</h3>
                <p className="text-xs text-slate-500">
                  Configure Objective and Theory questions. Resulting question sets directly populate candidate papers and marking schemes.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Badge className="bg-purple-100 text-[#5B3E96] border-none text-xs font-bold">
                  Total Marks: {activeExam.totalMarks || 0}
                </Badge>
              </div>
            </div>

            {/* Question Type Selection & Question Builder Form */}
            <form onSubmit={handleAddQuestion} className="space-y-4 p-5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="font-bold text-xs text-slate-900 uppercase tracking-wider">Create New Question</span>
                <div className="flex rounded-xl bg-white p-1 border">
                  <button
                    type="button"
                    onClick={() => setQType("objective")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      qType === "objective" ? "bg-[#5B3E96] text-white" : "text-slate-600"
                    }`}
                  >
                    Objective Question
                  </button>
                  <button
                    type="button"
                    onClick={() => setQType("theory")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      qType === "theory" ? "bg-[#5B3E96] text-white" : "text-slate-600"
                    }`}
                  >
                    Theory Question
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 text-xs">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="font-bold">Question Text</Label>
                  <Textarea
                    rows={2}
                    placeholder="Enter question text here..."
                    value={qTitle}
                    onChange={(e) => setQTitle(e.target.value)}
                    required
                  />
                </div>

                {qType === "objective" ? (
                  <>
                    <div className="space-y-2 sm:col-span-2 rounded-xl border bg-white p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Label className="font-bold">Answer Options ({objOptions.length})</Label>
                        <div className="flex items-center gap-1">
                          <span className="text-[10px] text-slate-500">Numbering:</span>
                          {(["alpha", "numeric", "roman"] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => setOptStyle(s)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${optStyle === s ? "bg-[#5B3E96] text-white" : "text-slate-600"}`}
                            >
                              {s === "alpha" ? "A, B, C" : s === "numeric" ? "1, 2, 3" : "i, ii, iii"}
                            </button>
                          ))}
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-500">Tick the circle beside the correct answer.</p>
                      {objOptions.map((opt, idx) => {
                        const key = optionKey(idx, optStyle);
                        return (
                          <div key={opt.id} className="flex items-center gap-2">
                            <input
                              type="radio"
                              name="correct-option"
                              checked={correctIdx === idx}
                              onChange={() => setCorrectIdx(idx)}
                              className="h-4 w-4 accent-[#5B3E96]"
                              aria-label={`Mark option ${key} correct`}
                            />
                            <span className="w-7 font-mono font-bold text-slate-700">{key}.</span>
                            <Input
                              value={opt.text}
                              onChange={(e) => setObjOptions((prev) => prev.map((o) => (o.id === opt.id ? { ...o, text: e.target.value } : o)))}
                              placeholder={`Option ${idx + 1}`}
                              className="h-9"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              className="h-8 px-2 text-rose-600"
                              disabled={objOptions.length <= 2}
                              onClick={() => {
                                setObjOptions((prev) => prev.filter((o) => o.id !== opt.id));
                                setCorrectIdx((c) => (c === idx ? 0 : c > idx ? c - 1 : c));
                              }}
                            >
                              ✕
                            </Button>
                          </div>
                        );
                      })}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button type="button" size="sm" variant="outline" className="h-8 text-xs font-bold" onClick={() => setObjOptions((p) => [...p, { id: `o${Date.now()}`, text: "" }])}>
                          + Add option
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => setObjOptions((p) => [...p, { id: `o${Date.now()}`, text: "All of the above" }])}>
                          + "All of the above"
                        </Button>
                        <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => setObjOptions((p) => [...p, { id: `o${Date.now()}`, text: "None of the above" }])}>
                          + "None of the above"
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="font-bold">Marks</Label>
                      <Input type="number" value={qMaxMarks} onChange={(e) => setQMaxMarks(e.target.value)} className="h-9 font-mono" />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <Label className="font-bold">Max Marks</Label>
                      <Input type="number" value={qMaxMarks} onChange={(e) => setQMaxMarks(e.target.value)} className="h-9 font-mono" required />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label className="font-bold">Sub-questions (One per line: e.g. "(a) Describe process (4 marks)")</Label>
                      <Textarea
                        rows={3}
                        value={subQText}
                        onChange={(e) => setSubQText(e.target.value)}
                        className="font-mono text-xs"
                      />
                    </div>

                    <div className="space-y-1 sm:col-span-2">
                      <Label className="font-bold">Marking Scheme Breakdown</Label>
                      <Textarea rows={2} value={qScheme} onChange={(e) => setQScheme(e.target.value)} placeholder="Detailed marking scheme points..." />
                    </div>
                  </>
                )}
              </div>

              <Button type="submit" className="bg-[#5B3E96] text-white font-bold text-xs py-2.5 px-6 rounded-xl">
                + Save Question to Exam Set
              </Button>
            </form>

            {/* Existing Configured Questions Set */}
            <div className="space-y-4">
              <h4 className="font-serif font-bold text-base text-slate-900">Configured Question Set ({activeExam.questions.length})</h4>
              {activeExam.questions.length === 0 ? (
                <p className="text-xs text-slate-500 italic">No questions added yet. Use the form above to build the question set.</p>
              ) : (
                <div className="space-y-3">
                  {activeExam.questions.map((q) => (
                    <div key={q.id} className="p-4 rounded-2xl bg-white border border-slate-200 text-xs space-y-2 shadow-xs">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Q{q.questionNumber}. {q.title}</span>
                        <div className="flex items-center gap-2">
                          <Badge className={q.type === "objective" ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-[#5B3E96]"}>
                            {q.type === "objective" ? `OBJ (Correct: ${q.correctOption || "A"})` : "THEORY"} · {q.maxMarks}m
                          </Badge>
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-[10px] text-rose-600" onClick={() => setDeleteConfirmQId(q.id)}>
                            Delete
                          </Button>
                        </div>
                      </div>

                      {q.type === "objective" && q.options && (
                        <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                          {q.options.map(opt => (
                            <div key={opt.key} className={`p-2 rounded-lg border ${opt.key === q.correctOption ? "bg-emerald-50 border-emerald-300 font-bold" : "bg-slate-50"}`}>
                              {opt.key}. {opt.text}
                            </div>
                          ))}
                        </div>
                      )}

                      {q.type === "theory" && q.subQuestions && (
                        <div className="space-y-1 pl-3 border-l-2 border-slate-300 text-[11px]">
                          {q.subQuestions.map(sq => (
                            <div key={sq.id} className="text-slate-700">
                              <span className="font-bold">{sq.label}</span> {sq.text} <span className="font-mono text-slate-400">[{sq.maxMarks}m]</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MARKING SCHEME SETUP TAB */}
      {activeExam && activeTab === "marking_scheme" && (
        <div className="space-y-6 text-left">
          <div className="p-6 rounded-3xl border bg-white shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-[#5B3E96]" />
                  Marking Scheme Setup — {activeExam.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Configure the four marking scheme fields for each examination question. Saved marking schemes connect directly to the Marking Engine without affecting candidate question papers.
                </p>
              </div>

              <Badge className="bg-purple-100 text-[#5B3E96] border-none text-xs font-bold px-3 py-1">
                {activeExam.questions.length} Questions Configured
              </Badge>
            </div>

            {schemeSuccessMsg && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{schemeSuccessMsg}</span>
              </div>
            )}

            {activeExam.questions.length === 0 ? (
              <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-2xl space-y-3">
                <p className="text-xs text-slate-500">No questions available for this examination.</p>
                <Button
                  size="sm"
                  onClick={() => setActiveTab("set_questions")}
                  className="bg-[#5B3E96] text-white font-bold text-xs"
                >
                  + Add Questions First
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 lg:grid-cols-12">
                {/* Left side: Question Selector List */}
                <div className="lg:col-span-4 space-y-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                    Select Question to Setup Scheme
                  </span>
                  <div className="space-y-2">
                    {activeExam.questions.map((q) => {
                      const isEditing = schemeEditingQId === q.id || (!schemeEditingQId && activeExam.questions[0]?.id === q.id);
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => {
                            setSchemeEditingQId(q.id);
                            setSchemeQuestionTitle(q.title);
                            setSchemeQuestionMaxMarks(String(q.maxMarks));
                            setSchemeDescriptionText(q.markingDescription || q.markingScheme || "");
                            setSchemeInstructionsText(q.markingInstructions || "");
                            setSchemeSuccessMsg(null);
                          }}
                          className={`w-full p-3.5 rounded-2xl border text-left transition-all space-y-1 ${
                            isEditing
                              ? "border-[#5B3E96] bg-purple-50/70 shadow-xs"
                              : "border-slate-200 bg-slate-50/50 hover:bg-slate-100"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs text-slate-900 truncate">
                              Q{q.questionNumber}. {q.title}
                            </span>
                            <Badge variant="outline" className="text-[10px] shrink-0 font-mono">
                              {q.maxMarks} Marks
                            </Badge>
                          </div>
                          <p className="text-[10px] text-slate-500 truncate font-sans">
                            {q.markingDescription || q.markingScheme || "No scheme description set"}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Right side: 4-Field Marking Scheme Editor Form */}
                <div className="lg:col-span-8 p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                  {(() => {
                    const currentQ = activeExam.questions.find((q) => q.id === (schemeEditingQId || activeExam.questions[0]?.id));
                    if (!currentQ) return null;

                    const handleSaveScheme = async (e: React.FormEvent) => {
                      e.preventDefault();
                      try {
                        setActionError(null);
                        await updateQuestionMarkingScheme(activeExam.id, currentQ.id, {
                          title: schemeQuestionTitle || currentQ.title,
                          maxMarks: Number(schemeQuestionMaxMarks) || currentQ.maxMarks,
                          markingDescription: schemeDescriptionText,
                          markingScheme: schemeDescriptionText,
                          markingInstructions: schemeInstructionsText,
                        });
                        setSchemeSuccessMsg(`Marking scheme saved for Q${currentQ.questionNumber}! Connected to Marking Engine.`);
                        setTimeout(() => setSchemeSuccessMsg(null), 4000);
                      } catch (err: any) {
                        setActionError(err?.message || "Failed to save marking scheme.");
                      }
                    };

                    return (
                      <form onSubmit={handleSaveScheme} className="space-y-4 text-xs">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                          <span className="font-bold text-xs text-slate-900 uppercase tracking-wider">
                            Configure Scheme for Q{currentQ.questionNumber}
                          </span>
                          <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px] font-bold">
                            Type: {currentQ.type?.toUpperCase() || "THEORY"}
                          </Badge>
                        </div>

                        {/* Field 1: Question */}
                        <div className="space-y-1">
                          <Label className="font-bold text-slate-800">1. Question (The exact examination question)</Label>
                          <Textarea
                            rows={2}
                            value={schemeQuestionTitle || currentQ.title}
                            onChange={(e) => setSchemeQuestionTitle(e.target.value)}
                            placeholder="Exact examination question text..."
                            className="bg-white text-xs font-medium"
                            required
                          />
                        </div>

                        {/* Field 2: Marks */}
                        <div className="space-y-1">
                          <Label className="font-bold text-slate-800">2. Marks (The maximum marks for the question)</Label>
                          <Input
                            type="number"
                            min={1}
                            value={schemeQuestionMaxMarks || String(currentQ.maxMarks)}
                            onChange={(e) => setSchemeQuestionMaxMarks(e.target.value)}
                            className="bg-white text-xs font-mono w-36"
                            required
                          />
                        </div>

                        {/* Field 3: Marking Scheme Description */}
                        <div className="space-y-1">
                          <Label className="font-bold text-slate-800">
                            3. Marking Scheme Description (An explanation of how the question should be assessed)
                          </Label>
                          <Textarea
                            rows={3}
                            value={schemeDescriptionText}
                            onChange={(e) => setSchemeDescriptionText(e.target.value)}
                            placeholder="e.g. Assess integration skills, application of boundary limits, and algebraic accuracy. Award full marks for clear logical steps."
                            className="bg-white text-xs font-sans"
                            required
                          />
                        </div>

                        {/* Field 4: Marking Instructions */}
                        <div className="space-y-1">
                          <Label className="font-bold text-slate-800">
                            4. Marking Instructions (The step-by-step criteria for awarding marks, including partial credit and mark allocations)
                          </Label>
                          <Textarea
                            rows={5}
                            value={schemeInstructionsText}
                            onChange={(e) => setSchemeInstructionsText(e.target.value)}
                            placeholder={
                              "e.g. Step 1: Correct formula expansion and integration setup (+3 marks).\n" +
                              "Step 2: Correct substitution of boundary limits (+3 marks).\n" +
                              "Step 3: Final simplified answer with units (+4 marks).\n" +
                              "Partial Credit: Award +2 marks if formula is stated correctly but calculation contains arithmetic error."
                            }
                            className="bg-white text-xs font-mono"
                            required
                          />
                        </div>

                        <div className="pt-2 flex justify-end">
                          <Button
                            type="submit"
                            className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-2.5 px-6 rounded-xl shadow-xs"
                          >
                            Save & Retrieve Scheme for Marking
                          </Button>
                        </div>
                      </form>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* QUESTION PAPER PREPARATION & EXPORT TAB */}
      {activeExam && activeTab === "paper_export" && (
        <div className="space-y-6">
          <CandidateQrGenerator
            examName={activeExam.name}
            examCode={activeExam.code}
            subject={activeExam.subject}
            candidates={activeExam.candidates || []}
            examination={activeExam}
            paperConfig={activeExam.paperConfig}
          />
        </div>
      )}

      {/* DIALOG 1: CREATE EXAM */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Create Examination</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Set up a new school examination instance.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateExam} className="space-y-3 pt-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Examination Name</Label>
              <Input
                placeholder="e.g. SHS 3 Final Term Mock"
                value={examName}
                onChange={(e) => setExamName(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Exam Code</Label>
                <Input
                  placeholder="e.g. MOCK-MTH-3"
                  value={examCode}
                  onChange={(e) => setExamCode(e.target.value)}
                  className="text-xs font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Subject</Label>
                <Input
                  placeholder="e.g. Core Mathematics"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Academic Year</Label>
                <Input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Term / Semester</Label>
                <Input value={termSemester} onChange={(e) => setTermSemester(e.target.value)} className="text-xs" />
              </div>
            </div>

            <Button type="submit" className="w-full bg-[#5B3E96] text-white font-bold text-xs py-3 rounded-xl mt-2">
              Save Examination
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 2: IMPORT CANDIDATES */}
      <Dialog open={candidateDialogOpen} onOpenChange={setCandidateDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Import Candidate Roster</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Enter candidate details (One candidate per line: Name, Class, Seat Number, Email). The email is where the student receives their script link and results.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddCandidates} className="space-y-3 pt-2">
            <Textarea
              rows={6}
              value={candidateRawText}
              onChange={(e) => setCandidateRawText(e.target.value)}
              className="text-xs font-mono"
              placeholder={"Kwame Mensah, SHS 3 Science A, IND-2026-0001, kwame@example.com"}
            />
            <Button type="submit" className="w-full bg-[#5B3E96] text-white font-bold text-xs py-3 rounded-xl">
              Import Candidates & Generate QR Codes
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 3: ADD QUESTION */}
      <Dialog open={questionDialogOpen} onOpenChange={setQuestionDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Define Question & Rubric</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Specify maximum marks and rubric constraints for DIPA-matched scheme evaluation.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddQuestion} className="space-y-3 pt-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold">Question Title / Topic</Label>
              <Input
                placeholder="e.g. Quadratic Equation Roots"
                value={qTitle}
                onChange={(e) => setQTitle(e.target.value)}
                className="text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Maximum Marks</Label>
              <Input
                type="number"
                value={qMaxMarks}
                onChange={(e) => setQMaxMarks(e.target.value)}
                className="text-xs font-mono"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Marking Scheme Instructions</Label>
              <Textarea
                rows={3}
                placeholder="Detail breakdown of marks..."
                value={qScheme}
                onChange={(e) => setQScheme(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold">Rubric Constraints (One per line)</Label>
              <Textarea
                rows={3}
                placeholder="Correct expansion (2 marks)&#10;Correct roots (4 marks)"
                value={qRubrics}
                onChange={(e) => setQRubrics(e.target.value)}
                className="text-xs font-mono"
              />
            </div>

            <Button type="submit" className="w-full bg-[#5B3E96] text-white font-bold text-xs py-3 rounded-xl">
              Save Question Rubric
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* DIALOG 4: INVITE STAFF */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Invite Teacher / Examiner</DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Teachers do not pay individually. The Chief Examiner invites them into the school workspace.
            </DialogDescription>
          </DialogHeader>

          {inviteSuccessMsg ? (
            <div className="p-4 rounded-2xl bg-emerald-50 text-emerald-900 text-xs space-y-3">
              <p className="font-bold">{inviteSuccessMsg}</p>
              <div className="p-2.5 bg-white border border-emerald-200 rounded-xl text-[11px] font-mono space-y-1">
                <p className="text-slate-500 font-sans font-bold text-[10px] uppercase">Staff Access Link:</p>
                 <p className="truncate text-emerald-800 font-bold">{window.location.origin}/examiner/auth?examinerId={users.find((user) => user.id === invitedUserId)?.examinerId}</p>
              </div>
              <Button
                onClick={() => {
                   const lastUser = users.find((user) => user.id === invitedUserId);
                  const textToCopy = `Examiner Workspace Invitation\nName: ${lastUser?.name}\nExaminer ID: ${lastUser?.examinerId}\nPIN: ${lastUser?.pin}\nLink: ${window.location.origin}/examiner/auth?examinerId=${lastUser?.examinerId}`;
                  navigator.clipboard?.writeText(textToCopy);
                  alert("Invitation link & credentials copied to clipboard!");
                }}
                variant="outline"
                className="w-full text-xs font-bold py-2 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
              >
                Copy Invitation Link & Credentials
              </Button>
              <Button
                onClick={() => setInviteSuccessMsg(null)}
                className="w-full bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs py-2 rounded-xl"
              >
                Invite Another Teacher
              </Button>
            </div>
          ) : (
            <form onSubmit={handleInviteStaff} className="space-y-3 pt-2">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Teacher Name</Label>
                <Input
                  placeholder="e.g. Mrs. Grace Addo"
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-bold">Assigned Examiner Role</Label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as any)}
                  className="w-full text-xs font-bold border rounded-xl p-2.5 bg-slate-50"
                >
                  <option value="examiner">Subject Examiner (Teacher)</option>
                  <option value="scanner_operator">Scanner Operator</option>
                  <option value="moderator">Senior Moderator</option>
                  <option value="results_officer">Results Officer</option>
                </select>
              </div>

              <Button type="submit" className="w-full bg-[#5B3E96] text-white font-bold text-xs py-3 rounded-xl">
                Generate Examiner Credentials
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* DIALOG: CONFIRM DELETE QUESTION */}
      <Dialog open={Boolean(deleteConfirmQId)} onOpenChange={(open) => !open && setDeleteConfirmQId(null)}>
        <DialogContent className="sm:max-w-md bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-rose-900">Delete Question</DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Are you sure you want to delete this question? This will remove it from the examination scheme and clear any unsubmitted queue items for this question.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-end gap-3 pt-4">
            <Button
              variant="outline"
              size="sm"
              className="text-xs font-bold rounded-xl"
              onClick={() => setDeleteConfirmQId(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl"
              onClick={() => deleteConfirmQId && handleDeleteQuestion(deleteConfirmQId)}
            >
              Confirm Deletion
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* DIALOG 5: QR GENERATOR PREVIEW */}
      <Dialog open={qrDialogOpen} onOpenChange={setQrDialogOpen}>
        <DialogContent className="sm:max-w-4xl bg-[#FAF6F0] p-6 rounded-3xl text-left max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Candidate Admission & QR Slips</DialogTitle>
          </DialogHeader>

          {activeExam && (
            <CandidateQrGenerator
              examName={activeExam.name}
              examCode={activeExam.code}
              subject={activeExam.subject}
              candidates={activeExam.candidates}
            />
          )}
        </DialogContent>
      </Dialog>
    </ExaminerLayout>
  );
}
