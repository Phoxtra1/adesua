import React, { useState } from "react";
import { useExaminer, useOrgExaminations, useOrgUsers } from "@/lib/examinerStore";
import type { ExaminationStatus, ExamType } from "@/lib/types";
import type { ExamMarkingScheme } from "@/lib/examinerStore";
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
import { FileSpreadsheet, PlusCircle, UserPlus } from "lucide-react";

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
  const addMarkingSchemeToExam = useExaminer((s) => s.addMarkingSchemeToExam);
  const updateMarkingScheme = useExaminer((s) => s.updateMarkingScheme);
  const deleteMarkingSchemeFromExam = useExaminer((s) => s.deleteMarkingSchemeFromExam);
  const updateExaminationPaperConfig = useExaminer((s) => s.updateExaminationPaperConfig);
  const deleteQuestionFromExam = useExaminer((s) => s.deleteQuestionFromExam);
  const assignExamStaff = useExaminer((s) => s.assignExamStaff);
  const inviteStaff = useExaminer((s) => s.inviteStaff);
  const users = useOrgUsers();

  // Modal dialog states
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [candidateDialogOpen, setCandidateDialogOpen] = useState(false);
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
  // Candidate-paper options contain no answer key; answer keys belong to the marking scheme.
  const [objOptions, setObjOptions] = useState<{ id: string; text: string }[]>(freshOptions);
  const [optStyle, setOptStyle] = useState<OptionStyle>("alpha");
  const [objInstructions, setObjInstructions] = useState("Circle or select the correct option for each question.");
  // Theory fields
  const [subQText, setSubQText] = useState("");
  const [theoryInstructions, setTheoryInstructions] = useState("Show all working clearly in the spaces provided below each question.");

  // Marking Scheme Setup Editing Form State
  const [schemeEditingQId, setSchemeEditingQId] = useState<string | null>(null);
  const [schemeQuestionTitle, setSchemeQuestionTitle] = useState("");
  const [schemeQuestionLabel, setSchemeQuestionLabel] = useState("1");
  const [schemeQuestionType, setSchemeQuestionType] = useState<"objective" | "theory">("theory");
  const [schemeQuestionMaxMarks, setSchemeQuestionMaxMarks] = useState("10");
  const [schemeDescriptionText, setSchemeDescriptionText] = useState("");
  const [schemeInstructionsText, setSchemeInstructionsText] = useState("");
  const [schemeCorrectOption, setSchemeCorrectOption] = useState("A");
  const [schemeOptionsText, setSchemeOptionsText] = useState("");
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
    if (!activeExam) return;
    if (schemeEditingQId === "new") return;
    const qToEdit = activeExam.markingSchemes?.find((q) => q.id === schemeEditingQId)
      || activeExam.markingSchemes?.[0];
    if (qToEdit && schemeEditingQId !== "new") {
      setSchemeQuestionTitle(qToEdit.title);
      setSchemeQuestionLabel(qToEdit.questionLabel);
      setSchemeQuestionType(qToEdit.type);
      setSchemeQuestionMaxMarks(String(qToEdit.maxMarks));
      setSchemeDescriptionText(qToEdit.markingDescription || qToEdit.markingScheme || "");
      setSchemeInstructionsText(qToEdit.markingInstructions || "");
      setSchemeCorrectOption(qToEdit.correctOption || "A");
      setSchemeOptionsText((qToEdit.options || []).map((option) => `${option.key}. ${option.text}`).join("\n"));
      setSchemeRubricsText((qToEdit.rubrics || []).join("\n"));
    } else {
      setSchemeQuestionTitle("");
      setSchemeQuestionLabel(String((activeExam.markingSchemes?.length || 0) + 1));
      setSchemeQuestionType("theory");
      setSchemeQuestionMaxMarks("10");
      setSchemeDescriptionText("");
      setSchemeInstructionsText("");
      setSchemeCorrectOption("A");
      setSchemeOptionsText("");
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
    if (qType === "objective") {
      const filled = objOptions.filter((o) => o.text.trim().length > 0);
      if (filled.length < 2) { setActionError("Add at least two answer options."); return; }
      finalOptions = filled.map((o, i) => ({ key: optionKey(i, optStyle), text: o.text.trim() }));
    }

    try {
      setActionError(null);
      await addQuestionsToExam(selectedExamId, [
        {
          type: qType,
          title: qTitle,
          maxMarks: Number(qMaxMarks) || (qType === "objective" ? 1 : 10),
          markingScheme: "",
          options: finalOptions,
          subQuestions: qType === "theory" && parsedSubQs.length > 0 ? parsedSubQs : undefined,
          sectionInstructions: qType === "objective" ? objInstructions : theoryInstructions,
        },
      ]);

      // Keep the form open for the next question, ready for consistent entry
      setQTitle("");
      setObjOptions(freshOptions());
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
      questionNumber: Math.max(1, Number(schemeQuestionNumber) || (activeExam.markingSchemes || []).length + 1),
      maxMarks,
      markingDescription: schemeDescriptionText.trim(),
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
        await addMarkingSchemesToExam(activeExam.id, [fields]);
        setSchemeSuccessMsg("Marking scheme saved separately from the candidate examination paper.");
        setSchemeEditingQId("new");
        setSchemeQuestionTitle("");
        setSchemeQuestionNumber(String((Number(schemeQuestionNumber) || (activeExam.markingSchemes || []).length + 1) + 1));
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
      setSchemeQuestionNumber("1");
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
                onClick={() => setActiveTab("marking_scheme")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === "marking_scheme" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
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
          {/* OVERVIEW SUMMARY — candidate questions and grading schemes have separate storage. */}
          <div className="grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Candidate Paper Questions</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{activeExam.questions.length}</p>
              <p className="mt-1 text-xs text-slate-500">Objective and theory questions printed for candidates.</p>
              <Button size="sm" variant="outline" className="mt-4 text-xs" onClick={() => setActiveTab("set_questions")}>Manage Paper Questions</Button>
            </div>
            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Marking Schemes</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{activeExam.markingSchemes?.length || 0}</p>
              <p className="mt-1 text-xs text-slate-500">Independent criteria used to mark captured or uploaded scripts.</p>
              <Button size="sm" variant="outline" className="mt-4 text-xs" onClick={() => setActiveTab("marking_scheme")}>Manage Marking Schemes</Button>
            </div>
            <div className="rounded-2xl border bg-white p-5 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Candidate Roster</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{activeExam.candidates?.length || 0}</p>
              <p className="mt-1 text-xs text-slate-500">Candidates registered for this examination.</p>
              <Button size="sm" variant="outline" className="mt-4 text-xs" onClick={() => setCandidateDialogOpen(true)}>Import Candidates</Button>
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

      {/* CANDIDATE QUESTION SETUP — these questions are printed/exported, never scheme records. */}
      {activeExam && activeTab === "set_questions" && (
        <div className="grid gap-6 xl:grid-cols-12 text-left">
          <section className="xl:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-5">
            <div className="border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">Examination Paper Questions</h3>
              <p className="mt-1 text-xs text-slate-500">Create the questions candidates see on exported papers. Answer keys and marking guidance are saved separately in the Marking Scheme tab.</p>
            </div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex gap-2">
                <Button type="button" variant={qType === "objective" ? "default" : "outline"} size="sm" onClick={() => setQType("objective")} className={qType === "objective" ? "bg-[#5B3E96] text-white" : ""}>Objective</Button>
                <Button type="button" variant={qType === "theory" ? "default" : "outline"} size="sm" onClick={() => setQType("theory")} className={qType === "theory" ? "bg-[#5B3E96] text-white" : ""}>Theory</Button>
              </div>
              <Badge variant="outline">{qType === "objective" ? "Multiple-choice question" : "Written-response question"}</Badge>
            </div>
            <form onSubmit={handleAddQuestion} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs font-bold">Question Text</Label>
                <Textarea rows={3} value={qTitle} onChange={(e) => setQTitle(e.target.value)} placeholder="Enter the question candidates must answer…" required className="text-sm" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Maximum Marks</Label>
                <Input type="number" min={1} value={qMaxMarks} onChange={(e) => setQMaxMarks(e.target.value)} required className="text-xs" />
              </div>
              {qType === "objective" ? (
                <div className="space-y-2 rounded-2xl border bg-slate-50 p-4">
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Answer Options</h4>
                    <p className="text-[11px] text-slate-500">Only option labels and text are printed. The correct answer belongs in the separate marking scheme.</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Option Label Style</Label>
                    <select value={optStyle} onChange={(e) => setOptStyle(e.target.value as OptionStyle)} className="w-full rounded-md border bg-background px-3 py-2 text-xs">
                      <option value="alpha">A, B, C, D</option>
                      <option value="numeric">1, 2, 3, 4</option>
                      <option value="roman">i, ii, iii, iv</option>
                    </select>
                  </div>
                  {objOptions.map((option, index) => (
                    <div key={option.id} className="flex items-center gap-2">
                      <Badge variant="outline" className="min-w-8 justify-center">{optionKey(index, optStyle)}</Badge>
                      <Input value={option.text} onChange={(e) => setObjOptions((prev) => prev.map((item) => item.id === option.id ? { ...item, text: e.target.value } : item))} placeholder={`Option ${optionKey(index, optStyle)}`} className="text-xs" />
                      {objOptions.length > 2 && <Button type="button" size="sm" variant="ghost" className="text-rose-600" onClick={() => setObjOptions((prev) => prev.filter((item) => item.id !== option.id))}>Remove</Button>}
                    </div>
                  ))}
                  <Button type="button" size="sm" variant="outline" onClick={() => setObjOptions((prev) => [...prev, { id: `o${Date.now()}`, text: "" }])}>+ Add Option</Button>
                  <Textarea rows={2} value={objInstructions} onChange={(e) => setObjInstructions(e.target.value)} placeholder="Instructions printed above objective questions" className="text-xs" />
                </div>
              ) : (
                <div className="space-y-2 rounded-2xl border bg-slate-50 p-4">
                  <Label className="text-xs font-bold">Sub-questions / parts (one per line)</Label>
                  <Textarea rows={5} value={subQText} onChange={(e) => setSubQText(e.target.value)} placeholder={"(a) First part (2 marks)\n(b) Second part (8 marks)"} className="text-xs font-mono" />
                  <Textarea rows={2} value={theoryInstructions} onChange={(e) => setTheoryInstructions(e.target.value)} placeholder="Candidate instructions printed with theory questions" className="text-xs" />
                </div>
              )}
              <div className="flex justify-end">
                <Button type="submit" className="bg-[#5B3E96] text-white font-bold text-xs">Save Paper Question</Button>
              </div>
            </form>
          </section>
          <section className="xl:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">Saved Paper Questions ({activeExam.questions.length})</h3>
              <p className="mt-1 text-xs text-slate-500">This list controls the content exported for candidates.</p>
            </div>
            {activeExam.questions.length === 0 ? (
              <div className="rounded-2xl border border-dashed p-8 text-center text-sm text-slate-500">
                <FileSpreadsheet className="mx-auto mb-3 h-8 w-8 text-slate-400" />
                No paper questions have been added yet. Choose Objective or Theory and enter the first question.
              </div>
            ) : (
              <div className="max-h-[720px] space-y-3 overflow-y-auto pr-1">
                {activeExam.questions.map((question, index) => (
                  <div key={question.id} className="rounded-2xl border p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Question {question.questionNumber || index + 1} · {question.type || "theory"}</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm font-semibold text-slate-900">{question.title}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0">{question.maxMarks} marks</Badge>
                    </div>
                    {question.type === "objective" && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(question.options || []).map((option) => <p key={option.key} className="rounded-lg bg-slate-50 p-2 text-xs"><strong>{option.key}.</strong> {option.text}</p>)}
                      </div>
                    )}
                    {question.type === "theory" && (question.subQuestions || []).length > 0 && (
                      <div className="space-y-1 text-xs text-slate-600">
                        {(question.subQuestions || []).map((part) => <p key={part.id}>{part.label} {part.text} ({part.maxMarks} marks)</p>)}
                      </div>
                    )}
                    <div className="flex justify-end">
                      <Button type="button" size="sm" variant="ghost" className="text-xs text-rose-600" onClick={() => setDeleteConfirmQId(question.id)}>Delete Question</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* INDEPENDENT MARKING SCHEME WORKSPACE — never writes to candidate paper questions. */}
      {activeExam && activeTab === "marking_scheme" && (
        <div className="grid gap-6 xl:grid-cols-12 text-left">
          <section className="xl:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
            <div className="border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">Saved Marking Schemes ({activeExam.markingSchemes?.length || 0})</h3>
              <p className="mt-1 text-xs text-slate-500">These records guide marking of captured or uploaded answer scripts. Editing them does not change the printed question paper.</p>
              <Button type="button" size="sm" className="mt-3 bg-[#5B3E96] text-white" onClick={() => {
                setSchemeEditingQId("new");
                setSchemeQuestionTitle("");
                setSchemeQuestionLabel(String((activeExam.markingSchemes?.length || 0) + 1));
                setSchemeQuestionType("theory");
                setSchemeQuestionMaxMarks("10");
                setSchemeDescriptionText("");
                setSchemeInstructionsText("");
                setSchemeCorrectOption("A");
                setSchemeOptionsText("");
                setSchemeRubricsText("");
                setSchemeSuccessMsg(null);
              }}>+ Add Marking Scheme</Button>
            </div>
            {schemeSuccessMsg && <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">{schemeSuccessMsg}</p>}
            {(activeExam.markingSchemes || []).length === 0 ? (
              <div className="rounded-2xl border border-dashed p-7 text-center text-sm text-slate-500">
                No marking schemes have been saved. Add a scheme here independently of the candidate question paper.
              </div>
            ) : (
              <div className="max-h-[660px] space-y-2 overflow-y-auto pr-1">
                {(activeExam.markingSchemes || []).map((scheme) => (
                  <div key={scheme.id} className={`rounded-2xl border p-3.5 ${schemeEditingQId === scheme.id ? "border-[#5B3E96] bg-purple-50" : "bg-white"}`}>
                    <button type="button" className="w-full text-left" onClick={() => setSchemeEditingQId(scheme.id)}>
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-500">Question {scheme.questionLabel} · {scheme.type}</p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">{scheme.title}</p>
                        </div>
                        <Badge variant="outline">{scheme.maxMarks} marks</Badge>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs text-slate-600">{scheme.markingDescription || scheme.markingScheme || "No description saved."}</p>
                    </button>
                    <div className="flex justify-end pt-2">
                      <Button type="button" size="sm" variant="ghost" className="text-xs text-rose-600" onClick={async () => {
                        try {
                          setActionError(null);
                          await deleteMarkingSchemeFromExam(activeExam.id, scheme.id);
                          if (schemeEditingQId === scheme.id) setSchemeEditingQId("new");
                          setSchemeSuccessMsg("Marking scheme deleted.");
                        } catch (error: any) { setActionError(error?.message || "The marking scheme could not be deleted."); }
                      }}>Delete Scheme</Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="xl:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-5">
            <div className="border-b pb-3">
              <h3 className="font-serif text-lg font-bold text-slate-900">{schemeEditingQId && schemeEditingQId !== "new" ? "Edit Marking Scheme" : "Create Marking Scheme"}</h3>
              <p className="mt-1 text-xs text-slate-500">Use the question number/label to keep the scheme organized. This is an independent marking record, not a printable paper question.</p>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!schemeQuestionTitle.trim()) { setActionError("Enter a question reference or title for this marking scheme."); return; }
              const maxMarks = Number(schemeQuestionMaxMarks);
              if (!Number.isFinite(maxMarks) || maxMarks <= 0) { setActionError("Maximum marks must be greater than zero."); return; }
              const options = schemeOptionsText.split("\n").map((line) => line.trim()).filter(Boolean).map((line, index) => {
                const match = line.match(/^([A-Za-z0-9]+)[.)\-:]?\s+(.*)$/);
                return match ? { key: match[1].toUpperCase(), text: match[2].trim() } : { key: optionKey(index, "alpha"), text: line };
              });
              const payload: Omit<ExamMarkingScheme, "id" | "examId"> = {
                questionLabel: schemeQuestionLabel.trim() || String((activeExam.markingSchemes?.length || 0) + 1),
                type: schemeQuestionType,
                title: schemeQuestionTitle.trim(),
                maxMarks,
                markingScheme: schemeDescriptionText.trim(),
                markingDescription: schemeDescriptionText.trim(),
                markingInstructions: schemeInstructionsText.trim(),
                rubrics: schemeRubricsText.split("\n").map((line) => line.trim()).filter(Boolean),
                options: schemeQuestionType === "objective" ? options : undefined,
                correctOption: schemeQuestionType === "objective" ? schemeCorrectOption.trim().toUpperCase() : undefined,
              };
              try {
                setActionError(null);
                if (schemeEditingQId && schemeEditingQId !== "new" && (activeExam.markingSchemes || []).some((scheme) => scheme.id === schemeEditingQId)) {
                  await updateMarkingScheme(activeExam.id, schemeEditingQId, payload);
                  setSchemeSuccessMsg("Marking scheme saved. It remains separate from the candidate paper.");
                } else {
                  await addMarkingSchemeToExam(activeExam.id, payload);
                  setSchemeSuccessMsg("Marking scheme added and saved for script marking.");
                }
                setSchemeEditingQId("new");
                setSchemeQuestionTitle("");
                setSchemeQuestionLabel(String((activeExam.markingSchemes?.length || 0) + 2));
                setSchemeQuestionType("theory");
                setSchemeQuestionMaxMarks("10");
                setSchemeDescriptionText("");
                setSchemeInstructionsText("");
                setSchemeCorrectOption("A");
                setSchemeOptionsText("");
                setSchemeRubricsText("");
              } catch (error: any) { setActionError(error?.message || "The marking scheme could not be saved."); }
            }} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Question Number / Label</Label>
                  <Input value={schemeQuestionLabel} onChange={(e) => setSchemeQuestionLabel(e.target.value)} placeholder="e.g. 1, 2(a), Section B-1" required className="text-xs" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs font-bold">Scheme Type</Label>
                  <select value={schemeQuestionType} onChange={(e) => setSchemeQuestionType(e.target.value as "objective" | "theory")} className="w-full rounded-md border bg-background px-3 py-2 text-xs">
                    <option value="objective">Objective</option>
                    <option value="theory">Theory</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Question Reference / Title</Label>
                <Textarea rows={2} value={schemeQuestionTitle} onChange={(e) => setSchemeQuestionTitle(e.target.value)} placeholder="Question text or a clear reference for the marker…" required className="text-sm" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Maximum Marks</Label>
                <Input type="number" min={1} value={schemeQuestionMaxMarks} onChange={(e) => setSchemeQuestionMaxMarks(e.target.value)} required className="text-xs" />
              </div>
              {schemeQuestionType === "objective" && (
                <div className="space-y-3 rounded-2xl border bg-slate-50 p-4">
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Correct Option Key</Label>
                    <Input value={schemeCorrectOption} onChange={(e) => setSchemeCorrectOption(e.target.value)} placeholder="A" required className="text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-bold">Option Reference (one per line; optional)</Label>
                    <Textarea rows={3} value={schemeOptionsText} onChange={(e) => setSchemeOptionsText(e.target.value)} placeholder={"A. First option\nB. Second option\nC. Third option\nD. Fourth option"} className="text-xs font-mono" />
                  </div>
                </div>
              )}
              <div className="space-y-1">
                <Label className="text-xs font-bold">Marking Scheme Description</Label>
                <Textarea rows={3} value={schemeDescriptionText} onChange={(e) => setSchemeDescriptionText(e.target.value)} placeholder="Explain the correct response or assessment criteria." className="text-xs" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Marking Instructions / Step Marks</Label>
                <Textarea rows={4} value={schemeInstructionsText} onChange={(e) => setSchemeInstructionsText(e.target.value)} placeholder={"Step 1: Correct formula (2 marks)\nStep 2: Correct substitution (3 marks)\nStep 3: Final answer (5 marks)"} className="text-xs font-mono" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs font-bold">Rubric Criteria (one per line, optional)</Label>
                <Textarea rows={3} value={schemeRubricsText} onChange={(e) => setSchemeRubricsText(e.target.value)} placeholder={"Correct method (2 marks)\nAccurate working (3 marks)\nCorrect final answer (5 marks)"} className="text-xs" />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => {
                  setSchemeEditingQId("new");
                  setSchemeQuestionTitle("");
                  setSchemeQuestionLabel(String((activeExam.markingSchemes?.length || 0) + 1));
                  setSchemeQuestionType("theory");
                  setSchemeQuestionMaxMarks("10");
                  setSchemeDescriptionText("");
                  setSchemeInstructionsText("");
                  setSchemeCorrectOption("A");
                  setSchemeOptionsText("");
                  setSchemeRubricsText("");
                }}>Clear Form</Button>
                <Button type="submit" className="bg-[#5B3E96] text-white font-bold text-xs">Save Marking Scheme</Button>
              </div>
            </form>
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
              candidates={activeExam.candidates || []}
              examination={activeExam}
              paperConfig={activeExam.paperConfig}
              onUpdatePaperConfig={(config) => updateExaminationPaperConfig(activeExam.id, config)}
            />
          )}
        </DialogContent>
      </Dialog>
    </ExaminerLayout>
  );
}
