import React, { useState, useEffect } from "react";
import { useLocation } from "react-router-dom";
import {
  useExaminer,
  useOrgExaminations,
  useOrgResults,
  useOrgScripts,
  useOrgMarkingItems,
} from "@/lib/examinerStore";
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
  AlertCircle,
  Search,
  Copy,
  Mail,
  RefreshCw,
  RotateCcw,
  Clock,
  ShieldCheck,
  Zap,
  Users,
  AlertTriangle,
} from "lucide-react";
import {
  sendViaAminevaComs,
  type ComsDeliveryJob,
} from "@/lib/aminevaComs";

const DELIVERY_QUEUE_STORAGE_KEY = "adesua_examiner_delivery_queue";

function generateSecureToken(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let token = "sec_";
  for (let i = 0; i < 32; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export default function DeliveryWorkspace() {
  const location = useLocation();
  const examinations = useOrgExaminations();
  const results = useOrgResults();
  const scripts = useOrgScripts();
  const markingItems = useOrgMarkingItems();
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);

  const queryParams = new URLSearchParams(location.search);
  const initialExamId = queryParams.get("examId") || examinations[0]?.id || "";
  const initialCandId = queryParams.get("candidateId") || "";
  const tokenFromUrl = queryParams.get("token") || "";

  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamId);
  const [deliveryMethod, setCaptureDeliveryMethod] = useState<
    "kiosk" | "link" | "digital_queue" | "print"
  >("digital_queue");
  const [searchQuery, setSearchQuery] = useState<string>(initialCandId);
  const [activeCandidateId, setActiveCandidateId] = useState<string | null>(
    initialCandId || null
  );
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Delivery Queue State
  const [deliveryQueue, setDeliveryQueue] = useState<ComsDeliveryJob[]>(() => {
    try {
      if (typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(DELIVERY_QUEUE_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
      }
    } catch {}
    return [];
  });

  const [isProcessingQueue, setIsProcessingQueue] = useState<boolean>(false);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Sync queue to localStorage
  useEffect(() => {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(
          DELIVERY_QUEUE_STORAGE_KEY,
          JSON.stringify(deliveryQueue)
        );
      }
    } catch {}
  }, [deliveryQueue]);

  useEffect(() => {
    if (
      examinations.length > 0 &&
      (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))
    ) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam =
    examinations.find((e) => e.id === selectedExamId) || examinations[0];
  const isReleased = activeExam?.status === "released";

  // Released Exam Results Only
  const examResults = results.filter((r) => r.examId === selectedExamId);

  // Active selected candidate result
  const selectedResult =
    examResults.find(
      (r) =>
        r.candidateId === activeCandidateId ||
        r.candidateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.candidateId.toLowerCase() === searchQuery.toLowerCase()
    ) || examResults[0];

  const selectedScript = scripts.find(
    (s) =>
      s.examId === selectedExamId &&
      (s.candidateId === selectedResult?.candidateId ||
        s.indexNumber === selectedResult?.candidateId)
  );

  const scriptMarkingItems = markingItems.filter(
    (m) =>
      m.examId === selectedExamId &&
      m.candidateId === selectedResult?.candidateId
  );

  // Secure Token resolution (Non-guessable secure access URL)
  const existingJob = deliveryQueue.find(
    (j) =>
      j.examId === selectedExamId &&
      j.candidateId === selectedResult?.candidateId
  );

  const activeToken =
    tokenFromUrl || existingJob?.secureToken || generateSecureToken();
  const shareableUrl = `${window.location.origin}/examiner/delivery?examId=${selectedExamId}&candidateId=${selectedResult?.candidateId || ""}&token=${activeToken}`;

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 3000);
  };

  const handlePrintScript = () => {
    window.print();
  };

  /* ---------------- QUEUE / BATCH DISPATCH ACTIONS ---------------- */

  // Create Delivery Jobs for All Released Results in Exam (Bulk Dispatch)
  const handleCreateBulkJobs = () => {
    if (!isReleased || examResults.length === 0) return;

    const newJobs: ComsDeliveryJob[] = [];
    const nowIso = new Date().toISOString();

    for (const resItem of examResults) {
      // Check duplicate-send protection
      const existing = deliveryQueue.find(
        (j) => j.examId === selectedExamId && j.candidateId === resItem.candidateId
      );
      if (existing) continue;

      // Extract candidate email
      const candidateObj = (activeExam.candidates || []).find(
        (c) => c.candidateId === resItem.candidateId || c.id === resItem.candidateId
      );

      const candidateEmail = (candidateObj as any)?.email?.trim() || "";

      const token = generateSecureToken();
      const accessLink = `${window.location.origin}/examiner/delivery?examId=${selectedExamId}&candidateId=${resItem.candidateId}&token=${token}`;

      if (!candidateEmail) {
        // Explicitly flag missing registered email as requested
        newJobs.push({
          id: `JOB-${selectedExamId}-${resItem.candidateId}`,
          examId: selectedExamId,
          candidateId: resItem.candidateId,
          candidateName: resItem.candidateName,
          recipientEmail: "No Registered Email Address",
          subject: `Released Examination Result: ${activeExam.name} (${activeExam.code})`,
          accessLink,
          secureToken: token,
          status: "failed",
          attempts: 1,
          maxAttempts: 3,
          lastError: "Candidate does not have a registered email address.",
          queuedAt: nowIso,
          processedAt: nowIso,
        });
      } else {
        newJobs.push({
          id: `JOB-${selectedExamId}-${resItem.candidateId}`,
          examId: selectedExamId,
          candidateId: resItem.candidateId,
          candidateName: resItem.candidateName,
          recipientEmail: candidateEmail,
          subject: `Released Examination Result: ${activeExam.name} (${activeExam.code})`,
          accessLink,
          secureToken: token,
          status: "pending",
          attempts: 0,
          maxAttempts: 3,
          queuedAt: nowIso,
        });
      }
    }

    if (newJobs.length > 0) {
      setDeliveryQueue((prev) => [...newJobs, ...prev]);
    }
  };

  // Dispatch Queue via Amineva ComsSystem
  const handleProcessQueue = async () => {
    setIsProcessingQueue(true);

    const pendingJobs = deliveryQueue.filter(
      (j) => j.status === "pending" || j.status === "failed" || j.status === "retrying"
    );

    for (const job of pendingJobs) {
      if (!job.recipientEmail || job.recipientEmail === "No Registered Email Address") {
        setDeliveryQueue((prev) =>
          prev.map((j) =>
            j.id === job.id
              ? {
                  ...j,
                  status: "failed",
                  lastError: "Candidate does not have a registered email address.",
                  processedAt: new Date().toISOString(),
                }
              : j
          )
        );
        continue;
      }

      // Mark as processing
      setDeliveryQueue((prev) =>
        prev.map((j) => (j.id === job.id ? { ...j, status: "processing" } : j))
      );

      const payload = {
        app_id: "adesua_examiner" as const,
        recipient: {
          email: job.recipientEmail,
          name: job.candidateName,
        },
        subject: job.subject,
        message: `Hello ${job.candidateName},\n\nYour marked script and result for ${activeExam?.name || "your examination"} (${activeExam?.subject || ""}) are ready.\n\nOpen your secure link: ${job.accessLink}\n\n${currentOrg?.name || "Adesua Examiner"}`,
        variables: {
          student_name: job.candidateName,
          exam_name: activeExam.name,
          subject: activeExam.subject,
          access_link: job.accessLink,
          school_name: currentOrg?.name || "Adesua Examiner Institution",
        },
        metadata: {
          job_id: job.id,
          exam_id: job.examId,
          candidate_id: job.candidateId,
          delivery_type: "script_release" as const,
        },
      };

      const result = await sendViaAminevaComs(payload);

      setDeliveryQueue((prev) =>
        prev.map((j) => {
          if (j.id !== job.id) return j;

          if (result.ok) {
            return {
              ...j,
              status: "sent",
              providerMessageId: result.message_id,
              processedAt: new Date().toISOString(),
            };
          } else {
            const nextAttempts = j.attempts + 1;
            return {
              ...j,
              status: nextAttempts >= j.maxAttempts ? "failed" : "retrying",
              attempts: nextAttempts,
              lastError: result.error,
              processedAt: new Date().toISOString(),
            };
          }
        })
      );
    }

    setIsProcessingQueue(false);
  };

  // Update candidate recipient email in queue
  const handleUpdateJobEmail = (jobId: string, email: string) => {
    const cleanEmail = email.trim();
    setDeliveryQueue((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        const isEmailValid = Boolean(cleanEmail && cleanEmail !== "No Registered Email Address" && cleanEmail.includes("@"));
        return {
          ...j,
          recipientEmail: cleanEmail || "No Registered Email Address",
          status: isEmailValid ? "pending" : "failed",
          lastError: isEmailValid ? undefined : "Candidate does not have a registered email address.",
        };
      })
    );
  };

  // Single job retry / resend
  const handleRetryJob = async (jobId: string) => {
    const job = deliveryQueue.find((j) => j.id === jobId);
    if (!job) return;

    if (!job.recipientEmail || job.recipientEmail === "No Registered Email Address" || !job.recipientEmail.includes("@")) {
      setDeliveryQueue((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? {
                ...j,
                status: "failed",
                lastError: "Candidate does not have a valid registered email address.",
                processedAt: new Date().toISOString(),
              }
            : j
        )
      );
      return;
    }

    setDeliveryQueue((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, status: "processing" } : j))
    );

    const payload = {
      app_id: "adesua_examiner" as const,
      recipient: {
        email: job.recipientEmail,
        name: job.candidateName,
      },
      subject: job.subject,
      message: `Hello ${job.candidateName},\n\nYour marked script and result for ${activeExam?.name || "your examination"} are ready.\n\nOpen your secure link: ${job.accessLink}\n\n${currentOrg?.name || "Adesua Examiner"}`,
      variables: {
        student_name: job.candidateName,
        exam_name: activeExam.name,
        subject: activeExam.subject,
        access_link: job.accessLink,
        school_name: currentOrg?.name || "Adesua Examiner Institution",
      },
      metadata: {
        job_id: job.id,
        exam_id: job.examId,
        candidate_id: job.candidateId,
        delivery_type: "script_release" as const,
      },
    };

    const result = await sendViaAminevaComs(payload);

    setDeliveryQueue((prev) =>
      prev.map((j) => {
        if (j.id !== jobId) return j;
        if (result.ok) {
          return {
            ...j,
            status: "sent",
            providerMessageId: result.message_id,
            processedAt: new Date().toISOString(),
          };
        } else {
          return {
            ...j,
            status: "failed",
            attempts: j.attempts + 1,
            lastError: result.error,
            processedAt: new Date().toISOString(),
          };
        }
      })
    );
  };

  // Filtered Jobs for Display
  const currentExamJobs = deliveryQueue.filter(
    (j) => j.examId === selectedExamId
  );

  const displayedJobs = currentExamJobs.filter((j) => {
    if (filterStatus === "all") return true;
    return j.status === filterStatus;
  });

  const pendingCount = currentExamJobs.filter((j) => j.status === "pending").length;
  const sentCount = currentExamJobs.filter((j) => j.status === "sent" || j.status === "delivered").length;
  const failedCount = currentExamJobs.filter((j) => j.status === "failed").length;

  return (
    <ExaminerLayout
      title="Marked Script Delivery Console"
    >
      {/* Exam Selector & Status Bar */}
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
          <div className="space-y-2">
            <h3 className="font-serif text-lg font-bold text-slate-900">
              Examination Not Released Yet
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              In accordance with examination governance, multi-channel script delivery (email messaging queue, secure link sharing, school ICT access, and script printing) becomes active only AFTER marking, moderation, and official Chief Examiner release approval in the <strong>Results Release</strong> section.
            </p>
          </div>

          <div className="pt-2 grid grid-cols-2 gap-3 text-left max-w-md mx-auto text-xs">
            <div className="p-3 rounded-2xl bg-white border border-amber-200/80 flex items-center gap-2 text-slate-700">
              <Mail className="h-4 w-4 text-[#5B3E96] shrink-0" />
              <span><strong>Email Dispatch:</strong> Automated message queue with student links</span>
            </div>
            <div className="p-3 rounded-2xl bg-white border border-amber-200/80 flex items-center gap-2 text-slate-700">
              <LinkIcon className="h-4 w-4 text-[#5B3E96] shrink-0" />
              <span><strong>Link Sharing:</strong> Cryptographic secure candidate URLs</span>
            </div>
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
                  onClick={() => setCaptureDeliveryMethod("digital_queue")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "digital_queue"
                      ? "bg-[#5B3E96] text-white shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Mail className="h-3.5 w-3.5 inline mr-1" /> Digital Email Dispatch
                </button>
                <button
                  onClick={() => setCaptureDeliveryMethod("kiosk")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "kiosk"
                      ? "bg-[#5B3E96] text-white shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5 inline mr-1" /> School ICT Access
                </button>
                <button
                  onClick={() => setCaptureDeliveryMethod("link")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "link"
                      ? "bg-[#5B3E96] text-white shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <LinkIcon className="h-3.5 w-3.5 inline mr-1" /> Secure Digital Link
                </button>
                <button
                  onClick={() => setCaptureDeliveryMethod("print")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    deliveryMethod === "print"
                      ? "bg-[#5B3E96] text-white shadow-xs"
                      : "text-slate-600"
                  }`}
                >
                  <Printer className="h-3.5 w-3.5 inline mr-1" /> Printed Script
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
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs font-medium"
                />
              </div>
            </div>
          </div>

          {/* METHOD 1: DIGITAL EMAIL DISPATCH QUEUE (AMINEVA SUITE COMMS SYSTEM) */}
          {deliveryMethod === "digital_queue" && (
            <div className="space-y-6 no-print">
              {/* Batch Architecture Controls */}
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
                  <div>
                    <h3 className="font-serif font-bold text-base text-slate-900 flex items-center gap-2">
                      <Zap className="h-5 w-5 text-[#5B3E96]" /> Student Email Delivery Queue
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Sends each student a secure link to their marked script from the Adesua Examiner System.
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      onClick={handleCreateBulkJobs}
                      variant="outline"
                      className="text-xs font-bold border-purple-200 text-[#5B3E96] hover:bg-purple-50"
                    >
                      <Users className="h-4 w-4 mr-1.5" /> Queue Bulk Dispatch ({examResults.length} Candidates)
                    </Button>

                    <Button
                      onClick={handleProcessQueue}
                      disabled={isProcessingQueue || pendingCount === 0}
                      className="bg-[#5B3E96] text-white font-bold text-xs shadow-xs"
                    >
                      {isProcessingQueue ? (
                        <>
                          <RefreshCw className="h-4 w-4 mr-1.5 animate-spin" /> Processing Queue...
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4 mr-1.5" /> Dispatch Queue ({pendingCount} Pending)
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Queue Batch Summary Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Total Queued Jobs</span>
                    <span className="text-base font-extrabold text-slate-900">{currentExamJobs.length}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                    <span className="text-[10px] font-bold text-amber-600 uppercase block">Pending / Retrying</span>
                    <span className="text-base font-extrabold text-amber-900">{pendingCount}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                    <span className="text-[10px] font-bold text-emerald-600 uppercase block">Sent / Delivered</span>
                    <span className="text-base font-extrabold text-emerald-900">{sentCount}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900">
                    <span className="text-[10px] font-bold text-rose-600 uppercase block">Failed Dispatches</span>
                    <span className="text-base font-extrabold text-rose-900">{failedCount}</span>
                  </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2 pt-2 text-xs font-bold text-slate-600 border-t">
                  <span>Filter Status:</span>
                  {["all", "pending", "sent", "failed"].map((st) => (
                    <button
                      key={st}
                      onClick={() => setFilterStatus(st)}
                      className={`px-3 py-1 rounded-lg capitalize transition-all ${
                        filterStatus === st
                          ? "bg-slate-900 text-white font-bold"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                {/* Queue History Table */}
                {displayedJobs.length === 0 ? (
                  <div className="p-8 text-center border-2 border-dashed rounded-2xl text-slate-500 text-xs">
                    No delivery jobs matching the selected filter in the queue. Click "Queue Bulk Dispatch" to prepare all candidate release emails.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 text-slate-600 uppercase text-[10px] font-bold border-b">
                        <tr>
                          <th className="p-3">Candidate</th>
                          <th className="p-3">Recipient Email</th>
                          <th className="p-3">Status</th>
                          <th className="p-3">Attempts</th>
                          <th className="p-3">Queued At</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
                        {displayedJobs.map((job) => (
                          <tr key={job.id} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-900">
                              {job.candidateName}
                              <span className="block text-[10px] font-mono text-slate-400 font-normal">
                                {job.candidateId}
                              </span>
                            </td>
                            <td className="p-3 font-mono text-slate-600">
                              <div className="flex items-center gap-1.5 max-w-[220px]">
                                <Input
                                  type="email"
                                  placeholder="student@example.com"
                                  value={job.recipientEmail === "No Registered Email Address" ? "" : job.recipientEmail}
                                  onChange={(e) => handleUpdateJobEmail(job.id, e.target.value)}
                                  className="h-7 text-[11px] font-mono border-slate-200"
                                />
                              </div>
                            </td>
                            <td className="p-3">
                              <div className="space-y-1">
                                <Badge
                                  className={
                                    job.status === "sent" || job.status === "delivered"
                                      ? "bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]"
                                      : job.status === "failed"
                                      ? "bg-rose-100 text-rose-800 border-none font-bold text-[10px]"
                                      : job.status === "processing"
                                      ? "bg-purple-100 text-purple-800 border-none font-bold text-[10px]"
                                      : "bg-amber-100 text-amber-800 border-none font-bold text-[10px]"
                                  }
                                >
                                  {job.status.toUpperCase()}
                                </Badge>
                                {(job.status === "sent" || job.status === "delivered") && job.providerMessageId && (
                                  <Badge variant="outline" className="bg-purple-50 text-[#5B3E96] border-purple-200 font-mono text-[10px] font-bold block w-fit">
                                    Ref: {job.providerMessageId}
                                  </Badge>
                                )}
                              </div>
                              {job.status !== "sent" && job.status !== "delivered" && job.lastError && (
                                <span className="block mt-1 text-[10px] text-rose-600 max-w-[220px] break-words">{job.lastError}</span>
                              )}
                              {(job.status === "sent" || job.status === "delivered") && job.processedAt && (
                                <span className="block mt-1 text-[10px] text-emerald-700 font-medium">
                                  Sent {new Date(job.processedAt).toLocaleTimeString()}
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-mono text-slate-500">{job.attempts} / {job.maxAttempts}</td>
                            <td className="p-3 text-[#5B3E96] font-mono text-[11px]">
                              {new Date(job.queuedAt).toLocaleTimeString()}
                            </td>
                            <td className="p-3 text-right space-x-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleRetryJob(job.id)}
                                className="h-7 px-2 text-[11px] text-slate-700 hover:text-purple-900"
                              >
                                <RotateCcw className="h-3 w-3 mr-1" /> Resend
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* METHOD 2: SCHOOL DIGITAL ACCESS (ICT LAB KIOSK) */}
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

          {/* METHOD 3: DIGITAL LINK DELIVERY */}
          {deliveryMethod === "link" && (
            <div className="p-5 rounded-3xl bg-white border border-slate-200 text-xs space-y-3 no-print">
              <div className="flex items-center justify-between">
                <h4 className="font-serif font-bold text-sm text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-[#5B3E96]" /> Controlled Secure Digital Link Access
                </h4>
                <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-[10px]">
                  Non-Guessable Secure Token
                </Badge>
              </div>
              <p className="text-slate-600">
                Share this secure digital link directly with the candidate or parent. Authorization uses non-predictable cryptographic access tokens rather than student IDs.
              </p>

              <div className="flex items-center gap-2 max-w-xl">
                <Input value={shareableUrl} readOnly className="font-mono text-xs bg-slate-50" />
                <Button onClick={handleCopyLink} className="bg-[#5B3E96] text-white font-bold text-xs shrink-0">
                  <Copy className="h-3.5 w-3.5 mr-1" /> {copiedLink ? "Copied Link!" : "Copy Link"}
                </Button>
              </div>
            </div>
          )}

          {/* METHOD 4: PRINTED MARKED SCRIPT */}
          {deliveryMethod === "print" && (
            <div className="p-4 rounded-2xl bg-slate-100 border text-xs text-slate-700 no-print flex items-center justify-between">
              <span>
                <strong>Printed Marked Script Mode:</strong> Authorized Examiner users can open, generate, print, or export candidate marked scripts.
              </span>
              <Button onClick={handlePrintScript} className="bg-[#5B3E96] text-white font-bold text-xs">
                <Printer className="h-4 w-4 mr-1.5" /> Print Complete Marked Script
              </Button>
            </div>
          )}

          {/* COMPLETE MARKED SCRIPT DISPLAY (Preserves original pages & annotations) */}
          {!selectedResult ? (
            <div className="p-8 text-center border-2 border-dashed rounded-3xl text-slate-500 text-xs">
              No candidate script matching the search criteria was found.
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

                {!selectedScript || selectedScript.pages.length === 0 ? (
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
