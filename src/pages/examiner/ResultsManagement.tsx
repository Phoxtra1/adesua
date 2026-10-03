import React, { useState, useEffect } from "react";
import { useExaminer, useOrgExaminations, useOrgResults, useOrgMarkingItems } from "@/lib/examinerStore";
import type { ExamResult } from "@/lib/types";
import { sendViaAminevaComs } from "@/lib/aminevaComs";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Award,
  CheckCircle2,
  Printer,
  Download,
  Send,
  Eye,
  FileText,
} from "lucide-react";

export default function ResultsManagement() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const examinations = useOrgExaminations();
  const results = useOrgResults();
  const markingItems = useOrgMarkingItems();
  const generateExamResults = useExaminer((s) => s.generateExamResults);
  const approveResultsRelease = useExaminer((s) => s.approveResultsRelease);

  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");
  const [reviewResult, setReviewResult] = useState<ExamResult | null>(null);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  useEffect(() => {
    if (selectedExamId) {
      void generateExamResults(selectedExamId);
    }
  }, [selectedExamId, generateExamResults]);

  useEffect(() => {
    if (!selectedExamId && examinations[0]?.id) setSelectedExamId(examinations[0].id);
  }, [examinations, selectedExamId]);

  const examResults = results.filter((r) => r.examId === selectedExamId);
  const isReleased = activeExam?.status === "released";

  const [sendStatus, setSendStatus] = useState<Record<string, { state: "sending" | "sent" | "failed" | "no_email"; error?: string }>>({});

  const sendResultsToStudents = async (examId: string) => {
    const exam = examinations.find((e) => e.id === examId);
    if (!exam) return;
    const list = results.filter((r) => r.examId === examId);
    for (const r of list) {
      const cand: any = (exam.candidates || []).find((c: any) => c.candidateId === r.candidateId || c.indexNumber === r.candidateId);
      const email = cand?.email?.trim();
      if (!email) { setSendStatus((p) => ({ ...p, [r.id]: { state: "no_email" } })); continue; }
      setSendStatus((p) => ({ ...p, [r.id]: { state: "sending" } }));
      const link = `${window.location.origin}/examiner/delivery?examId=${encodeURIComponent(examId)}&candidateId=${encodeURIComponent(r.candidateId)}`;
      const lines = markingItems
        .filter((m) => m.examId === examId && m.candidateId === r.candidateId)
        .map((m) => `- ${m.questionTitle}: ${m.examinerMark ?? m.dipaSuggestedMark ?? 0}/${m.maxMarks}`)
        .join("\n");
      const res = await sendViaAminevaComs({
        app_id: "adesua_examiner",
        recipient: { email, name: r.candidateName },
        subject: `Your ${exam.name} result`,
        message: `Hello ${r.candidateName},\n\nYour result for ${exam.name} (${r.subject}) has been released.\n\nScore: ${r.totalMarks}/${r.maxTotalMarks} (${r.percentage}%) — Grade ${r.grade}\n${lines ? `\nMarks per question:\n${lines}\n` : ""}\nView your marked script: ${link}\n\n${currentOrg?.name || "Adesua Examiner"}`,
        variables: {
          student_name: r.candidateName, exam_name: exam.name, subject: r.subject,
          grade: r.grade, score: `${r.totalMarks}/${r.maxTotalMarks}`, access_link: link,
          school_name: currentOrg?.name,
        },
        metadata: { job_id: `RES-${r.id}`, exam_id: examId, candidate_id: r.candidateId, delivery_type: "result_release" },
      });
      setSendStatus((p) => ({ ...p, [r.id]: res.ok ? { state: "sent" } : { state: "failed", error: res.error } }));
    }
  };

  const handlePrintTranscripts = () => {
    window.print();
  };

  const handleExportCsv = () => {
    if (examResults.length === 0) return;
    const headers = "Candidate ID,Candidate Name,Subject,Total Marks,Max Marks,Percentage,Grade,Status\n";
    const rows = examResults
      .map(
        (r) =>
          `"${r.candidateId}","${r.candidateName}","${r.subject}",${r.totalMarks},${r.maxTotalMarks},${r.percentage}%,"${r.grade}","${r.status}"`
      )
      .join("\n");

    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Exam_Results_${activeExam?.code || "MOCK"}.csv`;
    a.click();
  };

  return (
    <ExaminerLayout
      title="Examination Results & Release Control"
      subtitle="Final result verification, transcript printing, CSV export, and controlled release approval"
      actions={
        currentExaminer?.role === "chief_examiner" || currentExaminer?.role === "platform_manager" ? (
          <Button
            disabled={isReleased || examResults.length === 0}
            className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs rounded-xl shadow-xs"
            onClick={() => {
              if (confirm("Are you sure you want to officially release these examination results?")) {
                 void approveResultsRelease(selectedExamId).then(() => sendResultsToStudents(selectedExamId)).catch((error) => alert(error?.message || "Results could not be released."));
              }
            }}
          >
            <Send className="h-4 w-4 mr-1.5" />
            {isReleased ? "Results Officially Released" : "Approve & Release Results"}
          </Button>
        ) : undefined
      }
    >
      {/* Exam Selector */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 text-left no-print">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Active Examination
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

        <div className="flex gap-2">
          {isReleased && (
            <Button variant="outline" size="sm" className="text-xs font-bold rounded-xl" onClick={() => void sendResultsToStudents(selectedExamId)}>
              <Send className="h-4 w-4 mr-1" /> Email Results to Students
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold rounded-xl"
            onClick={handleExportCsv}
          >
            <Download className="h-4 w-4 mr-1" /> Export CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-xs font-bold rounded-xl"
            onClick={handlePrintTranscripts}
          >
            <Printer className="h-4 w-4 mr-1" /> Print Transcripts
          </Button>
        </div>
      </div>

      {/* Results Table & Transcripts */}
      <div className="printable-area rounded-3xl border bg-white p-6 shadow-sm space-y-6 text-left">
        <div className="flex items-center justify-between border-b pb-4">
          <div>
            <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider block">
              {currentOrg?.name || "School Examination Authority"}
            </span>
            <h3 className="font-serif text-lg font-bold text-slate-900">
              Candidate Performance Transcripts ({examResults.length})
            </h3>
          </div>

          <Badge
            className={
              isReleased
                ? "bg-emerald-100 text-emerald-800 border-none text-xs font-bold px-3 py-1"
                : "bg-purple-100 text-[#5B3E96] border-none text-xs font-bold px-3 py-1"
            }
          >
            Status: {isReleased ? "OFFICIALLY RELEASED" : "VERIFIED — PENDING RELEASE"}
          </Badge>
        </div>

        {examResults.length === 0 ? (
          <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
            No results generated yet. Ensure candidate scripts have been marked.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b bg-slate-50 font-bold text-slate-700">
                  <th className="p-3">Candidate ID</th>
                  <th className="p-3">Candidate Name</th>
                  <th className="p-3">Subject</th>
                  <th className="p-3 text-center">Score</th>
                  <th className="p-3 text-center">Percentage</th>
                  <th className="p-3 text-center">Grade</th>
                  <th className="p-3 text-center">Status</th>
                  <th className="p-3 text-center no-print">Email</th>
                  <th className="p-3 text-center no-print">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {examResults.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-[#5B3E96]">{res.candidateId}</td>
                    <td className="p-3 font-bold text-slate-900">{res.candidateName}</td>
                    <td className="p-3 text-slate-600">{res.subject}</td>
                    <td className="p-3 text-center font-mono font-bold">
                      {res.totalMarks} / {res.maxTotalMarks}
                    </td>
                    <td className="p-3 text-center font-mono font-bold">{res.percentage}%</td>
                    <td className="p-3 text-center">
                      <Badge className="bg-purple-100 text-[#5B3E96] border-none font-extrabold text-xs px-2.5">
                        {res.grade}
                      </Badge>
                    </td>
                    <td className="p-3 text-center">
                      <Badge
                        className={
                          res.status === "released"
                            ? "bg-emerald-100 text-emerald-800 border-none text-[10px]"
                            : "bg-slate-100 text-slate-700 border-none text-[10px]"
                        }
                      >
                        {res.status.toUpperCase()}
                      </Badge>
                    </td>
                    <td className="p-3 text-center no-print text-[10px] font-bold">
                      {(() => {
                        const st = sendStatus[res.id];
                        if (!st) return <span className="text-slate-400">—</span>;
                        if (st.state === "sending") return <span className="text-amber-600">Sending…</span>;
                        if (st.state === "sent") return <span className="text-emerald-700">Sent</span>;
                        if (st.state === "no_email") return <span className="text-slate-500">No email</span>;
                        return <span className="text-rose-600" title={st.error}>Failed</span>;
                      })()}
                    </td>
                    <td className="p-3 text-center no-print">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setReviewResult(res)}
                        className="text-[11px] font-bold text-[#5B3E96] hover:bg-purple-50 flex items-center gap-1 mx-auto"
                      >
                        <Eye className="h-3.5 w-3.5" /> Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RESULT REVIEW MODAL DIALOG */}
      <Dialog open={!!reviewResult} onOpenChange={(o) => !o && setReviewResult(null)}>
        <DialogContent className="sm:max-w-xl bg-white p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">
              Candidate Result Ledger Review
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              {currentOrg?.name || "School Examination Authority"} · Verified Academic Transcript
            </DialogDescription>
          </DialogHeader>

          {reviewResult && (
            <div className="space-y-4 pt-2">
              <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-900 text-sm block">{reviewResult.candidateName}</span>
                  <span className="font-mono text-purple-700 font-bold text-xs">Candidate ID: {reviewResult.candidateId}</span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Grade Awarded</span>
                  <Badge className="bg-[#5B3E96] text-white font-extrabold text-sm px-3 py-0.5">
                    {reviewResult.grade} ({reviewResult.percentage}%)
                  </Badge>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Question Score Breakdown</h4>
                <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                  {markingItems
                    .filter((m) => m.examId === reviewResult.examId && m.candidateId === reviewResult.candidateId)
                    .map((item) => (
                      <div key={item.id} className="p-3 rounded-xl bg-slate-50 border text-xs flex items-center justify-between">
                        <div>
                          <span className="font-bold text-slate-800 block">Q: {item.questionTitle}</span>
                          <span className="text-[10px] text-slate-500 font-sans">
                            Teacher Notes: {item.examinerComments || "Mark verified"}
                          </span>
                        </div>
                        <span className="font-mono font-bold text-slate-900">
                          {item.examinerMark ?? item.dipaSuggestedMark ?? 0}/{item.maxMarks}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setReviewResult(null)}
                  className="text-xs font-bold rounded-xl"
                >
                  Close Review
                </Button>
                <Button
                  size="sm"
                  onClick={handlePrintTranscripts}
                  className="bg-[#5B3E96] text-white font-bold text-xs rounded-xl"
                >
                  <Printer className="h-3.5 w-3.5 mr-1" /> Print Transcript
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </ExaminerLayout>
  );
}
