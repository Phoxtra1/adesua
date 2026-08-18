import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
} from "lucide-react";
import { toast } from "sonner";

export default function InstitutionPortal() {
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId));
  const signOut = useApp((s) => s.signOut);
  const settings = useApp((s) => s.settings);

  const [loading, setLoading] = useState(true);
  const [institution, setInstitution] = useState<any>(null);
  const [memberRecord, setMemberRecord] = useState<any>(null);

  // Lists state
  const [campuses, setCampuses] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [cohorts, setCohorts] = useState<any[]>([]);
  const [invitations, setInvitations] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);

  // Form states
  const [campusName, setCampusName] = useState("");
  const [campusLocation, setCampusLocation] = useState("");
  const [deptName, setDeptName] = useState("");
  const [cohortName, setCohortName] = useState("");
  const [cohortYear, setCohortYear] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("institution_learner");

  const [actionBusy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate("/institution/login");
      return;
    }
    void loadPortalData();
  }, [user]);

  const loadPortalData = async () => {
    if (!user) return;
    setLoading(true);

    try {
      // 1. Fetch user's institution member record to establish relationship
      const { data: member, error: memberErr } = await supabase
        .from("institution_members")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (memberErr) {
        toast.error(`Error resolving membership: ${memberErr.message}`);
        setLoading(false);
        return;
      }

      if (!member) {
        toast.error("No active institutional affiliation found for this account.");
        setLoading(false);
        return;
      }

      setMemberRecord(member);

      // 2. Fetch the actual institution record
      const { data: inst, error: instErr } = await supabase
        .from("institutions")
        .select("*")
        .eq("id", member.institution_id)
        .maybeSingle();

      if (instErr) {
        toast.error(`Error loading institution: ${instErr.message}`);
        setLoading(false);
        return;
      }

      if (!inst) {
        toast.error("Institutional record not found.");
        setLoading(false);
        return;
      }

      setInstitution(inst);

      // 3. If approved, load sub-resources
      if (inst.status === "approved") {
        const instId = inst.id;

        const [campusesRes, deptsRes, cohortsRes, invitesRes, membersRes] = await Promise.all([
          supabase.from("institution_campuses").select("*").eq("institution_id", instId),
          supabase.from("institution_departments").select("*").eq("institution_id", instId),
          supabase.from("institution_cohorts").select("*").eq("institution_id", instId),
          supabase.from("institution_invitations").select("*").eq("institution_id", instId),
          supabase
            .from("institution_members")
            .select("*, profiles:profiles(name, email, adesua_id)")
            .eq("institution_id", instId),
        ]);

        setCampuses(campusesRes.data ?? []);
        setDepartments(deptsRes.data ?? []);
        setCohorts(cohortsRes.data ?? []);
        setInvitations(invitesRes.data ?? []);
        setMembers(membersRes.data ?? []);
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  // --- CRUD HANDLERS ---

  const addCampus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campusName.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("institution_campuses")
      .insert({
        institution_id: institution.id,
        name: campusName.trim(),
        location: campusLocation.trim() || null,
      })
      .select()
      .single();

    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      setCampuses([...campuses, data]);
      setCampusName("");
      setCampusLocation("");
      toast.success("Campus added successfully!");
    }
  };

  const deleteCampus = async (id: string) => {
    if (!confirm("Are you sure you want to delete this campus?")) return;
    const { error } = await supabase.from("institution_campuses").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      setCampuses(campuses.filter((c) => c.id !== id));
      toast.success("Campus removed.");
    }
  };

  const addDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deptName.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("institution_departments")
      .insert({
        institution_id: institution.id,
        name: deptName.trim(),
      })
      .select()
      .single();

    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      setDepartments([...departments, data]);
      setDeptName("");
      toast.success("Department added successfully!");
    }
  };

  const deleteDepartment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this department?")) return;
    const { error } = await supabase.from("institution_departments").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      setDepartments(departments.filter((d) => d.id !== id));
      toast.success("Department removed.");
    }
  };

  const addCohort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cohortName.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("institution_cohorts")
      .insert({
        institution_id: institution.id,
        name: cohortName.trim(),
        academic_year: cohortYear.trim() || null,
      })
      .select()
      .single();

    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      setCohorts([...cohorts, data]);
      setCohortName("");
      setCohortYear("");
      toast.success("Cohort academic group created!");
    }
  };

  const deleteCohort = async (id: string) => {
    if (!confirm("Are you sure you want to delete this cohort?")) return;
    const { error } = await supabase.from("institution_cohorts").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      setCohorts(cohorts.filter((c) => c.id !== id));
      toast.success("Cohort removed.");
    }
  };

  const sendInvitation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setBusy(true);
    const { data, error } = await supabase
      .from("institution_invitations")
      .insert({
        institution_id: institution.id,
        email: inviteEmail.trim().toLowerCase(),
        role: inviteRole as any,
      })
      .select()
      .single();

    setBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      setInvitations([...invitations, data]);
      setInviteEmail("");
      toast.success("Invitation generated and saved!");
    }
  };

  const revokeInvitation = async (id: string) => {
    if (!confirm("Revoke this pending invitation?")) return;
    const { error } = await supabase.from("institution_invitations").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      setInvitations(invitations.filter((i) => i.id !== id));
      toast.success("Invitation revoked.");
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={80} label="Authenticating Institution Console..." />
      </div>
    );
  }

  // --- NON-APPROVED STATES ---

  if (institution && institution.status !== "approved") {
    const isPending = institution.status === "pending";
    const isRejected = institution.status === "rejected";
    const isSuspended = institution.status === "suspended";

    return (
      <div className="min-h-screen bg-[#FAF6F0] flex flex-col items-center justify-center p-6 text-slate-900">
        <div className="mb-6">
          <Logo withText={true} size={48} />
        </div>

        <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200/50 p-8 shadow-xl text-center space-y-6">
          <div className="flex flex-col items-center">
            <div className={`p-4 rounded-full ${isPending ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600"}`}>
              <AlertTriangle className="h-10 w-10 animate-pulse" />
            </div>
            <h1 className="text-xl font-bold font-serif mt-4 text-slate-900">
              {isPending && "Application Under Review"}
              {isRejected && "Application Not Approved"}
              {isSuspended && "Institutional Console Suspended"}
            </h1>
            <p className="text-xs text-muted-foreground mt-1 uppercase font-bold tracking-wider">
              {institution.name} ({institution.type})
            </p>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed font-sans">
            {isPending &&
              `Your institutional onboarding application has been submitted successfully and is currently under review by platform managers. You will receive access once approved.`}
            {isRejected &&
              `We regret to inform you that your application to list your institution on the Adesua platform could not be approved at this time. Please reach out to support for more details.`}
            {isSuspended &&
              `This institutional console has been temporarily suspended by a platform administrator. Standard operations and user queries are currently disabled.`}
          </p>

          <div className="border-t border-slate-100 pt-5 space-y-3">
            <p className="text-xs text-muted-foreground">
              Need assistance? Contact our helpdesk at:{" "}
              <a href={`mailto:${settings.supportEmail}`} className="font-bold text-[#E87A24] hover:underline">
                {settings.supportEmail}
              </a>
            </p>

            <Button onClick={handleSignOut} variant="outline" className="w-full border-slate-200 h-10 flex items-center justify-center gap-2">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6F0] flex flex-col justify-between text-slate-900 font-sans antialiased">
      {/* Real-time Test Mode Alert Header Banner */}
      {settings.testMode && (
        <div className="bg-amber-500 text-white text-xs font-bold text-center py-2 px-4 flex items-center justify-center gap-1.5 shadow-sm animate-pulse">
          <AlertTriangle className="h-4 w-4" />
          <span>Platform in Test Mode. RLS overrides and demo values are active.</span>
        </div>
      )}

      {/* Header Navigation */}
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
            <span className="hidden md:inline text-xs font-medium text-slate-500">
              Admin: <strong className="text-slate-800">{user?.name}</strong>
            </span>
            <Button onClick={handleSignOut} size="sm" variant="ghost" className="text-rose-600 hover:bg-rose-50 h-9 gap-1 text-xs font-bold">
              <LogOut className="h-4 w-4" /> Sign Out
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1 space-y-8">
        {/* Dashboard Title & Meta Info */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-6 border-slate-200/60">
          <div>
            <h1 className="text-3xl font-extrabold font-serif text-[#0F172A] tracking-tight">
              Institutional Console
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Registered ID: <span className="font-mono font-bold text-slate-700">{institution.institution_id}</span>
            </p>
          </div>

          {/* Verification Badge */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-bold text-emerald-800 shadow-sm">
              <UserCheck className="h-4 w-4 text-emerald-600" />
              <span>Verified & Approved Partner</span>
            </div>
          </div>
        </div>

        {/* Real-time database metrics indicators */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <Compass className="h-5 w-5 text-purple-600" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Total Campuses</p>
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
              <p className="text-xs text-muted-foreground font-semibold">Active Cohorts</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{cohorts.length}</h3>
            </div>
          </div>
          <div className="bg-white rounded-2xl border p-5 shadow-sm space-y-2 flex flex-col justify-between">
            <Users className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-xs text-muted-foreground font-semibold">Linked Members</p>
              <h3 className="text-2xl font-bold font-serif text-[#0F172A]">{members.length}</h3>
            </div>
          </div>
        </div>

        {/* Tabs for Managing Subsections */}
        <Tabs defaultValue="campuses" className="space-y-6">
          <TabsList className="grid grid-cols-5 w-full bg-slate-100 p-1 rounded-xl h-11">
            <TabsTrigger value="campuses" className="rounded-lg text-xs font-semibold">Campuses</TabsTrigger>
            <TabsTrigger value="departments" className="rounded-lg text-xs font-semibold">Departments</TabsTrigger>
            <TabsTrigger value="cohorts" className="rounded-lg text-xs font-semibold">Cohorts</TabsTrigger>
            <TabsTrigger value="members" className="rounded-lg text-xs font-semibold">Members</TabsTrigger>
            <TabsTrigger value="invitations" className="rounded-lg text-xs font-semibold">Invitations</TabsTrigger>
          </TabsList>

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
                {campuses.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No campuses registered. Add one to get started.</p>
                ) : (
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
                        <tr key={c.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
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
                )}
              </div>
            </div>
          </TabsContent>

          {/* DEPARTMENTS TAB */}
          <TabsContent value="departments" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <Plus className="h-5 w-5 text-[#E87A24]" /> Add Department
                </h3>
                <form onSubmit={addDepartment} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="dept-name" className="text-xs font-semibold">Department Name *</Label>
                    <Input id="dept-name" value={deptName} onChange={(e) => setDeptName(e.target.value)} placeholder="e.g. Faculty of Engineering" required className="h-10 text-xs" />
                  </div>
                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Create Department
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Department Listing</h3>
                </div>
                {departments.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No departments registered yet.</p>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                        <th className="p-4">Department Name</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {departments.map((d) => (
                        <tr key={d.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 font-bold text-slate-800">{d.name}</td>
                          <td className="p-4 text-right">
                            <Button size="sm" variant="ghost" className="text-rose-600 hover:text-rose-900" onClick={() => deleteDepartment(d.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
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
                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Create Cohort
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Active Cohorts</h3>
                </div>
                {cohorts.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No active cohort learning groups.</p>
                ) : (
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
                        <tr key={ch.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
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
                )}
              </div>
            </div>
          </TabsContent>

          {/* MEMBERS TAB */}
          <TabsContent value="members" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="bg-white border rounded-2xl overflow-hidden shadow-sm">
              <div className="p-5 border-b bg-slate-50/50">
                <h3 className="font-bold text-sm text-slate-800 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#5B3E96]" /> Linked Staff & Learner Directory
                </h3>
              </div>
              {members.length === 0 ? (
                <p className="p-8 text-center text-xs text-muted-foreground">No institutional members found.</p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                      <th className="p-4">Full Name</th>
                      <th className="p-4">Adesua ID</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Role Badge</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
                        <td className="p-4 font-bold text-slate-800">{(m.profiles as any)?.name || "Unknown Scholar"}</td>
                        <td className="p-4 font-mono text-slate-600 font-bold">{(m.profiles as any)?.adesua_id || "N/A"}</td>
                        <td className="p-4 text-slate-600">{(m.profiles as any)?.email || "N/A"}</td>
                        <td className="p-4">
                          <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-wide">
                            {m.role === "institution_admin" ? "Admin" : m.role === "institution_staff" ? "Staff" : "Learner"}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 font-bold uppercase text-[10px]">
                            {m.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </TabsContent>

          {/* INVITATIONS TAB */}
          <TabsContent value="invitations" className="space-y-6 animate-in fade-in-50 duration-300">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-4 bg-white border rounded-2xl p-6 shadow-sm h-fit space-y-4">
                <h3 className="font-serif text-lg font-bold flex items-center gap-1.5 text-slate-800">
                  <Send className="h-5 w-5 text-[#E87A24]" /> Invite Member
                </h3>
                <form onSubmit={sendInvitation} className="space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="inv-email" className="text-xs font-semibold">Learner/Staff Email *</Label>
                    <Input id="inv-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="e.g. scholar@ashesi.edu.gh" required className="h-10 text-xs" />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="inv-role" className="text-xs font-semibold">Assigned Role</Label>
                    <select id="inv-role" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="w-full h-10 px-3 border border-slate-200 rounded-md bg-white text-xs">
                      <option value="institution_learner">Institution Learner</option>
                      <option value="institution_staff">Institution Staff</option>
                      <option value="institution_admin">Institution Admin</option>
                    </select>
                  </div>
                  <Button type="submit" disabled={actionBusy} className="w-full bg-[#E87A24] hover:bg-[#0F172A] text-white font-bold h-10 text-xs mt-2">
                    Generate Invitation
                  </Button>
                </form>
              </div>

              <div className="lg:col-span-8 bg-white border rounded-2xl overflow-hidden shadow-sm">
                <div className="p-5 border-b bg-slate-50/50">
                  <h3 className="font-bold text-sm text-slate-800">Pending Sent Invitations</h3>
                </div>
                {invitations.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">No pending invitations sent yet.</p>
                ) : (
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b bg-slate-50 text-muted-foreground font-semibold">
                        <th className="p-4">Invited Email</th>
                        <th className="p-4">Invitation link</th>
                        <th className="p-4">Assigned Role</th>
                        <th className="p-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invitations.map((i) => (
                        <tr key={i.id} className="border-b last:border-b-0 hover:bg-slate-50/50 transition-colors">
                          <td className="p-4 font-bold text-slate-800">{i.email}</td>
                          <td className="p-4">
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard.writeText(`${window.location.origin}/institution/join/${i.token}`);
                                toast.success("Invitation link copied.");
                              }}
                              className="font-mono text-[11px] text-[#5B3E96] underline underline-offset-2"
                            >
                              Copy join link
                            </button>
                            <p className="text-[10px] text-muted-foreground">
                              {i.accepted_at ? "Accepted" : `Expires ${new Date(i.expires_at).toLocaleDateString()}`}
                            </p>
                          </td>
                          <td className="p-4 font-semibold text-slate-600">{i.role.replace("institution_", "")}</td>
                          <td className="p-4 text-right">
                            <Button size="sm" variant="ghost" className="text-rose-600 hover:text-rose-900" onClick={() => revokeInvitation(i.id)}>
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}

                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/50 bg-white py-5 text-center text-xs text-muted-foreground">
        <p>© 2026 Adesua Institution Portal. All systems secured via RLS.</p>
      </footer>
    </div>
  );
}
