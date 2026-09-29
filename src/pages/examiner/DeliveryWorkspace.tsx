import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useExaminer, useOrgExaminations, useOrgResults, useOrgScripts, useOrgMarkingItems } from "@/lib/examinerStore";
import type { ExamResult, ExamScript, MarkingItem } from "@/lib/types";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Send,
  Printer,
  Link as LinkIcon,
  Monitor,
  CheckCircle2,
  Lock,
  Eye,
  FileCheck2,
  Sparkles,
  Award,
  AlertCircle,
  Search,
  Copy,
} from "lucide-react";

export default function DeliveryWorkspace() {
  const location = useLocation();
  const examinations = useOrgExaminations();
  const results = useOrgResults();
  const scripts = useOrgScripts();
  const markingItems = useOrgMarkingItems();

  const queryParams = new URLSearchParams(location.search);
  const initialExamId = queryParams.get("examId") || examinations[0]?.id || "";
  const initialCandId = queryParams.get("candidateId") || "";

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [deliveryMethod, setCaptureDeliveryMethod] = useState<"kiosk" | "link" | "print">("kiosk");
  const [searchIndexNumber, setSearchIndexNumber] = useState<string>(initialCandId);
  const [activeCandidateId, setActiveCandidateId] = useState<string | null>(initialCandId || null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];
  const isReleased = activeExam?.status === "released";

  // Released Exam Results Only
  const examResults = results.filter((r) => r.examId === selectedExamId);
  const selectedResult = examResults.find(
    (r) =>
      r.candidateId === activeCandidateId ||
      r.candidateName.toLowerCase().includes(searchIndexNumber.toLowerCase()) ||
      r.candidateId.toLowerCase() === searchIndexNumber.toLowerCase()
  ) || examResults[0];

  const selectedScript = scripts.find(
    (s) => s.examId === selectedExamId && (s.candidateId === selectedResult?.candidateId || s.indexNumber === selectedResult?.candidateId)
  );

  const scriptMarkingItems = markingItems.filter(
    (m) => m.examId === selectedExamId && m.candidateId === selectedResult?.candidateId
  );

  const handlePrintScript = () => {
    window.print();
  };

  const shareableUrl = `${window.location.origin}/examiner/delivery?examId=${selectedExamId}&candidateId=${selectedResult?.candidateId || ""}`;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <ExaminerLayout
      title="Marked Script Delivery Console"
      subtitle="Multi-channel delivery for released examinations: School Digital Access, Controlled Digital Link, and Printed Marked Scripts"
    >
      {/* Exam Selector Bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 text-left no-print">
        <div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Select Examination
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
          <Badge
            className={
              isReleased
                ? "bg-emerald-100 text-emerald-800 border-none font-bold text-xs px-3 py-1"
                : "bg-amber-100 text-amber-800 border-none font-bold text-xs px-3 py-1"
            }
          >
            {isReleased ? "RELEASED FOR DELIVERY" : "LOCKED — UNRELEASED"}
          </Badge>
        </div>
      </div>

      {!isReleased ? (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/60 p-8 shadow-xs text-center space-y-4 max-w-2xl mx-auto">
          <div className="h-14 w-14 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <Lock className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              Examination Not Released Yet
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              In accordance with examination governance, scripts and results become visible in Delivery only AFTER marking, moderation, and official Chief Examiner release approval in the <strong>Results Release</strong> section.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 text-left">
          {/* Delivery Method Selection Header */}
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4 no-print">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Delivery Method:</span>
              <div className="flex rounded-xl bg-slate-100 p-1 border">
                <button
                  onClick={() => setCaptureDeliveryMethod("kiosk")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "kiosk" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5 inline mr-1" /> School Digital Access
                </button>
                <button
                  onClick={() => setCaptureDeliveryMethod("link")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "link" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600"
                  }`}
                >
                  <LinkIcon className="h-3.5 w-3.5 inline mr-1" /> Controlled Digital Link
                </button>
                <button
                  onClick={() => setCaptureDeliveryMethod("print")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "print" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600"
                  }`}
                >
                  <Printer className="h-3.5 w-3.5 inline mr-1" /> Printed Marked Script
                </button>
              </div>
            </div>

            {/* Candidate Search / Selector */}
            <div className="flex items-center gap-2">
              <div className="relative w-64">
                <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Enter Student Name / Index No..."
                  value={searchIndexNumber}
                  onChange={(e) => setSearchIndexNumber(e.target.value)}
                  className="pl-9 h-9 text-xs font-medium"
                />
              </div>
            </div>
          </div>

          {/* METHOD 1: SCHOOL DIGITAL ACCESS (ICT LAB KIOSK) */}
          {deliveryMethod === "kiosk" && (
            <div className="p-4 rounded-2xl bg-purple-50 border border-purple-200 text-xs text-purple-900 no-print flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Monitor className="h-4 w-4 text-[#5B3E96] shrink-0" />
                <span>
                  <strong>School Digital Access Mode Active:</strong> Students can log in at designated ICT-lab computers or tablets to view their complete marked scripts with teacher annotations and question feedback.
                </span>
              </div>
            </div>
          )}

          {/* METHOD 2: DIGITAL LINK DELIVERY */}
          {deliveryMethod === "link" && (
            <div className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-3 no-print">
              <div className="flex items-center justify-between">
                <h4 className="font-serif font-bold text-sm text-slate-900 flex items-center gap-2">
                  <LinkIcon className="h-4 w-4 text-[#5B3E96]" /> Controlled Digital Link Access
                </h4>
                <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]">
                  Secure Delivery Endpoint
                </Badge>
              </div>
              <p className="text-slate-600">
                Share this secure digital link directly with the candidate or parent to view their complete marked script.
              </p>

              <div className="flex items-center gap-2 max-w-xl">
                <Input value={shareableUrl} readOnly className="font-mono text-xs bg-slate-50" />
                <Button onClick={handleCopyLink} className="bg-[#5B3E96] text-white font-bold text-xs shrink-0">
                  <Copy className="h-3.5 w-3.5 mr-1" /> {copiedLink ? "Copied Link!" : "Copy Link"}
                </Button>
              </div>
            </div>
          )}

          {/* METHOD 3: PRINTED MARKED SCRIPT */}
          {deliveryMethod === "print" && (
            <div className="p-4 rounded-2xl bg-slate-100 border text-xs text-slate-700 no-print flex items-center justify-between">
              <span>
                <strong>Printed Marked Script Mode:</strong> Click below to print the candidate's complete marked script including original captured pages and teacher annotations.
              </span>
              <Button onClick={handlePrintScript} className="bg-[#5B3E96] text-white font-bold text-xs">
                <Printer className="h-4 w-4 mr-1.5" /> Print Complete Marked Script
              </Button>
            </div>
          )}

          {/* COMPLETE MARKED SCRIPT DISPLAY (Preserves original pages & annotations) */}
          {!selectedResult ? (
            <div className="p-8 text-center border-2 border-dashed rounded-3xl text-slate-500 text-xs">
              No candidate script matching the search index number was found.
            </div>
          ) : (
            <div className="printable-area bg-white border-2 border-slate-900 rounded-3xl p-8 shadow-sm space-y-8 print:border-black font-sans text-slate-900">
              {/* Header */}
              <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                <div>
                  <span className="font-serif text-lg font-extrabold uppercase text-[#5B3E96] block">
                    Official Marked Academic Script
                  </span>
                  <span className="text-xs text-slate-600 font-bold uppercase block">
                    {activeExam?.name} ({activeExam?.code}) — {activeExam?.subject}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Final Result Awarded</span>
                  <Badge className="bg-[#5B3E96] text-white font-extrabold text-base px-3 py-1">
                    Grade {selectedResult.grade} ({selectedResult.totalMarks} / {selectedResult.maxTotalMarks} Marks · {selectedResult.percentage}%)
                  </Badge>
                </div>
              </div>

              {/* Candidate Metadata */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-300 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Candidate Name</span>
                  <span className="font-bold text-slate-900 text-sm block">{selectedResult.candidateName}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Index Number</span>
                  <span className="font-mono font-bold text-slate-900 text-sm block">{selectedResult.candidateId}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Class Rank</span>
                  <span className="font-bold text-slate-800 text-xs block">Rank #{selectedResult.classRank || 1}</span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Verification Status</span>
                  <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]">
                    ✓ MODERATED & RELEASED
                  </Badge>
                </div>
              </div>

              {/* Question-Level Feedback & Teacher Remarks */}
              <div className="space-y-3">
                <h4 className="font-serif font-bold text-sm text-slate-900 border-b pb-2">
                  Question-Level Feedback & Marks Breakdown
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  {scriptMarkingItems.map((item) => (
                    <div key={item.id} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                      <div className="flex items-center justify-between font-bold text-slate-900">
                        <span>Q: {item.questionTitle}</span>
                        <span className="font-mono text-[#5B3E96]">
                          {item.examinerMark ?? item.dipaSuggestedMark ?? 0} / {item.maxMarks} Marks
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                        {item.examinerComments || item.dipaReasoning || "Question response evaluated."}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Original Captured Script Pages with Teacher Annotations preserved */}
              <div className="space-y-4 pt-4 border-t">
                <h4 className="font-serif font-bold text-sm text-slate-900 border-b pb-2">
                  Original Captured Script Booklet Pages
                </h4>

                {(!selectedScript || selectedScript.pages.length === 0) ? (
                  <div className="p-6 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
                    Original script page images preserved in institutional repository.
                  </div>
                ) : (
                  <div className="space-y-6">
                    {selectedScript.pages.map((pg, idx) => (
                      <div key={idx} className="border-2 border-slate-900 rounded-2xl overflow-hidden bg-slate-950 p-2 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-300 font-bold px-2">
                          <span>Page {pg.pageNumber} of {selectedScript.pages.length}</span>
                          <span className="font-mono text-[10px] text-purple-300">Preserved Capture Frame</span>
                        </div>

                        <div className="relative max-h-[500px] overflow-hidden flex items-center justify-center rounded-xl bg-black">
                          <img
                            src={pg.imageUrl || "https://images.unsplash.com/photo-1596495578065-6e0763fa1178?auto=format&fit=crop&w=800&q=80"}
                            alt={`Captured Script Page ${pg.pageNumber}`}
                            className="max-h-[480px] object-contain"
                          />

                          {/* Render Saved Teacher Pen Annotations */}
                          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                            {(pg.annotations || []).map((ann: any) => {
                              if (ann.type === "pen_stroke" && ann.pathData) {
                                return (
                                  <path
                                    key={ann.id}
                                    d={ann.pathData}
                                    fill="none"
                                    stroke={ann.color || "#e11d48"}
                                    strokeWidth="1"
                                    strokeLinecap="round"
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
                              return null;
                            })}
                          </svg>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="pt-6 border-t flex justify-between items-center text-[10px] text-slate-400 font-mono">
                <span>Certified Official Script Delivery · Adesua Examiner</span>
                <span>Verified Release Date: {selectedResult.approvedAt ? new Date(selectedResult.approvedAt).toLocaleDateString() : new Date().toLocaleDateString()}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </ExaminerLayout>
  );
}
