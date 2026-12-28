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
