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

export default function ExamManagement() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const examinations = useOrgExaminations();
  const createExamination = useExaminer((s) => s.createExamination);
  const updateExaminationStatus = useExaminer((s) => s.updateExaminationStatus);
  const addCandidatesToExam = useExaminer((s) => s.addCandidatesToExam);
  const addQuestionsToExam = useExaminer((s) => s.addQuestionsToExam);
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
    "Kwame Mensah, SHS 3 Science A, A-01\nAbena Osei, SHS 3 Science A, A-02\nKofi Boateng, SHS 3 Science A, A-03"
  );

  // Question Form
  const [qTitle, setQTitle] = useState("");
  const [qMaxMarks, setQMaxMarks] = useState("10");
  const [qScheme, setQScheme] = useState("");
  const [qRubrics, setQRubrics] = useState("");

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
      };
    });

    try { await addCandidatesToExam(selectedExamId, candidateList); setCandidateDialogOpen(false); }
    catch (error: any) { setActionError(error?.message || "Candidates could not be saved."); }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId || !qTitle) return;

    try { await addQuestionsToExam(selectedExamId, [
      {
        title: qTitle,
        maxMarks: Number(qMaxMarks) || 10,
        markingScheme: qScheme,
        rubrics: qRubrics ? qRubrics.split("\n").filter((r) => r.trim().length > 0) : [],
      },
    ]);

    setQuestionDialogOpen(false);
    setQTitle("");
    setQScheme("");
    setQRubrics("");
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
            <span className="text-xs font-bold text-slate-600">Lifecycle Status:</span>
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

      {activeExam && (
        <div className="grid gap-6 lg:grid-cols-12 text-left">
          {/* Exam Details & Rubric Config */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b pb-3">
                <h3 className="font-serif text-base font-bold text-slate-900">
                  Question Rubrics & Marking Scheme ({activeExam.questions.length})
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs font-bold text-[#5B3E96] border-purple-200 bg-purple-50"
                  onClick={() => setQuestionDialogOpen(true)}
                >
                  + Add Question & Rubric
                </Button>
              </div>

              {activeExam.questions.length === 0 ? (
                <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
                  No questions configured yet. Click above to define questions and marking rubrics.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeExam.questions.map((q) => (
                    <div key={q.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Q{q.questionNumber}. {q.title}</span>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-purple-100 text-[#5B3E96] border-none text-[10px]">
                            Max: {q.maxMarks} Marks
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
                      {q.rubrics && q.rubrics.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {q.rubrics.map((r, idx) => (
                            <Badge key={idx} variant="outline" className="text-[9px] bg-white">
                              ✓ {r}
                            </Badge>
                          ))}
                        </div>
                      )}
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
                    Candidate Roster ({activeExam.candidates.length})
                  </h3>
                  <p className="text-xs text-slate-500">Each candidate is assigned a machine QR ID.</p>
                </div>
                <div className="flex gap-2">
                  {activeExam.candidates.length > 0 && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs font-bold text-[#5B3E96]"
                      onClick={() => setQrDialogOpen(true)}
                    >
                      <QrCode className="h-4 w-4 mr-1" /> View QR Slips
                    </Button>
                  )}
                  <Button
                    size="sm"
                    className="bg-[#5B3E96] text-white font-bold text-xs"
                    onClick={() => setCandidateDialogOpen(true)}
                  >
                    + Import Roster
                  </Button>
                </div>
              </div>

              {activeExam.candidates.length === 0 ? (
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
                          ID: {cand.candidateId} · {cand.classLevel}
                        </span>
                      </div>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        Seat: {cand.seatNumber || "Unassigned"}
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
              {activeExam && (
                <div className="border-t pt-4 space-y-3">
                  <h4 className="text-xs font-bold text-foreground">Exam assignments</h4>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <Label className="text-xs">Markers</Label>
                      <select multiple value={assignedMarkers.length ? assignedMarkers : activeExam.assignedExaminerIds || []} onChange={(e) => setAssignedMarkers(Array.from(e.target.selectedOptions, (option) => option.value))} className="mt-1 min-h-24 w-full rounded-md border bg-background p-2 text-xs text-foreground">
                        {users.filter((user) => user.role === "examiner").map((user) => <option key={user.id} value={user.examinerId}>{user.name} ({user.examinerId})</option>)}
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs">Moderators</Label>
                      <select multiple value={assignedModerators.length ? assignedModerators : activeExam.assignedModeratorIds || []} onChange={(e) => setAssignedModerators(Array.from(e.target.selectedOptions, (option) => option.value))} className="mt-1 min-h-24 w-full rounded-md border bg-background p-2 text-xs text-foreground">
                        {users.filter((user) => user.role === "moderator" || user.role === "chief_examiner").map((user) => <option key={user.id} value={user.examinerId}>{user.name} ({user.examinerId})</option>)}
                      </select>
                    </div>
                  </div>
                  <Button size="sm" onClick={() => void assignExamStaff(activeExam.id, assignedMarkers.length ? assignedMarkers : activeExam.assignedExaminerIds || [], assignedModerators.length ? assignedModerators : activeExam.assignedModeratorIds || []).catch((error) => setActionError(error?.message || "Assignments could not be saved."))}>Save assignments</Button>
                </div>
              )}
            </div>
          </div>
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
              Enter candidate details (One candidate per line: Name, Class, Seat Number)
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddCandidates} className="space-y-3 pt-2">
            <Textarea
              rows={6}
              value={candidateRawText}
              onChange={(e) => setCandidateRawText(e.target.value)}
              className="text-xs font-mono"
              placeholder="Name, Class, Seat Number"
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
