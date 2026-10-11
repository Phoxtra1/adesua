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
  const addMarkingSchemesToExam = useExaminer((s) => s.addMarkingSchemesToExam);
  const updateMarkingScheme = useExaminer((s) => s.updateMarkingScheme);
  const deleteMarkingScheme = useExaminer((s) => s.deleteMarkingScheme);
  const updateExaminationPaperConfig = useExaminer((s) => s.updateExaminationPaperConfig);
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
  const [activeTab, setActiveTab] = useState<"overview" | "set_questions" | "marking_schemes" | "paper_export">("overview");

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
  const [subQText, setSubQText] = useState("");
  const [theoryInstructions, setTheoryInstructions] = useState("Show all working clearly in the spaces provided below each question.");

  // Marking Scheme Setup Editing Form State
  const [schemeEditingQId, setSchemeEditingQId] = useState<string | null>(null);
  const [schemeQuestionTitle, setSchemeQuestionTitle] = useState("");
  const [schemeQuestionMaxMarks, setSchemeQuestionMaxMarks] = useState("10");
  const [schemeDescriptionText, setSchemeDescriptionText] = useState("");
  const [schemeInstructionsText, setSchemeInstructionsText] = useState("");
  const [schemeType, setSchemeType] = useState<"objective" | "theory">("theory");
  const [schemeCorrectOption, setSchemeCorrectOption] = useState("A");
  const [schemeRubricsText, setSchemeRubricsText] = useState("");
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

  React.useEffect(() => {
    if (!activeExam || schemeEditingQId === "new") return;
    const schemes = activeExam.markingSchemes || [];
    const selectedScheme = schemes.find((scheme) => scheme.id === schemeEditingQId) || schemes[0];
    if (selectedScheme) {
      setSchemeQuestionTitle(selectedScheme.title);
      setSchemeQuestionMaxMarks(String(selectedScheme.maxMarks));
      setSchemeDescriptionText(selectedScheme.markingDescription || "");
      setSchemeInstructionsText(selectedScheme.markingInstructions || "");
      setSchemeType(selectedScheme.type);
      setSchemeCorrectOption(selectedScheme.correctOption || "A");
      setSchemeRubricsText((selectedScheme.rubrics || []).join("\n"));
      if (!schemeEditingQId) setSchemeEditingQId(selectedScheme.id);
    } else {
      setSchemeQuestionTitle("");
      setSchemeQuestionMaxMarks("10");
      setSchemeDescriptionText("");
      setSchemeInstructionsText("");
      setSchemeType("theory");
      setSchemeCorrectOption("A");
      setSchemeRubricsText("");
    }
  }, [schemeEditingQId, activeExam?.id, activeExam?.markingSchemes?.length]);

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
        markingSchemes: [],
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
      setSubQText("");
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

  const handleSaveMarkingScheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeExam || !schemeQuestionTitle.trim()) return;
    const maxMarks = Number(schemeQuestionMaxMarks);
    if (!Number.isFinite(maxMarks) || maxMarks <= 0) {
      setActionError("Maximum marks must be greater than zero.");
      return;
    }
    if (schemeType === "objective" && !schemeCorrectOption.trim()) {
      setActionError("Enter the correct option or answer key for this objective scheme.");
      return;
    }
    const fields = {
      type: schemeType,
      title: schemeQuestionTitle.trim(),
      maxMarks,
      markingDescription: schemeDescriptionText.trim() || (schemeType === "objective" ? `Correct option: ${schemeCorrectOption.trim().toUpperCase()}` : ""),
      markingInstructions: schemeInstructionsText.trim(),
      rubrics: schemeRubricsText.split("\n").map((line) => line.trim()).filter(Boolean),
      correctOption: schemeType === "objective" ? schemeCorrectOption.trim().toUpperCase() : undefined,
    };
    try {
      setActionError(null);
      if (schemeEditingQId && schemeEditingQId !== "new") {
        await updateMarkingScheme(activeExam.id, schemeEditingQId, fields);
        setSchemeSuccessMsg("Marking scheme updated. Existing marking items now use these saved criteria.");
      } else {
        await addMarkingSchemesToExam(activeExam.id, [{ ...fields, questionNumber: (activeExam.markingSchemes || []).length + 1 }]);
        setSchemeSuccessMsg("Marking scheme saved separately from the candidate examination paper.");
        setSchemeEditingQId("new");
        setSchemeQuestionTitle("");
        setSchemeQuestionMaxMarks("10");
        setSchemeDescriptionText("");
        setSchemeInstructionsText("");
        setSchemeType("theory");
        setSchemeCorrectOption("A");
        setSchemeRubricsText("");
      }
    } catch (error: any) {
      setActionError(error?.message || "The marking scheme could not be saved.");
    }
  };

  const handleDeleteMarkingScheme = async (schemeId: string) => {
    if (!activeExam) return;
    try {
      await deleteMarkingScheme(activeExam.id, schemeId);
      setSchemeSuccessMsg("Marking scheme deleted. Previously captured marking records have been retained.");
      setSchemeEditingQId("new");
      setSchemeQuestionTitle("");
      setSchemeQuestionMaxMarks("10");
      setSchemeDescriptionText("");
      setSchemeInstructionsText("");
      setSchemeType("theory");
      setSchemeCorrectOption("A");
      setSchemeRubricsText("");
    } catch (error: any) {
      setActionError(error?.message || "The marking scheme could not be deleted.");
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
                onClick={() => setActiveTab("marking_schemes")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "marking_schemes" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Marking Scheme ({activeExam.markingSchemes?.length || 0})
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
        <div className="space-y-6 text-left">
          <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-900">{activeExam.name}</h3>
              <p className="text-xs text-slate-500 mt-1">Paper questions and marking criteria are managed independently. Candidate papers contain only examination content; marking instructions are stored for script assessment.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <button onClick={() => setActiveTab("set_questions")} className="rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-left hover:border-blue-300">
                <span className="block text-xs font-bold text-blue-900">Candidate Paper Questions</span>
                <span className="block text-2xl font-bold text-blue-950 mt-1">{activeExam.questions.length}</span>
                <span className="block text-xs text-blue-800 mt-1">Objective and theory questions</span>
              </button>
              <button onClick={() => setActiveTab("marking_schemes")} className="rounded-2xl border border-amber-100 bg-amber-50/60 p-4 text-left hover:border-amber-300">
                <span className="block text-xs font-bold text-amber-900">Independent Marking Schemes</span>
                <span className="block text-2xl font-bold text-amber-950 mt-1">{activeExam.markingSchemes?.length || 0}</span>
                <span className="block text-xs text-amber-800 mt-1">Used for captured or uploaded scripts</span>
              </button>
              <button onClick={() => setActiveTab("paper_export")} className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 text-left hover:border-purple-300">
                <span className="block text-xs font-bold text-purple-900">Paper Preparation</span>
                <span className="block text-2xl font-bold text-purple-950 mt-1">{activeExam.candidates?.length || 0}</span>
                <span className="block text-xs text-purple-800 mt-1">Customize, preview and print papers</span>
              </button>
            </div>
          </div>

          {/* LOWER SECTION: CANDIDATE ROSTER & STAFF MANAGEMENT */}
          <div className="grid gap-6 lg:grid-cols-12 text-left">
            <div className="lg:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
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

            <div className="lg:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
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

      {/* CANDIDATE-FACING EXAMINATION QUESTION BUILDER */}
      {activeExam && activeTab === "set_questions" && (
        <div className="grid gap-6 xl:grid-cols-12 text-left">
          <section className="xl:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-5">
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Set Examination Questions</h3>
              <p className="text-xs text-slate-500 mt-1">These questions appear on the paper exported for candidates. Marking descriptions and examiner instructions are not entered here.</p>
            </div>

            {actionError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{actionError}</div>
            )}

            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Question Format</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setQType("objective")} className={`rounded-xl border p-3 text-sm font-bold ${qType === "objective" ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96]" : "border-slate-200 text-slate-600"}`}>
                    Objective / Multiple Choice
                  </button>
                  <button type="button" onClick={() => setQType("theory")} className={`rounded-xl border p-3 text-sm font-bold ${qType === "theory" ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96]" : "border-slate-200 text-slate-600"}`}>
                    Theory / Written
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Question Text</Label>
                <Textarea rows={3} value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="Enter the exact question candidates must answer." className="text-sm" required />
              </div>

              <div className="space-y-1.5 max-w-48">
                <Label className="text-xs font-bold">Maximum Marks</Label>
                <Input type="number" min={1} step={1} value={qMaxMarks} onChange={(e) => setQMaxMarks(e.target.value)} className="text-sm" required />
              </div>

              {qType === "objective" ? (
                <div className="space-y-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-4">
                  <div>
                    <Label className="text-xs font-bold text-blue-950">Answer Options</Label>
                    <p className="text-[11px] text-blue-800 mt-1">Enter at least two options and select the correct answer for assessment. The selected answer key is not printed on the candidate paper.</p>
                  </div>
                  <div className="space-y-2">
                    {objOptions.map((option, index) => (
                      <div key={option.id} className="flex items-center gap-2">
                        <input type="radio" name="correct-paper-answer" checked={correctIdx === index} onChange={() => setCorrectIdx(index)} aria-label={`Set option ${optionKey(index, optStyle)} as correct answer`} className="h-4 w-4 accent-[#5B3E96]" />
                        <span className="w-6 text-xs font-bold text-slate-600">{optionKey(index, optStyle)}.</span>
                        <Input value={option.text} onChange={(e) => setObjOptions((prev) => prev.map((item) => item.id === option.id ? { ...item, text: e.target.value } : item))} placeholder={`Option ${optionKey(index, optStyle)}`} className="h-9 text-xs bg-white" />
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Optional Sub-questions / Parts</Label>
                  <Textarea rows={4} value={subQText} onChange={(e) => setSubQText(e.target.value)} placeholder={"(a) First part of the question (2 marks)\n(b) Second part of the question (8 marks)"} className="text-xs font-mono" />
                  <p className="text-[11px] text-slate-500">Enter one part per line. Leave blank for a single theory question.</p>
                </div>
              )}

              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Instructions for Candidates</Label>
                <Textarea rows={2} value={qType === "objective" ? objInstructions : theoryInstructions} onChange={(e) => qType === "objective" ? setObjInstructions(e.target.value) : setTheoryInstructions(e.target.value)} className="text-xs" />
              </div>

              <Button type="submit" className="w-full bg-[#5B3E96] text-white font-bold text-sm py-3 rounded-xl">
                <PlusCircle className="h-4 w-4 mr-2" /> Add Question to Candidate Paper
              </Button>
            </form>
          </section>

          <section className="xl:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3 border-b pb-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900">Candidate Paper Questions ({activeExam.questions.length})</h3>
                <p className="text-xs text-slate-500 mt-1">Only these question records are used to assemble the examination paper.</p>
              </div>
              <Badge variant="outline" className="text-xs">{activeExam.totalMarks || activeExam.questions.reduce((sum, question) => sum + question.maxMarks, 0)} Total Marks</Badge>
            </div>

            {activeExam.questions.length === 0 ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center">
                <FileSpreadsheet className="h-8 w-8 mx-auto text-slate-300" />
                <h4 className="mt-3 text-sm font-bold text-slate-800">No examination questions yet</h4>
                <p className="mt-1 text-xs text-slate-500">Add an objective or theory question using the form.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[780px] overflow-y-auto pr-1">
                {activeExam.questions.map((question, index) => (
                  <div key={question.id} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={question.type === "objective" ? "bg-blue-100 text-blue-800 border-none" : "bg-purple-100 text-purple-800 border-none"}>{question.type === "objective" ? "OBJECTIVE" : "THEORY"}</Badge>
                          <span className="text-xs text-slate-500">Question {question.questionNumber || index + 1} · {question.maxMarks} marks</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-900 whitespace-pre-wrap">{question.title}</p>
                      </div>
                      <Button type="button" size="sm" variant="outline" className="shrink-0 text-xs text-rose-700 border-rose-200" onClick={() => setDeleteConfirmQId(question.id)}>Delete</Button>
                    </div>
                    {question.type === "objective" && (question.options || []).length > 0 && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(question.options || []).map((option) => (
                          <div key={option.key} className="rounded-lg border bg-slate-50 p-2 text-xs"><strong>{option.key}.</strong> {option.text}</div>
                        ))}
                      </div>
                    )}
                    {question.type !== "objective" && (question.subQuestions || []).length > 0 && (
                      <div className="space-y-1 pl-3 border-l-2 border-slate-200">
                        {(question.subQuestions || []).map((part) => <p key={part.id} className="text-xs text-slate-600">{part.label} {part.text} ({part.maxMarks} marks)</p>)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            <Button type="button" variant="outline" onClick={() => setActiveTab("paper_export")} className="w-full text-xs font-bold">Continue to Paper Preparation & Export</Button>
          </section>
        </div>
      )}

      {/* INDEPENDENT MARKING SCHEME BUILDER — NOT PART OF CANDIDATE PAPER */}
      {activeExam && activeTab === "marking_schemes" && (
        <div className="grid gap-6 xl:grid-cols-12 text-left">
          <section className="xl:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-5">
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-900">Marking Scheme Setup</h3>
              <p className="text-xs text-slate-500 mt-1">Enter the criteria markers use against already captured or uploaded scripts. Saving here does not add, change, or remove a question from the candidate paper.</p>
            </div>
            {schemeSuccessMsg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{schemeSuccessMsg}</div>}
            {actionError && <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">{actionError}</div>}

            <form onSubmit={handleSaveMarkingScheme} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Scheme Type</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setSchemeType("objective")} className={`rounded-xl border p-2.5 text-xs font-bold ${schemeType === "objective" ? "border-amber-500 bg-amber-50 text-amber-900" : "border-slate-200 text-slate-600"}`}>Objective</button>
                  <button type="button" onClick={() => setSchemeType("theory")} className={`rounded-xl border p-2.5 text-xs font-bold ${schemeType === "theory" ? "border-amber-500 bg-amber-50 text-amber-900" : "border-slate-200 text-slate-600"}`}>Theory</button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Question / Scheme Reference</Label>
                <Textarea rows={2} value={schemeQuestionTitle} onChange={(e) => setSchemeQuestionTitle(e.target.value)} placeholder="Enter the exact question text or question number being marked." className="text-sm" required />
              </div>
              <div className="space-y-1.5 max-w-48">
                <Label className="text-xs font-bold">Maximum Marks</Label>
                <Input type="number" min={1} value={schemeQuestionMaxMarks} onChange={(e) => setSchemeQuestionMaxMarks(e.target.value)} className="text-sm" required />
              </div>
              {schemeType === "objective" && (
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold">Correct Option / Answer Key</Label>
                  <Input value={schemeCorrectOption} onChange={(e) => setSchemeCorrectOption(e.target.value)} placeholder="e.g. B" className="text-sm" required />
                  <p className="text-[11px] text-slate-500">This answer key is visible only in the marking scheme and marking workspace.</p>
                </div>
              )}
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Marking Description</Label>
                <Textarea rows={3} value={schemeDescriptionText} onChange={(e) => setSchemeDescriptionText(e.target.value)} placeholder="Describe what a correct answer must demonstrate." className="text-xs" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Mark Allocation / Step Instructions</Label>
                <Textarea rows={5} value={schemeInstructionsText} onChange={(e) => setSchemeInstructionsText(e.target.value)} placeholder={"Step 1: Correct method (+2 marks).\nStep 2: Correct working (+3 marks).\nStep 3: Final answer (+5 marks).\nPartial credit: state when it is awarded."} className="text-xs font-mono" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Assessment Criteria (Optional, one per line)</Label>
                <Textarea rows={3} value={schemeRubricsText} onChange={(e) => setSchemeRubricsText(e.target.value)} placeholder={"Correct formula (2 marks)\nValid substitution (3 marks)\nCorrect final answer (5 marks)"} className="text-xs font-mono" />
              </div>
              <div className="flex gap-2">
                <Button type="submit" className="flex-1 bg-[#5B3E96] text-white font-bold text-sm py-3 rounded-xl">{schemeEditingQId && schemeEditingQId !== "new" ? "Update Marking Scheme" : "Save Marking Scheme"}</Button>
                <Button type="button" variant="outline" onClick={() => { setSchemeEditingQId("new"); setSchemeQuestionTitle(""); setSchemeQuestionMaxMarks("10"); setSchemeDescriptionText(""); setSchemeInstructionsText(""); setSchemeType("theory"); setSchemeCorrectOption("A"); setSchemeRubricsText(""); setSchemeSuccessMsg(null); setActionError(null); }}>New</Button>
              </div>
            </form>
          </section>

          <section className="xl:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">Saved Marking Schemes ({activeExam.markingSchemes?.length || 0})</h3>
              <p className="text-xs text-slate-500 mt-1">Independent from the {activeExam.questions.length} candidate paper questions. New schemes are also added to the queue for scripts already captured.</p>
            </div>
            {(!activeExam.markingSchemes || activeExam.markingSchemes.length === 0) ? (
              <div className="rounded-2xl border-2 border-dashed border-slate-200 p-10 text-center">
                <CheckCircle2 className="h-8 w-8 mx-auto text-slate-300" />
                <h4 className="mt-3 text-sm font-bold text-slate-800">No marking schemes saved yet</h4>
                <p className="mt-1 text-xs text-slate-500">Add a separate objective answer key or theory marking guide on the left.</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[780px] overflow-y-auto pr-1">
                {activeExam.markingSchemes.map((scheme) => (
                  <div key={scheme.id} className={`rounded-2xl border p-4 space-y-3 ${schemeEditingQId === scheme.id ? "border-amber-300 bg-amber-50/40" : "border-slate-200"}`}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className={scheme.type === "objective" ? "bg-blue-100 text-blue-800 border-none" : "bg-amber-100 text-amber-800 border-none"}>{scheme.type === "objective" ? "OBJECTIVE SCHEME" : "THEORY SCHEME"}</Badge>
                          <span className="text-xs text-slate-500">Q{scheme.questionNumber} · {scheme.maxMarks} marks</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-900 whitespace-pre-wrap">{scheme.title}</p>
                        {scheme.type === "objective" && <p className="mt-1 text-xs text-slate-600">Answer key: {scheme.correctOption || "Not set"}</p>}
                        {scheme.markingDescription && <p className="mt-2 text-xs text-slate-600 whitespace-pre-wrap">{scheme.markingDescription}</p>}
                        {scheme.markingInstructions && <p className="mt-2 text-xs text-slate-500 whitespace-pre-wrap">{scheme.markingInstructions}</p>}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <Button type="button" size="sm" variant="outline" className="text-xs" onClick={() => { setSchemeEditingQId(scheme.id); setSchemeSuccessMsg(null); setActionError(null); }}>Edit</Button>
                        <Button type="button" size="sm" variant="outline" className="text-xs text-rose-700 border-rose-200" onClick={() => { if (window.confirm("Delete this marking scheme? Previously captured marking records will be retained.")) void handleDeleteMarkingScheme(scheme.id); }}>Delete</Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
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
            onUpdatePaperConfig={(config) => updateExaminationPaperConfig(activeExam.id, config)}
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
