import React from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  FileSpreadsheet,
  Camera,
  UploadCloud,
  CheckSquare,
  Sparkles,
  Award,
  CreditCard,
  History,
  Building2,
  Users,
  BrainCircuit,
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
} from "lucide-react";

export default function ExaminerDashboard() {
  const navigate = useNavigate();
  const testMode = useApp((s) => s.settings.testMode);
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const currentSub = useExaminer((s) => s.currentSubscription);
  const examinations = useExaminer((s) => s.examinations);
  const scripts = useExaminer((s) => s.scripts);
  const markingItems = useExaminer((s) => s.markingItems);
  const auditLogs = useExaminer((s) => s.auditLogs);

  const activeExams = examinations.filter((e) => e.status !== "released");
  const totalScanned = scripts.length;
  const totalMarked = markingItems.filter((m) => m.status === "examiner_marked" || m.status === "moderated").length;
  const pendingDipaReviews = markingItems.filter((m) => m.status === "dipa_evaluated").length;

  const activeExam = examinations[0];
  const markingProgressPct = activeExam && activeExam.scriptsCount > 0
    ? Math.round((activeExam.markedCount / activeExam.scriptsCount) * 100)
    : 50;

  return (
    <ExaminerLayout
      title="Examiner Overview Dashboard"
      subtitle={`School Workspace: ${currentOrg?.name || "St. Andrews Senior High School"}`}
      actions={
        currentExaminer?.role === "chief_examiner" || currentExaminer?.role === "platform_manager" ? (
          <Button
            className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs rounded-xl shadow-sm flex items-center gap-1.5"
            onClick={() => navigate("/examiner/exams")}
          >
            <PlusCircle className="h-4 w-4" /> Create Examination
          </Button>
        ) : undefined
      }
    >
      {/* Subscription Status Banner if Pending/Expired */}
      {currentSub?.status === "expired" && !testMode && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center justify-between gap-4 text-left">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0" />
            <div>
              <h4 className="font-bold text-xs">Term Subscription Expired</h4>
              <p className="text-[11px] text-amber-800">
                Operational marking and scanning features are locked until subscription is renewed via Paystack.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            className="bg-amber-800 hover:bg-amber-900 text-white font-bold text-xs rounded-xl"
            onClick={() => navigate("/examiner/subscriptions")}
          >
            Renew Term Subscription
          </Button>
        </div>
      )}

      {testMode && (
        <div className="p-3.5 rounded-2xl bg-purple-50 border border-purple-200 text-purple-900 flex items-center justify-between gap-4 text-left mb-2">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#5B3E96] shrink-0" />
            <div>
              <h4 className="font-bold text-xs">Test Mode Active — Examiner Paywall Bypassed</h4>
              <p className="text-[11px] text-purple-700">
                All school organization subscriptions, scanning, marking, and results management tools are fully unlocked.
              </p>
            </div>
          </div>
          <Badge className="bg-[#5B3E96] text-white font-bold text-[10px] uppercase shrink-0">
            Unlocked
          </Badge>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-left">
        <div className="rounded-2xl border bg-white p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Active Examinations</span>
            <FileSpreadsheet className="h-4 w-4 text-[#5B3E96]" />
          </div>
          <div className="text-2xl font-serif font-extrabold text-slate-900">
            {activeExams.length}
          </div>
          <p className="text-[11px] text-slate-500">
            {examinations.length} total created this term
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Scanned Scripts</span>
            <Camera className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-serif font-extrabold text-slate-900">
            {totalScanned}
          </div>
          <p className="text-[11px] text-emerald-700 font-semibold">
            Mobile camera & batch queue active
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>DIPA Evaluation Queue</span>
            <Sparkles className="h-4 w-4 text-[#5B3E96]" />
          </div>
          <div className="text-2xl font-serif font-extrabold text-slate-900">
            {pendingDipaReviews}
          </div>
          <p className="text-[11px] text-purple-700 font-semibold">
            {totalMarked} marked by human examiners
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Organization Plan</span>
            <CreditCard className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-lg font-serif font-extrabold text-slate-900 capitalize">
            {currentOrg?.subscriptionPlan?.replace("_", " ") || "Term Standard"}
          </div>
          <Badge className="bg-emerald-100 text-emerald-800 border-none text-[10px] font-bold">
            Term Status: {currentOrg?.subscriptionStatus?.toUpperCase() || "ACTIVE"}
          </Badge>
        </div>
      </div>

      {/* Primary Examination Pipeline & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12 text-left">
        {/* Active Examination Status Card */}
        <div className="lg:col-span-7 rounded-3xl border bg-white p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider">
                Current Active Examination
              </span>
              <h3 className="font-serif text-lg font-bold text-slate-900 mt-0.5">
                {activeExam?.name || "SHS 3 Mock Examination 2026"}
              </h3>
              <p className="text-xs text-slate-500">
                Code: {activeExam?.code || "MOCK-MTH-3"} · Subject: {activeExam?.subject || "Core Mathematics"}
              </p>
            </div>
            <Badge className="bg-purple-100 text-[#5B3E96] border-none text-xs font-bold px-3 py-1">
              Status: {activeExam?.status?.toUpperCase() || "MARKING"}
            </Badge>
          </div>

          {/* Workflow Pipeline Progression */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-bold text-slate-700">
              <span>Exam Marking & Assembly Progress</span>
              <span>{markingProgressPct}% Completed</span>
            </div>
            <Progress value={markingProgressPct} className="h-2 bg-slate-100" />
          </div>

          {/* Workflow Steps Indicator */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1 pt-2">
            {[
              { label: "Draft", done: true },
              { label: "Ready", done: true },
              { label: "Processing", done: true },
              { label: "Marking", done: activeExam?.status === "marking" || activeExam?.status === "moderation" || activeExam?.status === "completed" },
              { label: "Moderation", done: activeExam?.status === "moderation" || activeExam?.status === "completed" },
              { label: "Completed", done: activeExam?.status === "completed" },
              { label: "Results Ready", done: activeExam?.status === "results_ready" },
              { label: "Released", done: activeExam?.status === "released" },
            ].map((step, idx) => (
              <div key={step.label} className="text-center space-y-1">
                <div
                  className={`h-2.5 rounded-full ${
                    step.done ? "bg-[#5B3E96]" : "bg-slate-200"
                  }`}
                />
                <span className="text-[9px] font-bold text-slate-500 block truncate">
                  {step.label}
                </span>
              </div>
            ))}
          </div>

          {/* Quick Action Navigation Buttons */}
          <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Button
              variant="outline"
              className="justify-start gap-2 h-auto py-3 text-xs font-bold border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200"
              onClick={() => navigate("/examiner/scanner")}
            >
              <Camera className="h-4 w-4 text-emerald-600 shrink-0" />
              <div className="text-left">
                <span className="block text-slate-900">Script Scanner</span>
                <span className="text-[10px] text-slate-500 font-normal">Smartphone camera scan</span>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start gap-2 h-auto py-3 text-xs font-bold border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200"
              onClick={() => navigate("/examiner/marking")}
            >
              <CheckSquare className="h-4 w-4 text-[#5B3E96] shrink-0" />
              <div className="text-left">
                <span className="block text-slate-900">Marking Engine</span>
                <span className="text-[10px] text-slate-500 font-normal">DIPA + Examiner review</span>
              </div>
            </Button>

            <Button
              variant="outline"
              className="justify-start gap-2 h-auto py-3 text-xs font-bold border-slate-200 bg-slate-50 hover:bg-purple-50 hover:border-purple-200"
              onClick={() => navigate("/examiner/moderation")}
            >
              <Sparkles className="h-4 w-4 text-amber-600 shrink-0" />
              <div className="text-left">
                <span className="block text-slate-900">Moderation</span>
                <span className="text-[10px] text-slate-500 font-normal">Senior Mark Review</span>
              </div>
            </Button>
          </div>
        </div>

        {/* Recent Examination Audit Log */}
        <div className="lg:col-span-5 rounded-3xl border bg-white p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h3 className="font-serif text-base font-bold text-slate-900">
              Audit Activity History
            </h3>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs font-bold text-[#5B3E96]"
              onClick={() => navigate("/examiner/audit")}
            >
              View All History <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="p-3 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{log.action}</span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {new Date(log.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-2">{log.details}</p>
                <div className="text-[10px] text-purple-700 font-semibold">
                  Actor: {log.actorName} ({log.actorRole})
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </ExaminerLayout>
  );
}
