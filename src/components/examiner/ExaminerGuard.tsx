import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
import type { ExaminerRole } from "@/lib/types";
import ExaminerComingSoon from "@/pages/examiner/ComingSoon";
import ExaminerAuth from "@/pages/examiner/ExaminerAuth";

interface ExaminerGuardProps {
  children: React.ReactNode;
  allowedRoles?: ExaminerRole[];
  bypassActivationCheck?: boolean;
  /** Auth/landing routes render for signed-out visitors. */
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

  // 1. Dormant System Activation Check (EXAMINER_SYSTEM_ENABLED=false)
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
            Your current Examiner role (<strong className="capitalize">{currentExaminer.role.replace("_", " ")}</strong>) does not have permission to view this section.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
