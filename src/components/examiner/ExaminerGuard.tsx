import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";
import type { ExaminerRole } from "@/lib/types";
import ExaminerComingSoon from "@/pages/examiner/ComingSoon";
import ExaminerAuth from "@/pages/examiner/ExaminerAuth";

interface ExaminerGuardProps {
  children: React.ReactNode;
  allowedRoles?: ExaminerRole[];
  bypassActivationCheck?: boolean;
  allowUnauthenticated?: boolean;
}

export function ExaminerGuard({
  children,
  allowedRoles,
  bypassActivationCheck = false,
  allowUnauthenticated = false,
}: ExaminerGuardProps) {
  const location = useLocation();
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const currentSub = useExaminer((s) => s.currentSubscription);
  const testMode = useApp((s) => s.settings.testMode);

  // 1. Dormant System Activation Check
  if (!bypassActivationCheck && !systemEnabled) {
    return <ExaminerComingSoon />;
  }

  // 2. Unauthenticated Examiner Access -> Render Examiner Login & Self-Service Registration
  if (!currentExaminer) {
    return <ExaminerAuth />;
  }

  // 3. Suspended Account Check
  if (currentExaminer.status === "suspended") {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-3xl border border-rose-200 bg-white p-8 shadow-md space-y-4">
          <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto text-xl font-bold">
            🚫
          </div>
          <h2 className="text-xl font-serif font-bold text-slate-900">Account Suspended</h2>
          <p className="text-xs text-slate-600">
            Your Examiner account has been suspended by the Platform System Manager. Operational examination access is locked.
          </p>
        </div>
      </div>
    );
  }

  // 4. Role Authorization Check
  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(currentExaminer.role)) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-3xl border border-amber-200 bg-white p-8 shadow-md space-y-4">
          <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-xl font-bold">
            🔒
          </div>
          <h2 className="text-xl font-serif font-bold text-slate-900">Access Restricted</h2>
          <p className="text-xs text-slate-600">
            Your current Examiner role (<strong className="capitalize">{currentExaminer.role.replace(/_/g, " ")}</strong>) does not have permission to view this section.
          </p>
        </div>
      </div>
    );
  }

  // 5. Hard Paywall Enforcement (Active when Central Test Mode is OFF)
  const isPremiumFeatureRoute =
    location.pathname.includes("/examiner/exams") ||
    location.pathname.includes("/examiner/scanner") ||
    location.pathname.includes("/examiner/document-scanner") ||
    location.pathname.includes("/examiner/batch-upload") ||
    location.pathname.includes("/examiner/marking") ||
    location.pathname.includes("/examiner/moderation") ||
    location.pathname.includes("/examiner/results");

  const hasActiveSubscription =
    currentSub?.status === "active" || currentOrg?.subscriptionStatus === "active";

  if (!testMode && isPremiumFeatureRoute && !hasActiveSubscription) {
    if (currentExaminer.role === "chief_examiner" || currentExaminer.role === "school_admin" || currentExaminer.role === "platform_manager") {
      return <Navigate to="/examiner/subscriptions" replace />;
    }
    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-3xl border border-amber-200 bg-white p-8 shadow-md space-y-4">
          <div className="h-12 w-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-xl font-bold">
            💳
          </div>
          <h2 className="text-xl font-serif font-bold text-slate-900">Subscription Required</h2>
          <p className="text-xs text-slate-600">
            Your school organization (<strong>{currentOrg?.name || "School"}</strong>) does not have an active term subscription.
            Contact your school's Chief Examiner to subscribe via Paystack to unlock operational tools.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
