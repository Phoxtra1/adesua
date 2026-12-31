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
  const required = isCareerAssessmentCompulsory(currentUser);
  const [retry, setRetry] = useState(0);
  const [verification, setVerification] = useState<{
    userId: string;
    status: VerificationStatus;
  } | null>(null);

  useEffect(() => {
    if (!userId || !required) return;
    let active = true;
    setVerification({ userId, status: "checking" });

    void (async () => {
      try {
        const { data, error } = await supabase
          .from("assessments")
          .select("id")
          .eq("user_id", userId)
          .eq("section", REQUIRED_CAREER_ASSESSMENT_SECTION)
          .limit(1)
          .maybeSingle();

        if (!active) return;
        if (error) {
          setVerification({ userId, status: "error" });
          return;
        }
        setVerification({ userId, status: data ? "complete" : "required" });
      } catch {
        if (active) setVerification({ userId, status: "error" });
      }
    })();

    return () => {
      active = false;
    };
  }, [userId, required, retry]);

  if (!required) return <>{children}</>;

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
          <h1 className="text-xl font-semibold text-foreground">Career Center access check</h1>
          <p className="text-sm leading-6 text-muted-foreground">
            Adesua could not verify whether your compulsory assessment has been saved. Career Center will remain locked until the result can be confirmed.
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
        <p className="text-sm text-muted-foreground">Checking your Career Center access…</p>
      </div>
    </div>
  );
}
