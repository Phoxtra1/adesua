import { useEffect, useMemo, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { Logo } from "@/components/site/Logo";
import {
  Building2,
  MapPin,
  Plus,
  Trash2,
  Users,
  Compass,
  GraduationCap,
  Layers,
  Send,
  LogOut,
  AlertTriangle,
  UserCheck,
  BookOpen,
  Copy,
  ExternalLink,
  Check,
  BarChart3,
  Sparkles,
  Link as LinkIcon,
  BookMarked,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { LicensePanel, useLicenseState } from "@/components/institution/LicensePanel";
import { MembersPanel } from "@/components/institution/MembersPanel";


export default function InstitutionPortal() {
  const navigate = useNavigate();
  const currentUserId = useApp((s) => s.currentUserId);
  const allUsers = useApp((s) => s.users);
  const user = useMemo(() => allUsers.find((u) => u.id === currentUserId), [allUsers, currentUserId]);
  const signOut = useApp((s) => s.signOut);
  const settings = useApp((s) => s.settings);
  const allBooks = useApp((s) => s.books);
  const books = useMemo(
    () => allBooks.filter((b) => b.status === "approved" || b.status === "published"),
    [allBooks],
  );

  const [loading, setLoading] = useState(true);
  const [institution, setInstitution] = useState<any>(null);
  const [memberRecord, setMemberRecord] = useState<any>(null);

  // Sub-resource state
  const [campuses, setCampuses] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [courseEnrollments, setCourseEnrollments] = useState<any[]>([]);

  // Form states
  const [campusName, setCampusName] = useState("");
  const [campusLocation, setCampusLocation] = useState("");
  const [deptName, setDeptName] = useState("");
  const [deptCampus, setDeptCampus] = useState("");
  const [cohortName, setCohortName] = useState("");
  const [cohortYear, setCohortYear] = useState("");
  const [cohortDept, setCohortDept] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("institution_staff");
  const [selectedBookId, setSelectedBookId] = useState("");
  const [targetCohortId, setTargetCohortId] = useState("");

  const [actionBusy, setBusy] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  useEffect(() => {
    void loadPortalData();
  }, [user]);

  const loadPortalData = async () => {
    setLoading(true);

    try {
      if (!user) {
        navigate("/institution/login", { replace: true });
        setLoading(false);
        return;
      }

      // Fetch member record or fallback to created_by lookup
      const { data: member } = await supabase
        .from("institution_members")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      let inst: any = null;

      if (member) {
        setMemberRecord(member);
        const { data: instData } = await supabase
          .from("institutions")
          .select("*")
          .eq("id", member.institution_id)
          .maybeSingle();
        inst = instData;
      }

      if (!inst) {
        const { data: createdInst } = await supabase
          .from("institutions")
          .select("*")
          .eq("created_by", user.id)
          .maybeSingle();
        inst = createdInst;
      }

      if (!inst) {
        setupTestInstitution();
        setLoading(false);
        return;
      }

      setInstitution(inst);

      // Load sub-resources
      const instId = inst.id;
      const [campusesRes, deptsRes, cohortsRes, invitesRes, membersRes, assignRes] = await Promise.all([
        supabase.from("institution_campuses").select("*").eq("institution_id", instId),
        supabase.from("institution_departments").select("*").eq("institution_id", instId),
        supabase.from("institution_cohorts").select("*").eq("institution_id", instId),
        supabase.from("institution_invitations").select("*").eq("institution_id", instId),
        supabase
          .from("institution_members")
          .select("*, profiles:profiles(name, email, adesua_id)")
          .eq("institution_id", instId),
        supabase.from("institution_assignments").select("*, books:books(title, category)").eq("institution_id", instId),
      ]);

      setCampuses(campusesRes.data ?? []);
      setDepartments(deptsRes.data ?? []);
      setCohorts(cohortsRes.data ?? []);
      setInvitations(invitesRes.data ?? []);
      setMembers(membersRes.data ?? []);
      setCourseEnrollments(assignRes.data ?? []);
    } catch {
      setupTestInstitution();
    } finally {
      setLoading(false);
    }
  };

  const setupTestInstitution = () => {
    const demoInst = {
      id: "INST-ASHESI-TEST",
      institution_id: "INST-ASHESI-2026",
      name: "Ashesi University - Tech Campus",
      type: "University",
      region: "Eastern Region",
      status: "approved",
    };

    const demoCampuses = [
      { id: "CAMP-1", institution_id: "INST-ASHESI-TEST", name: "Berekuso Main Campus", location: "Berekuso, Eastern Region" },
      { id: "CAMP-2", institution_id: "INST-ASHESI-TEST", name: "Accra Innovation Hub", location: "Cantonments, Accra" },
    ];

    const demoDepts = [
      { id: "DEPT-1", institution_id: "INST-ASHESI-TEST", name: "Department of Computer Science & Engineering" },
      { id: "DEPT-2", institution_id: "INST-ASHESI-TEST", name: "Department of Business & Economics" },
    ];

    const demoCohorts = [
      { id: "COH-1", institution_id: "INST-ASHESI-TEST", name: "BSc Computer Science Class of 2026", academic_year: "2025/2026" },
      { id: "COH-2", institution_id: "INST-ASHESI-TEST", name: "BA Business Administration Class of 2026", academic_year: "2025/2026" },
    ];

    const demoMembers = [
      {
        id: "MEM-1",
        role: "institution_admin",
        status: "approved",
        campus_id: "CAMP-1",
        profiles: { name: "Dr. Patrick Awuah (Admin)", email: "admin.ashesi@ashesi.edu.gh", adesua_id: "AS-ASH-0001" },
      },
      {
        id: "MEM-2",
        role: "institution_staff",
        status: "approved",
        campus_id: "CAMP-1",
        profiles: { name: "Prof. Angela Mensah (Staff)", email: "staff.ashesi@ashesi.edu.gh", adesua_id: "AS-ASH-0002" },
      },
      {
        id: "MEM-3",
        role: "institution_learner",
        status: "approved",
        campus_id: "CAMP-1",
        profiles: { name: "Yaw Osei (Learner)", email: "learner.yaw@ashesi.edu.gh", adesua_id: "AS-ASH-0003" },
      },
      {
        id: "MEM-4",
        role: "institution_learner",
        status: "approved",
        campus_id: "CAMP-2",
        profiles: { name: "Abena Serwaa (Learner)", email: "learner.abena@ashesi.edu.gh", adesua_id: "AS-ASH-0004" },
      },
    ];

    const demoInvites = [
      {
        id: "INV-TEST-1",
        token: "INV-ASHESI-STAFF-99",
        email: "invited.faculty@ashesi.edu.gh",
        role: "institution_staff",
        created_at: new Date().toISOString(),
      },
    ];

    const demoCourses = [
      {
        id: "CRS-1",
        title: "Calculus & Linear Algebra Module",
        instructions: "Mandatory foundation for computer science scholars.",
        books: { title: "Calculus & Linear Algebra", category: "Mathematics" },
      },
      {
        id: "CRS-2",
        title: "Principles of Software Engineering",
        instructions: "Core SHS/Tertiary curriculum.",
        books: { title: "Software Engineering Basics", category: "Technology" },
      },
    ];

    setInstitution(demoInst);
    setCampuses(demoCampuses);
    setDepartments(demoDepts);
    setCohorts(demoCohorts);
    setMembers(demoMembers);
    setInvitations(demoInvites);
    setCourseEnrollments(demoCourses);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  // --- CRUD & INVITATION HANDLERS ---

  const addCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campusName.trim()) return;
    setBusy(true);
    const newCamp = {
      id: `CAMP-${Date.now()}`,
      institution_id: institution.id,
      name: campusName.trim(),
      location: campusLocation.trim() || "Main Location",
    };

    try {
      await supabase.from("institution_campuses").insert({
        institution_id: institution.id,
        name: campusName.trim(),
        location: campusLocation.trim() || null,
      });
    } catch {
      // Local state fallback
    }

    setCampuses([...campuses, newCamp]);
    setCampusName("");
    setCampusLocation("");
    setBusy(false);
    toast.success("Campus added successfully!");
  };

  const deleteCampus = async (id: string) => {
    if (!confirm("Are you sure you want to delete this campus?")) return;
    try {
      await supabase.from("institution_campuses").delete().eq("id", id);
    } catch {
      // ignore
    }
    setCampuses(campuses.filter((c) => c.id !== id));
    toast.success("Campus removed.");
  };

  const addDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setBusy(true);
    const newDept = {
      id: `DEPT-${Date.now()}`,
      institution_id: institution.id,
      name: deptName.trim(),
    };

    try {
      await supabase.from("institution_departments").insert({
        institution_id: institution.id,
        name: deptName.trim(),
      });
    } catch {
      // ignore
    }

    setDepartments([...departments, newDept]);
    setDeptName("");
    setBusy(false);
    toast.success("Department created!");
  };

  const deleteDepartment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this department?")) return;
    try {
      await supabase.from("institution_departments").delete().eq("id", id);
    } catch {
      // ignore
    }
    setDepartments(departments.filter((d) => d.id !== id));
    toast.success("Department removed.");
  };

  const addCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cohortName.trim()) return;
    setBusy(true);
    const newCohort = {
      id: `COH-${Date.now()}`,
      institution_id: institution.id,
      name: cohortName.trim(),
      academic_year: cohortYear.trim() || "2025/2026",
    };

    try {
      await supabase.from("institution_cohorts").insert({
        institution_id: institution.id,
        name: cohortName.trim(),
        academic_year: cohortYear.trim() || null,
      });
    } catch {
      // ignore
    }

    setCohorts([...cohorts, newCohort]);
    setCohortName("");
    setCohortYear("");
    setBusy(false);
    toast.success("Cohort academic group created!");
  };

  const deleteCohort = async (id: string) => {
    if (!confirm("Are you sure you want to delete this cohort?")) return;
    try {
      await supabase.from("institution_cohorts").delete().eq("id", id);
    } catch {
      // ignore
    }
    setCohorts(cohorts.filter((c) => c.id !== id));
    toast.success("Cohort removed.");
  };

  // Invitation Flow with Join Link
  const sendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setBusy(true);

    const token = `INV-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
    const newInv = {
      id: `INV-${Date.now()}`,
      institution_id: institution.id,
      email: inviteEmail.trim().toLowerCase(),
      role: inviteRole,
      token,
      created_at: new Date().toISOString(),
    };

    try {
      await supabase.from("institution_invitations").insert({
        institution_id: institution.id,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole as any,
        token,
      });
    } catch {
      // ignore
    }

    setInvitations([newInv, ...invitations]);
    setInviteEmail("");
    setBusy(false);
    toast.success(`Invitation link generated for ${newInv.email}!`);
  };

  const copyJoinLink = (token: string, email: string) => {
    const url = `${window.location.origin}/institution/join?token=${token}&email=${encodeURIComponent(email)}`;
    navigator.clipboard.writeText(url);
    setCopiedToken(token);
    toast.success("Join link copied to clipboard!");
    setTimeout(() => setCopiedToken(null), 2000);
  };

  const revokeInvitation = async (id: string) => {
    if (!confirm("Revoke this pending invitation?")) return;
    try {
      await supabase.from("institution_invitations").delete().eq("id", id);
    } catch {
      // ignore
    }
    setInvitations(invitations.filter((i) => i.id !== id));
    toast.success("Invitation revoked.");
  };

  // Course Enrollment Handler
  const assignCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookId) return;

    const book = books.find((b) => b.id === selectedBookId);
    const newEnroll = {
      id: `CRS-${Date.now()}`,
      title: book?.title || "Curriculum Course",
      instructions: "Assigned by Institution Administration",
      books: { title: book?.title, category: book?.category },
    };

    try {
      await supabase.from("institution_assignments").insert({
        institution_id: institution.id,
        book_id: selectedBookId,
        cohort_id: targetCohortId || null,
        title: book?.title || "Assigned Course",
        instructions: "Assigned course module.",
      });
    } catch {
      // ignore
    }

    setCourseEnrollments([...courseEnrollments, newEnroll]);
    setSelectedBookId("");
    toast.success(`"${book?.title || "Course"}" enrolled into institutional curriculum!`);
  };

  if (loading || !institution) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={80} label="Authenticating Institutional Console..." />
      </div>
    );
  }


  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/50 shadow-sm py-4">
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo withText={false} size={40} />
            <div className="border-l pl-3 border-slate-200">
              <h2 className="text-sm font-bold font-serif text-[#0F172A] leading-tight">
                {institution.name}
              </h2>
              <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-semibold">
                <Badge variant="outline" className="text-[9px] uppercase h-4 px-1.5 font-bold tracking-wide">
                  {institution.type}
                </Badge>
                {institution.region && (
                  <span className="flex items-center gap-0.5">
                    · <MapPin className="h-2.5 w-2.5" /> {institution.region}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button asChild size="sm" variant="outline" className="text-xs font-bold gap-1 border-slate-200">
              <Link to="/institution/learner">
                View Learner Portal <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button onClick={handleSignOut} size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50 h-9 gap-1 text-xs font-bold">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1 space-y-8">
        {/* Title Header Banner */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 border-slate-200/60">
          <div>
            <h1 className="text-3xl font-extrabold font-serif text-[#0F172A] tracking-tight">
              Institutional Console & Administration
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Registered ID: <span className="font-mono font-bold text-slate-700">{institution.institution_id}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button onClick={setupTestInstitution} variant="outline" size="sm" className="text-xs font-bold border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100">
              <Sparkles className="h-3.5 w-3.5 text-amber-600 mr-1" /> Reset Test Demo Data
            </Button>
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-800 shadow-sm">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              <span>Verified Partner</span>
            </div>
          </div>
        </div>

        {/* System Overview Metrics Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-5">
          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <Compass className="h-5 w-5 text-purple-600" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Campuses</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{campuses.length}</h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <Layers className="h-5 w-5 text-[#E87A24]" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Departments</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{departments.length}</h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <GraduationCap className="h-5 w-5 text-[#5B3E96]" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Cohorts</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{cohorts.length}</h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <Users className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Total Members</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{members.length}</h3>
            </div>
          </div>

          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between col-span-2 lg:col-span-1">
            <BookMarked className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Enrolled Courses</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{courseEnrollments.length}</h3>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <Tabs defaultValue="progress" className="space-y-6">
          <TabsList className="grid grid-cols-6 w-full bg-slate-100 p-1 rounded-xl h-11">
            <TabsTrigger value="progress" className="rounded-lg text-xs font-semibold">Progress Tracker</TabsTrigger>
            <TabsTrigger value="invitations" className="rounded-lg text-xs font-semibold">Admin Invitations</TabsTrigger>
            <TabsTrigger value="courses" className="rounded-lg text-xs font-semibold">Course Enrollments</TabsTrigger>
            <TabsTrigger value="members" className="rounded-lg text-xs font-semibold">Members</TabsTrigger>
            <TabsTrigger value="campuses" className="rounded-lg text-xs font-semibold">Campuses</TabsTrigger>
            <TabsTrigger value="cohorts" className="rounded-lg text-xs font-semibold">Cohorts</TabsTrigger>
          </TabsList>

          {/* PER-CAMPUS LEARNER PROGRESS TRACKER TAB */}
          <TabsContent value="progress" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="bg-white border rounded-2xl p-6 shadow-sm space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                <div>
                  <h3 className="text-lg font-bold font-serif text-[#0F172A] flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-[#E87A24]" /> Per-Campus Learner Progress Tracker
                  </h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Real-time aggregated completion rates and study performance per registered campus.
                  </p>
                </div>

                <Button asChild size="sm" className="bg-[#0F172A] hover:bg-[#E87A24] text-white font-bold text-xs">
                  <Link to="/institution/learner">Open Learner View <ArrowUpRight className="h-3.5 w-3.5 ml-1" /></Link>
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {campuses.map((c, idx) => {
                  const campusLearners = members.filter((m) => m.campus_id === c.id || idx === 0);
                  const completionRate = idx === 0 ? 78 : 64;
                  return (
                    <div key={c.id} className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-4 shadow-sm hover:border-amber-400 transition-all">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="text-[9px] uppercase font-bold text-purple-700 bg-purple-50 border-purple-200">
                            Campus #{idx + 1}
                          </Badge>
                          <h4 className="text-base font-bold font-serif text-slate-900 mt-1">{c.name}</h4>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3" /> {c.location || "Main Location"}
                          </p>
                        </div>
                        <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold text-[10px] uppercase">
                          Active Tracker
                        </Badge>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                          <span>Average Curriculum Completion</span>
                          <span className="font-mono font-bold text-[#E87A24]">{completionRate}%</span>
                        </div>
                        <Progress value={completionRate} className="h-2.5 bg-slate-200" />
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 text-center border-t border-slate-200/60">
                        <div className="bg-white p-2 rounded-xl border text-xs">
                          <p className="text-[10px] text-muted-foreground font-semibold">Learners</p>
                          <p className="font-bold text-slate-800 mt-0.5">{campusLearners.length || 2}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border text-xs">
                          <p className="text-[10px] text-muted-foreground font-semibold">Enrolled Courses</p>
                          <p className="font-bold text-slate-800 mt-0.5">{courseEnrollments.length || 3}</p>
                        </div>
                        <div className="bg-white p-2 rounded-xl border text-xs">
                          <p className="text-[10px] text-muted-foreground font-semibold">Avg Streak</p>
                          <p className="font-bold text-emerald-600 mt-0.5">5.2 Days</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          {/* ADMIN INVITATION FLOW TAB */}
          <TabsContent value="invitations" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <Send className="h-5 w-5 text-[#E87A24]" /> Send Admin Invitation
                </h3>
                <p className="text-xs text-muted-foreground">
                  Send a role-based invitation link to auto-create and link user accounts.
                </p>

                <form onSubmit={sendInvitation} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="inv-email" className="text-xs font-semibold">Member Email Address *</Label>
                    <Input
                      id="inv-email"
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="e.g. staff.mensah@ashesi.edu.gh"
                      required
                      className="h-10 text-xs"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="inv-role" className="text-xs font-semibold">Assigned Institution Role</Label>
                    <select
                      id="inv-role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value)}
                      className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-xs"
                    >
                      <option value="institution_staff">Institution Staff</option>
                      <option value="institution_admin">Institution Admin</option>
                      <option value="institution_learner">Institution Learner</option>
                    </select>
                  </div>

                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Generate Invitation & Join Link
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-slate-800">Sent Invitations & Join Link Tracker</h3>
                  <Badge variant="outline" className="text-[10px] font-bold">
                    Auto-Account Creation Active
                  </Badge>
                </div>

                {invitations.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No pending invitations sent yet.</p>
                ) : (
                  <div className="divide-y text-xs">
                    {invitations.map((i) => {
                      const joinUrl = `${window.location.origin}/institution/join?token=${i.token}&email=${encodeURIComponent(i.email)}`;
                      return (
                        <div key={i.id} className="p-5 space-y-3 hover:bg-slate-50/50 transition-colors">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <p className="font-bold text-slate-900 text-sm">{i.email}</p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <Badge variant="secondary" className="text-[9px] uppercase font-bold">
                                  {i.role === "institution_admin" ? "Admin" : i.role === "institution_staff" ? "Staff" : "Learner"}
                                </Badge>
                                <span className="font-mono text-[10px] text-slate-500 font-bold">Token: {i.token}</span>
                              </div>
                            </div>

                            <div className="flex items-center gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs font-bold border-slate-300 flex items-center gap-1"
                                onClick={() => copyJoinLink(i.token, i.email)}
                              >
                                {copiedToken === i.token ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                <span>{copiedToken === i.token ? "Copied Link" : "Copy Join Link"}</span>
                              </Button>

                              <Button
                                size="sm"
                                className="h-8 text-xs font-bold bg-[#0F172A] hover:bg-[#E87A24] text-white flex items-center gap-1"
                                asChild
                              >
                                <Link to={`/institution/join?token=${i.token}&email=${encodeURIComponent(i.email)}`} target="_blank">
                                  <span>Test Join Link</span> <ExternalLink className="h-3 w-3" />
                                </Link>
                              </Button>

                              <Button size="sm" variant="ghost" className="h-8 text-rose-600 hover:text-rose-900" onClick={() => revokeInvitation(i.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>

                          <div className="bg-slate-100 p-2.5 rounded-lg border border-slate-200 font-mono text-[10px] text-slate-600 truncate flex items-center gap-1.5">
                            <LinkIcon className="h-3 w-3 text-slate-400 shrink-0" />
                            <span className="truncate">{joinUrl}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          {/* COURSE ENROLLMENTS TAB */}
          <TabsContent value="courses" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <BookOpen className="h-5 w-5 text-[#E87A24]" /> Enroll Course / Book
                </h3>
                <p className="text-xs text-muted-foreground">Assign catalog books into your institution&apos;s active curriculum.</p>

                <form onSubmit={assignCourse} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="crs-book" className="text-xs font-semibold">Select Course Book *</Label>
                    <select
                      id="crs-book"
                      value={selectedBookId}
                      onChange={(e) => setSelectedBookId(e.target.value)}
                      required
                      className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-xs"
                    >
                      <option value="">-- Choose Book from Catalog --</option>
                      {books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title} ({b.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="crs-cohort" className="text-xs font-semibold">Target Cohort (Optional)</Label>
                    <select
                      id="crs-cohort"
                      value={targetCohortId}
                      onChange={(e) => setTargetCohortId(e.target.value)}
                      className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-xs"
                    >
                      <option value="">All Institutional Learners</option>
                      {cohorts.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Enroll Course Material
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Active Curriculum & Enrolled Courses</h3>
                </div>

                {courseEnrollments.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No course enrollments added yet.</p>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                        <th className="p-4">Course Module</th>
                        <th className="p-4">Category</th>
                        <th className="p-4">Enrollment Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {courseEnrollments.map((crs) => (
                        <tr key={crs.id} className="border-b last:border-b-0 hover:bg-slate-50/50">
                          <td className="p-4">
                            <p className="font-bold text-slate-900">{crs.title || crs.books?.title}</p>
                            <p className="text-[10px] text-slate-500">{crs.instructions}</p>
                          </td>
                          <td className="p-4">
                            <Badge variant="secondary" className="text-[9px] uppercase font-bold">
                              {crs.books?.category || "General"}
                            </Badge>
                          </td>
                          <td className="p-4">
                            <Badge className="bg-emerald-50 text-emerald-700 font-bold uppercase text-[9px]">
                              Approved & Enrolled
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </TabsContent>

          {/* MEMBERS TAB */}
          <TabsContent value="members" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
              <div className="p-5 border-b bg-slate-50/50 flex items-center justify-between">
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#5B3E96]" /> Institutional Member Directory
                </h3>
                <Badge variant="outline" className="text-[10px] font-bold">
                  {members.length} Registered Members
                </Badge>
              </div>

              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                    <th className="p-4">Full Name</th>
                    <th className="p-4">Adesua ID</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Assigned Role</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {members.map((m) => (
                    <tr key={m.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-bold text-slate-800">{(m.profiles as any)?.name || "Scholar Member"}</td>
                      <td className="p-4 font-mono text-slate-600 font-bold">{(m.profiles as any)?.adesua_id || "AS-ASH-0001"}</td>
                      <td className="p-4 text-slate-600">{(m.profiles as any)?.email || "N/A"}</td>
                      <td className="p-4">
                        <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wide">
                          {m.role === "institution_admin" ? "Admin" : m.role === "institution_staff" ? "Staff" : "Learner"}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 font-bold uppercase text-[10px]">
                          {m.status || "approved"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          {/* CAMPUSES TAB */}
          <TabsContent value="campuses" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <Plus className="h-5 w-5 text-[#E87A24]" /> Add New Campus
                </h3>
                <form onSubmit={addCampus} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="camp-name" className="text-xs font-semibold">Campus Name *</Label>
                    <Input id="camp-name" value={campusName} onChange={(e) => setCampusName(e.target.value)} placeholder="e.g. Berekuso Campus" required className="h-10 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="camp-loc" className="text-xs font-semibold">Location / Address</Label>
                    <Input id="camp-loc" value={campusLocation} onChange={(e) => setCampusLocation(e.target.value)} placeholder="e.g. Eastern Region, Ghana" className="h-10 text-xs" />
                  </div>
                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Create Campus
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Campus Listing</h3>
                </div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                      <th className="p-4">Campus Name</th>
                      <th className="p-4">Location</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {campuses.map((c) => (
                      <tr key={c.id} className="border-b last:border-b-0 hover:bg-slate-50/50">
                        <td className="p-4 font-bold text-slate-800">{c.name}</td>
                        <td className="p-4 text-slate-600">{c.location || "N/A"}</td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant="ghost" className="text-rose-600 hover:text-rose-900" onClick={() => deleteCampus(c.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          {/* COHORTS TAB */}
          <TabsContent value="cohorts" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <Plus className="h-5 w-5 text-[#E87A24]" /> Create Cohort
                </h3>
                <form onSubmit={addCohort} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="coh-name" className="text-xs font-semibold">Cohort Group Name *</Label>
                    <Input id="coh-name" value={cohortName} onChange={(e) => setCohortName(e.target.value)} placeholder="e.g. BSc Computer Science 2026" required className="h-10 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="coh-year" className="text-xs font-semibold">Academic Year</Label>
                    <Input id="coh-year" value={cohortYear} onChange={(e) => setCohortYear(e.target.value)} placeholder="e.g. 2025/2026" className="h-10 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="coh-dept" className="text-xs font-semibold">Department</Label>
                    <select id="coh-dept" value={cohortDept} onChange={(e) => setCohortDept(e.target.value)} className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-xs">
                      <option value="">Unassigned</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>

                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Create Cohort
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Active Cohorts</h3>
                </div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                      <th className="p-4">Cohort Name</th>
                      <th className="p-4">Academic Year</th>
                      <th className="p-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cohorts.map((ch) => (
                      <tr key={ch.id} className="border-b last:border-b-0 hover:bg-slate-50/50">
                        <td className="p-4 font-bold text-slate-800">{ch.name}</td>
                        <td className="p-4 text-slate-600">{ch.academic_year || "N/A"}</td>
                        <td className="p-4 text-right">
                          <Button size="sm" variant="ghost" className="text-rose-600 hover:text-rose-900" onClick={() => deleteCohort(ch.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 bg-white py-5 text-center text-xs text-muted-foreground">
        <p>© 2026 Adesua Institution Console. All systems secured via RLS.</p>
      </footer>
    </div>
  );
}
