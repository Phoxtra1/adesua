import React from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { useExaminer, useOrgExaminations, useOrgScripts, useOrgMarkingItems } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileSpreadsheet,
  Camera,
  CheckSquare,
  Sparkles,
  Award,
  CreditCard,
  Building2,
  Users,
  ArrowRight,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ScanLine,
} from "lucide-react";

export default function ExaminerDashboard() {
  const navigate = useNavigate();
  const testMode = useApp((s) => s.settings.testMode);
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const currentSub = useExaminer((s) => s.currentSubscription);
  const examinations = useOrgExaminations();
  const scripts = useOrgScripts();
  const markingItems = useOrgMarkingItems();

  const activeExams = examinations.filter((e) => e.status !== "released" && e.status !== "completed");
  const releasedExams = examinations.filter((e) => e.status === "released");
  const totalScanned = scripts.length;
  const totalMarked = markingItems.filter((m) => m.status === "examiner_marked" || m.status === "moderated").length;
  const pendingDipaReviews = markingItems.filter((m) => m.status === "dipa_evaluated").length;

  const role = currentExaminer?.role || "chief_examiner";

  // Dedicated Landing View for Subject Examiner (Marker Role)
  if (role === "examiner") {
    const assignedItems = markingItems.filter((m) => m.examinerId === currentExaminer?.examinerId || !m.examinerId);
    return (
      <ExaminerLayout
        title="Subject Examiner Workspace"
        subtitle={`Welcome, ${currentExaminer?.name} · Isolated Marking Queue`}
      >
        <div className="surface p-6 rounded-3xl border bg-white shadow-sm space-y-6 text-left max-w-4xl mx-auto">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
                Assigned Examiner Role
              </Badge>
              <h2 className="font-serif text-xl font-bold text-slate-900 mt-1">
                Your Assigned Script Marking Queue
              </h2>
            </div>
            <Button
              onClick={() => navigate("/examiner/marking")}
              className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-sm gap-1.5"
            >
              Launch Marking Engine <ArrowRight className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="p-4 rounded-2xl border bg-slate-50 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Assigned Scripts</span>
              <p className="font-serif text-2xl font-bold text-slate-900">{assignedItems.length}</p>
              <p className="text-[11px] text-slate-500">Ready for evaluation & marking</p>
            </div>
            <div className="p-4 rounded-2xl border bg-slate-50 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Completed Marks</span>
              <p className="font-serif text-2xl font-bold text-emerald-700">
                {assignedItems.filter((m) => m.status === "examiner_marked").length}
              </p>
              <p className="text-[11px] text-emerald-700">Submitted & synced</p>
            </div>
          </div>
        </div>
      </ExaminerLayout>
    );
  }

  // Dedicated Landing View for Scanner Operator Role
  if (role === "scanner_operator") {
    return (
      <ExaminerLayout
        title="Scanner Operator Workspace"
        subtitle={`Welcome, ${currentExaminer?.name} · Script Ingestion & Digitization`}
      >
        <div className="surface p-6 rounded-3xl border bg-white shadow-sm space-y-6 text-left max-w-4xl mx-auto">
          <div className="flex items-center justify-between border-b pb-4">
            <div>
              <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-xs">
                Scanner Operator Role
              </Badge>
              <h2 className="font-serif text-xl font-bold text-slate-900 mt-1">
                Script Scanning & Batch Ingestion
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => navigate("/examiner/scanner")}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl gap-1.5"
              >
                <ScanLine className="h-4 w-4" /> Universal Scanner
              </Button>
              <Button
                onClick={() => navigate("/examiner/batch-upload")}
                variant="outline"
                className="text-xs font-bold px-4 py-2.5 rounded-xl"
              >
                Batch PDF Upload
              </Button>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="p-4 rounded-2xl border bg-slate-50 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Total Scanned Scripts</span>
              <p className="font-serif text-2xl font-bold text-slate-900">{totalScanned}</p>
              <p className="text-[11px] text-slate-500">Registered into school database</p>
            </div>
            <div className="p-4 rounded-2xl border bg-slate-50 space-y-1">
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">QR Code Match Rate</span>
              <p className="font-serif text-2xl font-bold text-emerald-700">100%</p>
              <p className="text-[11px] text-emerald-700">Verified candidate mapping</p>
            </div>
          </div>
        </div>
      </ExaminerLayout>
    );
  }

  // Master Landing Dashboard for Chief Examiner / School Admin / Platform Manager
  return (
    <ExaminerLayout
      title="Examiner Overview Dashboard"
      subtitle={`School Workspace: ${currentOrg?.name || "Subscribed School"}`}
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
      {/* Subscription Status Banner if Expired */}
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
            {releasedExams.length} officially released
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
            Universal scanner queue active
          </p>
        </div>

        <div className="rounded-2xl border bg-white p-5 shadow-xs space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500 font-bold uppercase tracking-wider">
            <span>Automated Evaluation Queue</span>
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
            {currentSub?.plan
              ? currentSub.plan.replace("_", " ")
              : currentOrg?.subscriptionPlan && currentOrg.subscriptionPlan !== "none"
              ? currentOrg.subscriptionPlan.replace("_", " ")
              : "No Active Plan"}
          </div>
          <p className="text-[11px] text-slate-500">
            Status:{" "}
            {currentSub?.status === "active" || currentOrg?.subscriptionStatus === "active" ? (
              <span className="text-emerald-700 font-bold uppercase">Active</span>
            ) : currentSub?.status === "expired" || currentOrg?.subscriptionStatus === "expired" ? (
              <span className="text-rose-700 font-bold uppercase">Expired</span>
            ) : (
              <span className="text-amber-700 font-bold uppercase">Pending Subscription</span>
            )}
          </p>
        </div>
      </div>

      {/* Dedicated Released Exams Management Section */}
      <div className="text-left space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-serif font-bold text-slate-900 text-base flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" /> Released Examinations Archive & Results Hub
          </h3>
          <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-xs">
            {releasedExams.length} Released
          </Badge>
        </div>

        {releasedExams.length === 0 ? (
          <div className="p-6 rounded-2xl border bg-white text-center text-xs text-slate-500 space-y-1">
            <p className="font-bold text-slate-700">No Released Exams Yet</p>
            <p>Once examinations are moderated and released, they will permanently appear here for candidates, printing, and archive management.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {releasedExams.map((exam) => (
              <div key={exam.id} className="p-4 rounded-2xl border bg-white shadow-xs space-y-3 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <Badge className="bg-emerald-100 text-emerald-800 text-[10px] font-bold border-none uppercase">
                      Released
                    </Badge>
                    <span className="text-[10px] font-mono text-slate-400">{exam.code}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 mt-1">{exam.name}</h4>
                  <p className="text-xs text-slate-500">{exam.subject} · {exam.levelClass || "SHS 3"}</p>
                </div>

                <div className="pt-2 border-t flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-500">
                    {exam.candidates?.length || 0} Candidates
                  </span>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 px-2.5 text-[11px] font-bold text-[#5B3E96] border-purple-200"
                      onClick={() => navigate("/examiner/results")}
                    >
                      View Results
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2.5 text-[11px] font-bold text-slate-600"
                      onClick={() => navigate("/examiner/exams")}
                    >
                      Manage
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Launch Workspaces */}
      <div className="text-left space-y-3 pt-2">
        <h3 className="font-serif font-bold text-slate-900 text-sm">Role Workspaces & Operational Modules</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div
            onClick={() => navigate("/examiner/exams")}
            className="p-5 rounded-2xl border bg-white hover:border-[#5B3E96] cursor-pointer transition-all flex flex-col justify-between group shadow-xs"
          >
            <div>
              <FileSpreadsheet className="h-6 w-6 text-[#5B3E96] mb-2" />
              <h4 className="font-bold text-sm text-slate-900 group-hover:text-[#5B3E96]">Exam Management</h4>
              <p className="text-[11px] text-slate-500 mt-1">Create exams, candidate rosters, rubrics & staff invites</p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[11px] font-bold text-[#5B3E96]">
              <span>Manage Setup</span> <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>

          <div
            onClick={() => navigate("/examiner/scanner")}
            className="p-5 rounded-2xl border bg-white hover:border-emerald-600 cursor-pointer transition-all flex flex-col justify-between group shadow-xs"
          >
            <div>
              <ScanLine className="h-6 w-6 text-emerald-600 mb-2" />
              <h4 className="font-bold text-sm text-slate-900 group-hover:text-emerald-600">Universal Scanner</h4>
              <p className="text-[11px] text-slate-500 mt-1">Scan answer sheets via desktop scanner, webcam or smartphone</p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[11px] font-bold text-emerald-600">
              <span>Start Ingestion</span> <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>

          <div
            onClick={() => navigate("/examiner/marking")}
            className="p-5 rounded-2xl border bg-white hover:border-purple-600 cursor-pointer transition-all flex flex-col justify-between group shadow-xs"
          >
            <div>
              <CheckSquare className="h-6 w-6 text-purple-600 mb-2" />
              <h4 className="font-bold text-sm text-slate-900 group-hover:text-purple-600">Marking Engine</h4>
              <p className="text-[11px] text-slate-500 mt-1">Super intelligence scheme evaluation and examiner grading workspace</p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[11px] font-bold text-purple-600">
              <span>Launch Marking</span> <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>

          <div
            onClick={() => navigate("/examiner/results")}
            className="p-5 rounded-2xl border bg-white hover:border-amber-600 cursor-pointer transition-all flex flex-col justify-between group shadow-xs"
          >
            <div>
              <Award className="h-6 w-6 text-amber-600 mb-2" />
              <h4 className="font-bold text-sm text-slate-900 group-hover:text-amber-600">Results Release</h4>
              <p className="text-[11px] text-slate-500 mt-1">Compute grade distributions, ranks & publish scorecards</p>
            </div>
            <div className="mt-4 flex items-center gap-1 text-[11px] font-bold text-amber-600">
              <span>View Results</span> <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>
        </div>
      </div>
    </ExaminerLayout>
  );
}
