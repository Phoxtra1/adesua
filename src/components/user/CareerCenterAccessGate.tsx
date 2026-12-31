import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "react-router-dom";
import { Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import {
  isCareerAssessmentCompulsory,
  REQUIRED_CAREER_ASSESSMENT_SECTION,
} from "@/lib/careerAssessment";

type VerificationStatus = "checking" | "complete" | "required" | "error";

export function CareerCenterAccessGate({ children }: { children: ReactNode }) {
  const userId = useApp((state) => state.currentUserId);
  const currentUser = useApp((state) => state.currentUser());
  const requiresAssessment =
    currentUser?.id === userId && isCareerAssessmentCompulsory(currentUser);
  const [retry, setRetry] = useState(0);
  const [verification, setVerification] = useState<{
    userId: string;
    status: VerificationStatus;
  } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    // cloud-accounts has already authenticated this account and returned its
    // profile. The rollout flag is the only enforcement signal: a missing or
    // false flag means this is a legacy/exempt account. Do not re-query the new
    // profile column here; a schema/cache mismatch must never lock out existing
    // learners who were registered before the rule was introduced.
    if (!requiresAssessment) {
      setVerification({ userId, status: "complete" });
      return () => {
        active = false;
      };
    }

    setVerification({ userId, status: "checking" });

    void (async () => {
      try {
        const { data: assessment, error: assessmentError } = await supabase
          .from("assessments")
          .select("id")
          .eq("user_id", userId)
          .eq("section", REQUIRED_CAREER_ASSESSMENT_SECTION)
          .limit(1)
          .maybeSingle();

        if (!active) return;
        if (assessmentError) {
          setVerification({ userId, status: "error" });
          return;
        }
        setVerification({ userId, status: assessment ? "complete" : "required" });
      } catch {
        if (active) setVerification({ userId, status: "error" });
      }
    })();

    return () => {
      active = false;
    };
  }, [userId, requiresAssessment, retry]);

  const status =
    verification?.userId === userId ? verification.status : "checking";

  if (status === "complete") return <>{children}</>;
  if (status === "required") {
    return (
      <Navigate
        to="/assessment"
        replace
        state={{ from: "/career-center", assessmentRequired: true }}
      />
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl border bg-card p-7 text-center shadow-sm space-y-4">
          <ShieldCheck className="mx-auto h-9 w-9 text-[#E87A24]" />
          <h1 className="text-xl font-semibold text-foreground">Assessment verification</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Adesua could not confirm your compulsory assessment. This check applies only to new JHS and SHS accounts marked for enforcement. Please retry after checking your connection.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => setRetry((value) => value + 1)}>
              <RefreshCw className="mr-2 h-4 w-4" /> Check again
            </Button>
            <Button asChild variant="outline">
              <Link to="/assessment">Open assessment</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="text-center space-y-3">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#E87A24]" />
        <p className="text-sm text-muted-foreground">Checking your assessment…</p>
      </div>
    </div>
  );
}
