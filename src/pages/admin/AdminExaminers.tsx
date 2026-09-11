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
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ShieldCheck,
  Search,
  UserCheck,
  UserX,
  Trash2,
  Building2,
  Layers,
  Activity,
  Send,
  MessageSquare,
  CheckCircle2,
} from "lucide-react";
import type { ExaminerUser, ExaminerOrganization } from "@/lib/types";

export default function AdminExaminers() {
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const setSystemEnabled = useExaminer((s) => s.setSystemEnabled);
  const testMode = useApp((s) => s.settings.testMode);
  const setSettings = useApp((s) => s.setSettings);

  const users = useExaminer((s) => s.users);
  const organizations = useExaminer((s) => s.organizations);
  const subscriptions = useExaminer((s) => s.subscriptions);
  const auditLogs = useExaminer((s) => s.auditLogs);
  const feedbacks = useExaminer((s) => s.feedbacks || []);

  const suspendExaminerAccount = useExaminer((s) => s.suspendExaminerAccount);
  const reactivateExaminerAccount = useExaminer((s) => s.reactivateExaminerAccount);
  const deleteExaminerAccount = useExaminer((s) => s.deleteExaminerAccount);
  const sendAccountNotice = useExaminer((s) => s.sendAccountNotice);
  const updateOrganizationSubscription = useExaminer((s) => s.updateOrganizationSubscription);
  const toggleOrganizationSuspension = useExaminer((s) => s.toggleOrganizationSuspension);
  const updateFeedbackStatus = useExaminer((s) => s.updateFeedbackStatus);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Manage Subscription Modal
  const [editingOrg, setEditingOrg] = useState<ExaminerOrganization | null>(null);
  const [orgPlan, setOrgPlan] = useState<string>("term_standard");
  const [paymentRef, setPaymentRef] = useState<string>("PAYSTACK_REF_VERIFIED");
  const [durationMonths, setDurationMonths] = useState<number>(4);

  // Send Notice Modal
  const [noticeUser, setNoticeUser] = useState<ExaminerUser | null>(null);
  const [noticeSubject, setNoticeSubject] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");

  // STRICT RULE: Only display Subscribed Institutional Accounts (Chief Examiners / Account Holders who registered the institution).
  // ALL supportive staff (scanner operators, markers, moderators, results reviewers) are strictly EXCLUDED.
  const subscriberAccounts = useMemo(() => {
    return (users || []).filter((u) => {
      // Exclude supportive staff invited by Chief Examiner
      const isSupportiveStaff =
        u.role === "scanner_operator" ||
        u.role === "moderator" ||
        u.role === "marker" ||
        u.role === "results_officer" ||
        u.role === "senior_examiner" ||
        (u.role === "examiner" && !organizations.some((o) => o.chiefExaminerId === u.examinerId || o.chiefExaminerId === u.id));

      if (isSupportiveStaff) return false;

      // Filter by search query
      if (q.trim()) {
        const query = q.toLowerCase();
        const matchesName = u.name.toLowerCase().includes(query);
        const matchesEmail = (u.email || "").toLowerCase().includes(query);
        const matchesId = u.examinerId?.toLowerCase().includes(query) || u.id.toLowerCase().includes(query);
        const matchesOrg = (u.organizationName || "").toLowerCase().includes(query);
        if (!matchesName && !matchesEmail && !matchesId && !matchesOrg) return false;
      }
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      return true;
    });
  }, [users, organizations, q, statusFilter]);

  const handleToggleSystem = async (enabled: boolean) => {
    setSystemEnabled(enabled);
    toast.success(enabled ? "Examiner Subsystem is LIVE." : "Examiner Subsystem placed in Coming Soon mode.");
  };

  const handleToggleTestMode = async (enabled: boolean) => {
    await setSettings({ testMode: enabled });
    if (enabled) {
      setSystemEnabled(true);
    }
    toast.success(enabled ? "Central Test Mode ENABLED across Examiner system." : "Test Mode DISABLED.");
  };

  const handleSuspendAccount = (u: ExaminerUser) => {
    if (confirm(`Suspend institutional account for "${u.organizationName || u.name}"?`)) {
      suspendExaminerAccount(u.id);
      if (u.organizationId) {
        toggleOrganizationSuspension(u.organizationId);
      }
      toast.success(`Institutional account for "${u.organizationName || u.name}" suspended.`);
    }
  };

  const handleRestoreAccount = (u: ExaminerUser) => {
    reactivateExaminerAccount(u.id);
    if (u.organizationId) {
      toggleOrganizationSuspension(u.organizationId);
    }
    toast.success(`Institutional account access for "${u.organizationName || u.name}" restored.`);
  };

  const handleDeleteAccount = (u: ExaminerUser) => {
    if (confirm(`Are you sure you want to remove institutional account "${u.organizationName || u.name}"? This action cannot be undone.`)) {
      deleteExaminerAccount(u.id);
      toast.success(`Institutional account "${u.organizationName || u.name}" removed.`);
    }
  };

  const handleSaveSubscription = () => {
    if (!editingOrg) return;
    updateOrganizationSubscription(editingOrg.id, orgPlan, paymentRef, durationMonths);
    toast.success(`Updated subscription for "${editingOrg.name}" to ${orgPlan.toUpperCase()}`);
    setEditingOrg(null);
  };

  const handleSendNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeUser || !noticeSubject.trim() || !noticeMessage.trim()) {
      toast.error("Please fill in subject and message.");
      return;
    }
    sendAccountNotice(noticeUser.id, noticeSubject.trim(), noticeMessage.trim());
    toast.success(`Official notice sent to ${noticeUser.name} (${noticeUser.examinerId}).`);
    setNoticeUser(null);
    setNoticeSubject("");
    setNoticeMessage("");
  };

  return (
    <AdminLayout activeKey="examiners">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A] flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-[#5B3E96]" /> Institutional Subscriber Accounts
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Oversee subscribed institutions, manage term plans, platform security, and review system feedback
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
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Subscribed Institutions</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{subscriberAccounts.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-purple-100 text-[#5B3E96] flex items-center justify-center font-bold">
            <Building2 className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Account Representatives</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{subscriberAccounts.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Active Term Subscriptions</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">
              {subscriptions.filter((s) => s.status === "active").length}
            </p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
            <Layers className="h-5 w-5" />
          </div>
        </div>

        <div className="surface p-5 rounded-2xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Examiner System Feedback</p>
            <p className="font-serif text-2xl font-bold text-slate-900 mt-1">{feedbacks.length}</p>
          </div>
          <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
            <MessageSquare className="h-5 w-5" />
          </div>
        </div>
      </div>

      {/* Main Tabs */}
      <Tabs defaultValue="subscribers" className="space-y-6">
        <TabsList className="bg-card border p-1 rounded-xl">
          <TabsTrigger value="subscribers" className="text-xs font-semibold">
            Subscribed Institutions ({subscriberAccounts.length})
          </TabsTrigger>
          <TabsTrigger value="feedback" className="text-xs font-semibold">
            System Feedback & Issue Reports ({feedbacks.length})
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs font-semibold">
            Security Audit Trail ({auditLogs.length})
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: SUBSCRIBER ACCOUNTS */}
        <TabsContent value="subscribers" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative max-w-md flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9 bg-card text-xs"
                placeholder="Search by institution name, code, representative, or Examiner ID..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40 h-9 text-xs bg-card">
                <SelectValue placeholder="All Account Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="active">Active Accounts</SelectItem>
                <SelectItem value="suspended">Suspended Accounts</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="surface rounded-2xl border bg-card overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Subscribed Institution (Billed Entity)</th>
                    <th className="px-4 py-3">Account Representative</th>
                    <th className="px-4 py-3">Examiner ID</th>
                    <th className="px-4 py-3">Plan Tier & Billing</th>
                    <th className="px-4 py-3">Subscription Validity</th>
                    <th className="px-4 py-3">Account Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {subscriberAccounts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                        No subscribed institutions found matching your filter.
                      </td>
                    </tr>
                  ) : (
                    subscriberAccounts.map((u) => {
                      const org = organizations.find((o) => o.id === u.organizationId);
                      const sub = subscriptions.find((s) => s.organizationId === u.organizationId);

                      return (
                        <tr key={u.id} className="hover:bg-slate-50/50">
                          <td className="px-4 py-3">
                            <div className="font-extrabold text-slate-900 text-sm flex items-center gap-1.5">
                              <Building2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
                              {org?.name || u.organizationName || "Independent Subscribed Institution"}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 pl-5.5">
                              Org Code: {org?.code || "ORG-DEFAULT"}
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">{u.name}</div>
                            <div className="text-[11px] text-slate-500">{u.email || "No email provided"}</div>
                          </td>

                          <td className="px-4 py-3 font-mono font-bold text-purple-800">
                            {u.examinerId}
                          </td>

                          <td className="px-4 py-3">
                            <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold uppercase text-[9px]">
                              {(org?.subscriptionPlan || sub?.plan || "Standard").replace(/_/g, " ")}
                            </Badge>
                            {sub?.paymentRef && (
                              <div className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {sub.paymentRef}</div>
                            )}
                          </td>

                          <td className="px-4 py-3 text-slate-600 text-[11px]">
                            {org?.subscriptionStart ? (
                              <div>
                                <div>Start: {new Date(org.subscriptionStart).toLocaleDateString()}</div>
                                <div className="font-semibold text-slate-800">End: {org.subscriptionEnd ? new Date(org.subscriptionEnd).toLocaleDateString() : "N/A"}</div>
                              </div>
                            ) : (
                              <span className="italic text-slate-400">Registered</span>
                            )}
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

                          <td className="px-4 py-3 text-right space-x-1.5">
                            {org && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs font-semibold"
                                onClick={() => {
                                  setEditingOrg(org);
                                  setOrgPlan(org.subscriptionPlan || "term_standard");
                                }}
                              >
                                Manage Subscription
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs font-semibold text-purple-700 hover:bg-purple-50"
                              onClick={() => setNoticeUser(u)}
                            >
                              <Send className="h-3 w-3 mr-1" /> Notice
                            </Button>

                            {u.status === "suspended" ? (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs text-emerald-700 border-emerald-300 font-semibold"
                                onClick={() => handleRestoreAccount(u)}
                              >
                                <UserCheck className="h-3 w-3 mr-1" /> Restore
                              </Button>
                            ) : (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2 text-xs text-rose-600 border-rose-200 font-semibold"
                                onClick={() => handleSuspendAccount(u)}
                              >
                                <UserX className="h-3 w-3 mr-1" /> Suspend
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-rose-600"
                              onClick={() => handleDeleteAccount(u)}
                              title="Remove Account"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: SYSTEM FEEDBACK & ISSUES */}
        <TabsContent value="feedback" className="space-y-4">
          <div className="surface rounded-2xl border bg-card overflow-hidden shadow-xs">
            <div className="p-4 border-b">
              <h3 className="font-serif font-bold text-slate-900">Examiner System Feedback & Issue Reports</h3>
              <p className="text-xs text-muted-foreground">User feedback, feature requests, and operational issue reports submitted from the Examiner system</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b font-bold text-slate-700 uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Author & Examiner ID</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Feedback / Issue Details</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {feedbacks.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                        No feedback reports submitted yet.
                      </td>
                    </tr>
                  ) : (
                    feedbacks.map((f) => (
                      <tr key={f.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 text-slate-500 text-[11px] whitespace-nowrap">
                          {new Date(f.createdAt).toLocaleDateString()}
                        </td>

                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-900">{f.examinerName}</div>
                          <div className="text-[10px] font-mono text-purple-700">{f.examinerId} {f.organizationName ? `· ${f.organizationName}` : ""}</div>
                        </td>

                        <td className="px-4 py-3">
                          <Badge className="bg-slate-100 text-slate-800 border-none font-bold uppercase text-[9px]">
                            {f.category.replace("_", " ")}
                          </Badge>
                        </td>

                        <td className="px-4 py-3 text-slate-700 max-w-md">
                          {f.message}
                        </td>

                        <td className="px-4 py-3">
                          {f.status === "resolved" ? (
                            <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold uppercase text-[9px]">
                              Resolved
                            </Badge>
                          ) : f.status === "investigating" ? (
                            <Badge className="bg-amber-100 text-amber-800 border-none font-bold uppercase text-[9px]">
                              Investigating
                            </Badge>
                          ) : (
                            <Badge className="bg-purple-100 text-purple-800 border-none font-bold uppercase text-[9px]">
                              Open
                            </Badge>
                          )}
                        </td>

                        <td className="px-4 py-3 text-right space-x-1">
                          {f.status !== "resolved" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 px-2 text-xs font-semibold text-emerald-700 border-emerald-300"
                              onClick={() => {
                                updateFeedbackStatus(f.id, "resolved");
                                toast.success("Marked feedback as Resolved.");
                              }}
                            >
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Mark Resolved
                            </Button>
                          )}
                          {f.status === "open" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs font-semibold text-amber-700"
                              onClick={() => {
                                updateFeedbackStatus(f.id, "investigating");
                                toast.success("Marked feedback as Investigating.");
                              }}
                            >
                              Investigate
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </TabsContent>

        {/* TAB 3: SYSTEM SECURITY AUDIT TRAIL */}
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
                      <div className="font-bold text-slate-800">{log.action.replace(/_/g, " ").toUpperCase()}</div>
                      <div className="text-muted-foreground text-[11px]">
                        Actor: {log.actorName} ({log.actorId}) · {log.details}
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-500 font-mono whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* MODAL 1: MANAGE SUBSCRIBER SUBSCRIPTION */}
      <Dialog open={!!editingOrg} onOpenChange={() => setEditingOrg(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Manage Account Subscription</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-xs text-muted-foreground">
              Configure subscription plan & billing duration for subscriber <strong>{editingOrg?.name}</strong>:
            </p>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Subscription Plan Tier</Label>
              <Select value={orgPlan} onValueChange={setOrgPlan}>
                <SelectTrigger className="w-full text-xs">
                  <SelectValue placeholder="Select plan" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="term_standard">Standard Term Plan ($150 / term)</SelectItem>
                  <SelectItem value="term_premium">Premium Term Plan ($300 / term)</SelectItem>
                  <SelectItem value="annual_enterprise">Annual Enterprise License</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Duration (Months)</Label>
              <Input
                type="number"
                min={1}
                max={36}
                value={durationMonths}
                onChange={(e) => setDurationMonths(Number(e.target.value) || 1)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Payment / Transaction Reference</Label>
              <Input
                value={paymentRef}
                onChange={(e) => setPaymentRef(e.target.value)}
                placeholder="e.g. PAYSTACK_REF_981273"
                className="text-xs font-mono"
              />
            </div>
          </div>

          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setEditingOrg(null)} className="text-xs">
              Cancel
            </Button>
            <Button onClick={handleSaveSubscription} className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold">
              Save Subscription
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: SEND OFFICIAL NOTICE TO SUBSCRIBER */}
      <Dialog open={!!noticeUser} onOpenChange={() => setNoticeUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Send Official Notice</DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSendNoticeSubmit} className="space-y-3 py-1 text-left">
            <p className="text-xs text-muted-foreground">
              Send an administrative message or policy notification to <strong>{noticeUser?.name}</strong> ({noticeUser?.examinerId}):
            </p>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Notice Subject</Label>
              <Input
                value={noticeSubject}
                onChange={(e) => setNoticeSubject(e.target.value)}
                placeholder="e.g. Subscription Renewal / Operational Notice"
                className="text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold">Message Content</Label>
              <Textarea
                rows={4}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Compose administrative message..."
                className="text-xs"
                required
              />
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setNoticeUser(null)} className="text-xs">
                Cancel
              </Button>
              <Button type="submit" className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold">
                Send Official Notice
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
