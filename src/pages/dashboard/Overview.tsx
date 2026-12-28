import { useMemo } from "react";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import {
  BookOpen,
  Flame,
  Trophy,
  Star,
} from "lucide-react";

export default function UserOverview() {
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser || { name: "Learner", level: "SHS", institution: "" };
  const allBooks = useApp((s) => s.books);
  const allCareers = useApp((s) => s.careers);
  const allScholarships = useApp((s) => s.scholarships);
  const allOpportunities = useApp((s) => s.opportunities);
  const books = useMemo(() => (Array.isArray(allBooks) ? allBooks : []).filter((b) => b.status === "published" || (b as any).published !== false), [allBooks]);
  const careers = useMemo(() => (Array.isArray(allCareers) ? allCareers : []).filter((c) => c.published !== false), [allCareers]);
  const scholarships = useMemo(() => (Array.isArray(allScholarships) ? allScholarships : []).filter((x) => x.published !== false), [allScholarships]);
  const opportunities = useMemo(() => (Array.isArray(allOpportunities) ? allOpportunities : []).filter((x) => x.published !== false), [allOpportunities]);
  const progress = useProgress();

  const stats = [
    { label: "Lessons completed", value: progress?.completedLessons ?? 0, icon: BookOpen },
    { label: "Day streak", value: progress?.streak ?? 0, icon: Flame },
    { label: "Achievements", value: progress?.achievements?.length ?? 0, icon: Trophy },
    { label: "Assessments", value: progress?.assessments?.length ?? 0, icon: Star },
  ];

  return (
    <UserLayout activeKey="overview">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold">Akwaaba, {user?.name?.split(" ")[0]}</h1>
          <p className="text-sm text-muted-foreground mt-1">{user?.level}{user?.institution ? ` · ${user.institution}` : ""}</p>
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

      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {[
          ["Library", books.length, "study materials available"],
          ["Career Pathways", careers.length, "published pathways"],
          ["Opportunities", opportunities.length, "active listings"],
          ["Scholarships", scholarships.length, "open funding grants"],
        ].map(([t, n, s]) => (
          <div key={t as string} className="surface p-5 rounded-2xl border bg-card">
            <p className="text-sm font-semibold">{t as string}</p>
            <p className="display mt-2 text-2xl font-semibold">{n as number}</p>
            <p className="text-xs text-muted-foreground">{s as string}</p>
          </div>
        ))}
      </div>
    </UserLayout>
  );
}
