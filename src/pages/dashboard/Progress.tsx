import { useNavigate } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { useEntitlement } from "@/hooks/useEntitlement";
import { Trophy, BookOpen, Star, Sparkles, Lock } from "lucide-react";

export default function UserProgress() {
  const navigate = useNavigate();
  const progress = useProgress();
  const { hasAccess, ready: planReady } = useEntitlement();
  const canViewAssessmentDetails = planReady && hasAccess("basic");

  const completedCount = progress.completedLessons;
  const streak = progress.streak;
  const achievements = progress.achievements;
  const assessments = progress.assessments;

  return (
    <UserLayout activeKey="overview">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-foreground">My Learning Progress</h1>
        <p className="text-sm text-muted-foreground mt-1">Track course achievements, streaking metrics, and profiling results</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Streak & Completion Widgets */}
        <div className="surface p-5 rounded-2xl border bg-card text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-orange-50 text-[#E87A24] flex items-center justify-center mx-auto text-xl font-bold">
            🔥 {streak}
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-800">Active Day Streak</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Consecutive days logging into Adesua</p>
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-purple-50 text-[#5B3E96] flex items-center justify-center mx-auto">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-800">{completedCount} Lessons Done</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Completed study courses</p>
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-yellow-50 text-yellow-600 flex items-center justify-center mx-auto">
            <Star className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm text-slate-800">{assessments.length} Profile Quizzes</h3>
            <p className="text-xs text-muted-foreground mt-0.5">Profiling evaluations complete</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 mt-6">
        {/* Achievements list */}
        <div className="surface p-6 rounded-2xl border bg-card space-y-4">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Earned Milestones</h2>
          {achievements.length === 0 ? (
            <p className="text-xs text-muted-foreground">Complete course modules or assessments to earn badges.</p>
          ) : (
            <div className="space-y-3">
              {achievements.map((ach) => (
                <div key={ach} className="flex items-center gap-3 p-3 bg-slate-50 border rounded-xl">
                  <Trophy className="h-4 w-4 text-amber-500 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{ach}</p>
                    <p className="text-[10px] text-muted-foreground">Mastery milestone earned</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Assessment Scoring History */}
        <div className="surface p-6 rounded-2xl border bg-card space-y-4">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Profiling History</h2>
          {!planReady ? (
            <p className="text-xs text-muted-foreground">Verifying your subscription…</p>
          ) : assessments.length === 0 ? (
            <p className="text-xs text-muted-foreground">Take the free aptitude profiling assessment to build your history.</p>
          ) : canViewAssessmentDetails ? (
            <div className="space-y-3">
              {assessments.map((a, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-[#5B3E96]/5 border border-purple-100 rounded-xl">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#5B3E96]" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">{a.section}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(a.completedAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#5B3E96]">
                    {a.score} / {a.total}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
                <Lock className="h-5 w-5" />
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                You have completed {assessments.length} assessment{assessments.length === 1 ? "" : "s"}. Scores and detailed profiling history are included with the Basic plan.
              </p>
              <Button onClick={() => navigate("/dashboard/subscription")} className="action-bg text-xs font-bold">
                Upgrade to Basic Plan
              </Button>
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}
