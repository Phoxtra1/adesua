import { useState, useMemo } from "react";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { BookOpen, Flame, Trophy, Star, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackModal } from "@/components/FeedbackModal";

export default function UserOverview() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const allBooks = useApp((s) => s.books);
  const allCareers = useApp((s) => s.careers);
  const allScholarships = useApp((s) => s.scholarships);
  const books = useMemo(() => allBooks.filter((b) => b.status === "published"), [allBooks]);
  const careers = useMemo(() => allCareers.filter((c) => c.published), [allCareers]);
  const scholarships = useMemo(() => allScholarships.filter((x) => x.published), [allScholarships]);
  const progress = useProgress();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  const stats = [
    { label: "Lessons completed", value: progress.completedLessons, icon: BookOpen },
    { label: "Day streak", value: progress.streak, icon: Flame },
    { label: "Achievements", value: progress.achievements.length, icon: Trophy },
    { label: "Assessments", value: progress.assessments.length, icon: Star },
  ];

  return (
    <UserLayout activeKey="overview">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold">Welcome back, {user?.name?.split(" ")[0]}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">{user?.level} · {user?.institution}</p>
            <span className="text-slate-300">|</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFeedbackOpen(true)}
              className="h-7 text-xs font-semibold text-[#5B3E96] border-[#5B3E96]/30 hover:bg-[#5B3E96]/10"
            >
              <MessageSquare className="mr-1.5 h-3.5 w-3.5" /> Submit Feedback
            </Button>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="surface p-5 rounded-2xl border bg-card shadow-[0_2px_15px_-3px_rgba(0,0,0,0.02)]">
            <s.icon className="h-5 w-5 text-action text-[#E87A24]" />
            <p className="display mt-3 text-3xl font-semibold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        {[
          ["Library", books.length, "study materials available"],
          ["Career pathways", careers.length, "published pathways"],
          ["Scholarships", scholarships.length, "open opportunities"],
        ].map(([t, n, s]) => (
          <div key={t as string} className="surface p-5 rounded-2xl border bg-card">
            <p className="text-sm font-semibold">{t as string}</p>
            <p className="display mt-2 text-2xl font-semibold">{n as number}</p>
            <p className="text-xs text-muted-foreground">{s as string}</p>
          </div>
        ))}
      </div>
      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </UserLayout>
  );
}
