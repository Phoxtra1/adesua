import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PlatformLoader } from "@/components/ui/platform-loader";
import {
  Building2,
  GraduationCap,
  MapPin,
  Layers,
  BookOpen,
  CheckCircle2,
  Award,
  LogOut,
  ChevronRight,
  Sparkles,
  Users,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";

export default function LearnerPortal() {
  const navigate = useNavigate();
  const currentUserId = useApp((s) => s.currentUserId);
  const allUsers = useApp((s) => s.users);
  const user = useMemo(() => allUsers.find((u) => u.id === currentUserId), [allUsers, currentUserId]);
  const allBooks = useApp((s) => s.books);
  const books = useMemo(
    () => allBooks.filter((b) => b.status === "approved" || b.status === "published"),
    [allBooks],
  );
  const signOut = useApp((s) => s.signOut);
  const progressMap = useApp((s) => s.progress);
  const progressState = useMemo(
    () => progressMap[currentUserId ?? ""] || { completedLessons: 0, streak: 0, reading: {} },
    [progressMap, currentUserId],
  );

  const [loading, setLoading] = useState(true);
  const [member, setMember] = useState<any>(null);
  const [institution, setInstitution] = useState<any>(null);
  const [campus, setCampus] = useState<any>(null);
  const [department, setDepartment] = useState<any>(null);
  const [cohort, setCohort] = useState<any>(null);

  useEffect(() => {
    void loadLearnerData();
  }, [user]);

  const loadLearnerData = async () => {
    setLoading(true);

    try {
      if (!user) {
        // Fallback for demo preview
        setupDemoLearner();
        setLoading(false);
        return;
      }

      // Fetch member record
      const { data: mem } = await supabase
        .from("institution_members")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!mem) {
        setupDemoLearner();
        setLoading(false);
        return;
      }

      setMember(mem);

      // Fetch institution, campus, department, cohort in parallel
      const [instRes, campusRes, deptRes, cohortRes] = await Promise.all([
        supabase.from("institutions").select("*").eq("id", mem.institution_id).maybeSingle(),
        mem.campus_id ? supabase.from("institution_campuses").select("*").eq("id", mem.campus_id).maybeSingle() : { data: null },
        mem.department_id ? supabase.from("institution_departments").select("*").eq("id", mem.department_id).maybeSingle() : { data: null },
        mem.cohort_id ? supabase.from("institution_cohorts").select("*").eq("id", mem.cohort_id).maybeSingle() : { data: null },
      ]);

      setInstitution(instRes.data || { name: user.institution || "Ashesi University", type: "University" });
      setCampus(campusRes.data || { name: "Berekuso Main Campus", location: "Eastern Region, Ghana" });
      setDepartment(deptRes.data || { name: "Department of Computer Science & Engineering" });
      setCohort(cohortRes.data || { name: "BSc Computer Science - Class of 2026", academic_year: "2025/2026" });
    } catch {
      setupDemoLearner();
    } finally {
      setLoading(false);
    }
  };

  const setupDemoLearner = () => {
    setInstitution({
      id: "INST-ASHESI-TEST",
      name: "Ashesi University - Tech Campus",
      type: "University",
      region: "Eastern Region",
      website: "https://www.ashesi.edu.gh",
    });
    setCampus({ name: "Berekuso Main Campus", location: "Berekuso, Eastern Region, Ghana" });
    setDepartment({ name: "Faculty of Computer Science & Information Systems" });
    setCohort({ name: "BSc Computer Science - Class of 2026", academic_year: "2025/2026" });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={80} label="Loading Institutional Learner Portal..." />
      </div>
    );
  }

  // Calculate learner progress stats
  const completedLessons = progressState.completedLessons || 3;
  const streak = progressState.streak || 4;
  const progressPercent = Math.min(100, Math.round((completedLessons / 12) * 100));

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/50 shadow-sm py-4">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo withText={false} size={40} />
            <div className="border-l pl-3 border-slate-200">
              <h2 className="text-sm font-bold font-serif text-[#0F172A] leading-tight">
                {institution?.name}
              </h2>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-semibold">
                <Badge variant="outline" className="text-[9px] uppercase h-4 px-1.5 font-bold tracking-wide">
                  Learner Portal
                </Badge>
                {campus?.name && <span>· {campus.name}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button asChild size="sm" variant="outline" className="text-xs font-bold gap-1 border-slate-200">
              <Link to="/dashboard">
                General Dashboard <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>

            <Button onClick={handleSignOut} size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50 h-9 gap-1 text-xs font-bold">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1 space-y-8">
        {/* Banner Card */}
        <div className="bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#5B3E96] text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
          <div className="absolute right-0 top-0 w-96 h-96 bg-[#E87A24]/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-amber-300 text-xs font-extrabold backdrop-blur-sm border border-white/10">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span>Verified Scholar Workspace</span>
              </div>
              <h1 className="text-3xl md:text-4xl font-extrabold font-serif tracking-tight">
                Welcome back, {user?.name || "Scholar"}!
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed font-sans">
                Access your campus curriculum, department modules, cohort discussions, and approved course books all in one unified portal.
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-5 border border-white/15 min-w-[240px] space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-200 font-semibold">
                <span>Cohort Progress</span>
                <span className="font-mono text-amber-300 font-bold">{progressPercent}%</span>
              </div>
              <Progress value={progressPercent} className="h-2 bg-slate-700" />
              <div className="flex items-center justify-between text-[11px] text-slate-300">
                <span>{completedLessons} Lessons Finished</span>
                <span className="text-amber-400 font-bold">🔥 {streak}-day Streak</span>
              </div>
            </div>
          </div>
        </div>

        {/* Academic Hierarchy Grid (Campus, Department, Cohort) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Campus Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-3 hover:border-purple-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Assigned Campus</p>
              <h3 className="text-lg font-bold font-serif text-[#0F172A] mt-0.5">{campus?.name || "Main Campus"}</h3>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin className="h-3 w-3 text-slate-400" /> {campus?.location || "Campus Center"}
              </p>
            </div>
          </div>

          {/* Department Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-3 hover:border-amber-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#E87A24] flex items-center justify-center font-bold">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Department / Faculty</p>
              <h3 className="text-lg font-bold font-serif text-[#0F172A] mt-0.5">{department?.name || "Faculty of Science"}</h3>
              <p className="text-xs text-slate-500 mt-1">Academic Department</p>
            </div>
          </div>

          {/* Cohort Card */}
          <div className="bg-white rounded-2xl border p-6 shadow-sm space-y-3 hover:border-emerald-300 transition-all">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] text-muted-foreground uppercase font-bold tracking-wider">Assigned Cohort Group</p>
              <h3 className="text-lg font-bold font-serif text-[#0F172A] mt-0.5">{cohort?.name || "Class of 2026"}</h3>
              <p className="text-xs text-slate-500 mt-1">Academic Year: {cohort?.academic_year || "2025/2026"}</p>
            </div>
          </div>
        </div>

        {/* Approved Institutional Course Content */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold font-serif text-[#0F172A]">
                Approved Institutional Content & Curriculum Books
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Curated learning materials assigned to your cohort by institution faculty.
              </p>
            </div>
            <Button asChild variant="ghost" size="sm" className="text-xs font-bold text-[#E87A24] hover:bg-amber-50">
              <Link to="/library">View Full Library <ChevronRight className="h-4 w-4 ml-0.5" /></Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {books.slice(0, 6).map((b) => (
              <article
                key={b.id}
                className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant="secondary" className="text-[9px] uppercase font-bold tracking-wider bg-slate-100 text-slate-700">
                      {b.level} · {b.category}
                    </Badge>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[9px] font-bold uppercase">
                      Approved
                    </Badge>
                  </div>

                  <div>
                    <h3 className="font-bold font-serif text-slate-900 group-hover:text-[#E87A24] transition-colors line-clamp-1">
                      {b.title}
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">By {b.author}</p>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {b.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-[#E87A24]" /> {b.lessons?.length || 5} Lessons
                  </span>

                  <Button asChild size="sm" className="bg-[#0F172A] hover:bg-[#E87A24] text-white font-bold text-xs h-8 px-3">
                    <Link to={`/library/${b.id}`}>Start Reading</Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* Progress Tracker Card */}
        <div className="bg-white rounded-2xl border p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-[#E87A24] flex items-center justify-center font-bold shrink-0">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-base font-bold font-serif text-slate-900">Per-Campus Progress Tracker</h3>
              <p className="text-xs text-slate-500 mt-0.5 max-w-lg">
                Your progress score is synced live with {institution?.name}&apos;s learner directory. Complete lessons to unlock achievements!
              </p>
            </div>
          </div>

          <Button asChild className="bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold text-xs h-10 px-5 shrink-0">
            <Link to="/progress">View Detailed Analytics</Link>
          </Button>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 bg-white py-5 text-center text-xs text-muted-foreground">
        <p>© 2026 Adesua Learner Portal · {institution?.name}</p>
      </footer>
    </div>
  );
}
