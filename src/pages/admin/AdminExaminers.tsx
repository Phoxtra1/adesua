import { useState, useMemo } from "react";
import { useExaminer } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import {
  ShieldCheck,
  Search,
  UserCheck,
  UserX,
  Trash2,
  Building2,
  FileCheck,
  Layers,
  Sparkles,
  RefreshCw,
  Plus,
  Lock,
  Activity,
  Award,
} from "lucide-react";
import type { ExaminerRole, ExaminerUser, ExaminerOrganization } from "@/lib/types";

export default function AdminExaminers() {
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const setSystemEnabled = useExaminer((s) => s.setSystemEnabled);
  const testMode = useApp((s) => s.settings.testMode);
  const setSettings = useApp((s) => s.setSettings);

  const users = useExaminer((s) => s.users);
  const organizations = useExaminer((s) => s.organizations);
  const subscriptions = useExaminer((s) => s.subscriptions);
  const examinations = useExaminer((s) => s.examinations);
  const scripts = useExaminer((s) => s.scripts);
  const auditLogs = useExaminer((s) => s.auditLogs);

  const suspendExaminer = useExaminer((s) => (s as any).suspendExaminer);
  const reactivateExaminer = useExaminer((s) => (s as any).reactivateExaminer);
  const deleteExaminer = useExaminer((s) => (s as any).deleteExaminer);
  const updateExaminerRole = useExaminer((s) => (s as any).updateExaminerRole);
  const updateOrganizationSubscription = useExaminer((s) => (s as any).updateOrganizationSubscription);

  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Selected Examiner for Role Edit
  const [editingExaminer, setEditingExaminer] = useState<ExaminerUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<ExaminerRole>("marker");

  // Selected Organization for Plan Edit
  const [editingOrg, setEditingOrg] = useState<ExaminerOrganization | null>(null);
  const [orgPlan, setOrgPlan] = useState<string>("pro");
  const [orgSeats, setOrgSeats] = useState<number>(25);

  const filteredUsers = useMemo(() => {
    return (users || []).filter((u) => {
      if (q.trim()) {
        const query = q.toLowerCase();
        const matchesName = u.name.toLowerCase().includes(query);
        const matchesEmail = (u.email || "").toLowerCase().includes(query);
        const matchesId = u.id.toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesId) return false;
      }

      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, q, roleFilter, statusFilter]);

  const handleToggleSystem = async (enabled: boolean) => {
    setSystemEnabled(enabled);
    toast.success(enabled ? "Examiner Subsystem is LIVE in real time." : "Examiner Subsystem placed in Coming Soon mode.");
  };

  const handleToggleTestMode = async (enabled: boolean) => {
    await setSettings({ testMode: enabled });
    if (enabled) {
      setSystemEnabled(true);
    }
    toast.success(enabled ? "Central Test Mode ENABLED across all devices & Examiner system." : "Test Mode DISABLED.");
  };

  const handleSuspend = (u: ExaminerUser) => {
    if (suspendExaminer) {
      suspendExaminer(u.id);
      toast.success(`Examiner "${u.name}" has been suspended.`);
    } else {
      useExaminer.setState({
        users: useExaminer.getState().users.map((x) => (x.id === u.id ? { ...x, status: "suspended" } : x)),
      });
      toast.success(`Examiner "${u.name}" has been suspended.`);
    }
  };

  const handleReactivate = (u: ExaminerUser) => {
    if (reactivateExaminer) {
      reactivateExaminer(u.id);
      toast.success(`Examiner "${u.name}" access has been restored.`);
    } else {
      useExaminer.setState({
        users: useExaminer.getState().users.map((x) => (x.id === u.id ? { ...x, status: "active" } : x)),
      });
      toast.success(`Examiner "${u.name}" access has been restored.`);
    }
  };

  const handleDelete = (u: ExaminerUser) => {
    if (confirm(`Are you sure you want to remove Examiner "${u.name}"? This action cannot be undone.`)) {
      if (deleteExaminer) {
        deleteExaminer(u.id);
      } else {
        useExaminer.setState({
          users: useExaminer.getState().users.filter((x) => x.id !== u.id),
        });
      }
      toast.success(`Examiner "${u.name}" removed.`);
    }
  };

  const handleSaveRole = () => {
    if (!editingExaminer) return;
    if (updateExaminerRole) {
      updateExaminerRole(editingExaminer.id, selectedRole);
    } else {
      useExaminer.setState({
        users: useExaminer.getState().users.map((x) => (x.id === editingExaminer.id ? { ...x, role: selectedRole } : x)),
      });
    }
    toast.success(`Updated role for ${editingExaminer.name} to ${selectedRole.replace("_", " ").toUpperCase()}`);
    setEditingExaminer(null);
  };

  const handleSaveOrgSubscription = () => {
    if (!editingOrg) return;
    if (updateOrganizationSubscription) {
      updateOrganizationSubscription(editingOrg.id, orgPlan, "ADMIN-MANUAL-REF", 12);
    } else {
      useExaminer.setState({
        organizations: useExaminer.getState().organizations.map((o) =>
          o.id === editingOrg.id ? { ...o, plan: orgPlan as any, licenseSeats: orgSeats, status: "active" } : o
        ),
      });
    }
    toast.success(`Updated subscription for organization "${editingOrg.name}" to ${orgPlan.toUpperCase()} (${orgSeats} Seats)`);
    setEditingOrg(null);
  };

  return (
    <AdminLayout activeKey="examiners">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-[#5B3E96]" /> Examiner Subsystem Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage examiners, subscriber institutions, system go-live status, and real-time marking controls
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 bg-white p-3 rounded-2xl border shadow-xs">
          <div className="flex items-center gap-2 border-r pr-3">
            <Switch id="sys-live" checked={systemEnabled} onCheckedChange={handleToggleSystem} />
            <Label htmlFor="sys-live" className="text-xs font-bold cursor-pointer">
              {systemEnabled ? "⚡ Subsystem LIVE" : "🌙 Coming Soon Mode"}
            </Label>
          </div>
          <div className="flex items-center gap-2">
            <Switch id="test-mode" checked={testMode} onCheckedChange={handleToggleTestMode} />
            <Label htmlFor="test-mode" className="text-xs font-bold cursor-pointer text-purple-700">
              {testMode ? "✨ Central Test Mode ON" : "Test Mode OFF"}
            </Label>
          </div>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Registered Examiners</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{users.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#5B3E96] flex items-center justify-center font-bold">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Subscriber Orgs</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{organizations.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Active Exams</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{examinations.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Scripts Scanned</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{scripts.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <FileCheck className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="examiners" className="space-y-6">
        <TabsList className="bg-card border p-1 rounded-xl">
          <TabsTrigger value="examiners" className="text-xs font-semibold">
            Examiners Directory ({users.length})
          </TabsTrigger>
          <TabsTrigger value="organizations" className="text-xs font-semibold">
            Subscriber Institutions ({organizations.length})
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs font-semibold">
            System Audit Trail ({auditLogs.length})
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Examiners Directory */}
        <TabsContent value="examiners" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative max-w-md flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 bg-card text-xs"
                placeholder="Search examiners by name, ID, or email..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-36 h-9 text-xs bg-card">
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="chief_examiner">Chief Examiner</SelectItem>
                  <SelectItem value="senior_examiner">Senior Examiner</SelectItem>
                  <SelectItem value="marker">Marker</SelectItem>
                  <SelectItem value="school_admin">School Admin</SelectItem>
                  <SelectItem value="platform_admin">Platform Admin</SelectItem>
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-36 h-9 text-xs bg-card">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspended">Suspended</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="surface rounded-2xl border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Examiner Name & ID</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Organization</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Registered</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        No examiners found matching the selected filters.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{u.name}</div>
                          <div className="text-[10px] text-muted-foreground font-mono">{u.id} · {u.email || "No email"}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge className="bg-purple-100 text-[#5B3E96] border-none font-semibold text-[10px] uppercase">
                            {u.role.replace("_", " ")}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-medium">
                          {organizations.find((o) => o.id === u.organizationId)?.name || u.organizationId || "Independent"}
                        </td>
                        <td className="px-4 py-3">
                          {u.status === "suspended" ? (
                            <Badge variant="destructive" className="text-[10px] uppercase font-bold">
                              Suspended
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-100 text-emerald-800 border-none text-[10px] uppercase font-bold">
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 text-[11px]">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-4 py-3 text-right space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs font-semibold"
                            onClick={() => {
                              setEditingExaminer(u);
                              setSelectedRole(u.role);
                            }}
                          >
                            Edit Role
                          </Button>

                          {u.status === "suspended" ? (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs text-emerald-700 border-emerald-300 font-semibold"
                              onClick={() => handleReactivate(u)}
                            >
                              <UserCheck className="h-3 w-3 mr-1" /> Restore
                            </Button>
                          ) : (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs text-rose-600 border-rose-200 font-semibold"
                              onClick={() => handleSuspend(u)}
                            >
                              <UserX className="h-3 w-3 mr-1" /> Suspend
                            </Button>
                          )}

                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-rose-600"
                            onClick={() => handleDelete(u)}
                            title="Remove Examiner"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: Subscriber Institutions */}
        <TabsContent value="organizations" className="space-y-4">
          <div className="surface rounded-2xl border bg-card overflow-hidden shadow-xs">
            <div className="p-4 border-b flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-slate-900">Institutional Subscribers</h3>
                <p className="text-xs text-muted-foreground">Schools and examining bodies subscribed to the Examiner Subsystem</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Organization Name</th>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Plan Tier</th>
                    <th className="px-4 py-3">License Seats</th>
                    <th className="px-4 py-3">Subscription Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {organizations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        No subscriber organizations found.
                      </td>
                    </tr>
                  ) : (
                    organizations.map((org) => (
                      <tr key={org.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{org.name}</div>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-600">{org.code}</td>
                        <td className="px-4 py-3">
                          <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold uppercase text-[10px]">
                            {org.plan}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-800">{org.licenseSeats} Seats</td>
                        <td className="px-4 py-3">
                          <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold uppercase text-[10px]">
                            {org.status}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs font-semibold"
                            onClick={() => {
                              setEditingOrg(org);
                              setOrgPlan(org.plan);
                              setOrgSeats(org.licenseSeats);
                            }}
                          >
                            Manage Subscription
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* Tab 3: System Audit Trail */}
        <TabsContent value="audit" className="space-y-4">
          <div className="surface p-5 rounded-2xl border bg-card space-y-3">
            <h3 className="font-serif font-bold text-slate-900 flex items-center gap-2">
              <Activity className="h-4 w-4 text-[#5B3E96]" /> Security Audit Logs
            </h3>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {auditLogs.length === 0 ? (
                <p className="text-xs text-muted-foreground italic">No audit records logged yet.</p>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="p-3 rounded-xl border bg-slate-50 text-xs flex items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-slate-800">{log.action.replace("_", " ").toUpperCase()}</div>
                      <div className="text-muted-foreground text-[11px]">
                        Actor: {log.examinerName} ({log.examinerId}) · Target: {log.targetId || "System"}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Role Edit Modal */}
      <Dialog open={!!editingExaminer} onOpenChange={() => setEditingExaminer(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Update Examiner Role</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Select new role permissions for <strong>{editingExaminer?.name}</strong>:
            </p>

            <Select value={selectedRole} onValueChange={(val) => setSelectedRole(val as ExaminerRole)}>
              <SelectTrigger className="w-full text-xs">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="marker">Marker — Mark scripts and submit grades</SelectItem>
                <SelectItem value="senior_examiner">Senior Examiner — Moderate and verify marks</SelectItem>
                <SelectItem value="chief_examiner">Chief Examiner — Full exam setup & moderation control</SelectItem>
                <SelectItem value="school_admin">School Admin — Manage school candidates and subscriptions</SelectItem>
                <SelectItem value="platform_admin">Platform Admin — Full system administrative privileges</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingExaminer(null)} className="text-xs">
              Cancel
            </Button>
            <Button onClick={handleSaveRole} className="action-bg text-xs font-bold">
              Save Role Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Organization Subscription Edit Modal */}
      <Dialog open={!!editingOrg} onOpenChange={() => setEditingOrg(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Manage Organization Subscription</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Configure subscription plan & license seats for <strong>{editingOrg?.name}</strong>:
            </p>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Plan Tier</Label>
              <Select value={orgPlan} onValueChange={setOrgPlan}>
                <SelectTrigger className="w-full text-xs">
                  <SelectValue placeholder="Select plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="standard">Standard Plan</SelectItem>
                  <SelectItem value="pro">Pro Institutional Plan</SelectItem>
                  <SelectItem value="enterprise">Enterprise Custom Plan</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Allocated License Seats</Label>
              <Input
                type="number"
                min={1}
                max={5000}
                value={orgSeats}
                onChange={(e) => setOrgSeats(Number(e.target.value) || 1)}
                className="text-xs"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingOrg(null)} className="text-xs">
              Cancel
            </Button>
            <Button onClick={handleSaveOrgSubscription} className="action-bg text-xs font-bold">
              Save Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
