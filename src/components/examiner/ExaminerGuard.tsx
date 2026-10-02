import React, { useEffect } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";
import { appwrite } from "@/lib/appwrite";
import { Query } from "appwrite";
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

  useEffect(() => {
    void useExaminer.getState().initAppwriteSync();
  }, []);

  // Keep Examiner in step with the central Test Mode switch (Admin > Settings)
  useEffect(() => {
    let alive = true;
    const pull = async () => {
      try {
        const res: any = await appwrite.listDocuments("platform_settings", [Query.limit(1)]);
        const v = res?.documents?.[0]?.test_mode;
        if (!alive || v === undefined || v === null) return;
        const next = !!v;
        if (useApp.getState().settings.testMode !== next) {
          useApp.setState((st) => ({ settings: { ...st.settings, testMode: next } }));
        }
        try { localStorage.setItem("adesua-test-mode", JSON.stringify(next)); } catch {}
      } catch {}
    };
    void pull();
    const t = setInterval(pull, 30000);
    const onVis = () => document.visibilityState === "visible" && void pull();
    document.addEventListener("visibilitychange", onVis);
    return () => { alive = false; clearInterval(t); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  // 1. Dormant System Activation Check
  if (!bypassActivationCheck && !systemEnabled) {
    return <ExaminerComingSoon />;
  }

  // Mobile pairing session check via QR URL (e.g. /examiner/capture?session=sess_1234&mode=mobile)
  const isCaptureSessionScan = location.search.includes("session=");

  // 2. Unauthenticated Examiner Access -> Render Examiner Login & Self-Service Registration
  if (!currentExaminer && !allowUnauthenticated && !isCaptureSessionScan) {
    return <ExaminerAuth />;
  }

  if (isCaptureSessionScan) {
    return <>{children}</>;
  }

  // 3. Suspended Account Check
  if (currentExaminer && currentExaminer.status === "suspended") {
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
  if (currentExaminer && allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(currentExaminer.role)) {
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
    location.pathname.includes("/examiner/capture") ||
    location.pathname.includes("/examiner/scanner") ||
    location.pathname.includes("/examiner/document-scanner") ||
    location.pathname.includes("/examiner/marking") ||
    location.pathname.includes("/examiner/moderation") ||
    location.pathname.includes("/examiner/results") ||
    location.pathname.includes("/examiner/delivery");

  const now = new Date();
  const orgEnd = currentOrg?.subscriptionEnd ? new Date(currentOrg.subscriptionEnd) : null;
  const subEnd = currentSub?.periodEnd ? new Date(currentSub.periodEnd) : null;
  const expiryDate = orgEnd || subEnd;

  const isExpired = expiryDate ? now >= expiryDate : false;

  const hasActiveSubscription =
    !isExpired &&
    (currentSub?.status === "active" || currentOrg?.subscriptionStatus === "active");

  if (!testMode && isPremiumFeatureRoute && !hasActiveSubscription) {
    return <Navigate to="/examiner/subscriptions" replace />;
  }

  return <>{children}</>;
}
