import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { useExaminer } from "@/lib/examinerStore";
import { AdminLayout } from "./AdminLayout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ShieldCheck,
  Search,
  UserCheck,
  UserX,
  Trash2,
  Building2,
  Send,
} from "lucide-react";
import type { ExaminerUser } from "@/lib/types";

export default function AdminExaminers() {
  const systemEnabled = useExaminer((s) => s.systemEnabled);
  const setSystemEnabled = useExaminer((s) => s.setSystemEnabled);

  const appUsers = useApp((s) => s.users || []);
  const users = useExaminer((s) => s.users || []);
  const organizations = useExaminer((s) => s.organizations || []);
  const subscriptions = useExaminer((s) => s.subscriptions || []);

  const suspendExaminerAccount = useExaminer((s) => s.suspendExaminerAccount);
  const reactivateExaminerAccount = useExaminer((s) => s.reactivateExaminerAccount);
  const deleteExaminerAccount = useExaminer((s) => s.deleteExaminerAccount);
  const sendAccountNotice = useExaminer((s) => s.sendAccountNotice);
  const toggleOrganizationSuspension = useExaminer((s) => s.toggleOrganizationSuspension);
  const logAction = useExaminer((s) => s.logAction);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Send Notice Modal
  const [noticeUser, setNoticeUser] = useState<ExaminerUser | null>(null);
  const [noticeSubject, setNoticeSubject] = useState("");
  const [noticeMessage, setNoticeMessage] = useState("");

  const subscriberAccounts = useMemo(() => {
    const list: ExaminerUser[] = [...users];

    for (const au of appUsers) {
      if (au.accountType === "institution" || au.institutionName) {
        const exists = list.some((u) => u.email === au.email || u.id === au.id);
        if (!exists) {
          list.push({
            id: au.id,
            examinerId: au.examinerId || `EX-${au.id.slice(0, 6).toUpperCase()}`,
            name: au.name,
            email: au.email,
            pin: "123456",
            recoveryCode: "REC-VERIFIED",
            organizationId: au.organizationId || `ORG-${au.id}`,
            organizationName: au.institutionName || au.organizationName || au.name,
            role: "chief_examiner",
            status: au.status === "suspended" ? "suspended" : "active",
            createdAt: au.createdAt || new Date().toISOString(),
          });
        }
      }
    }

    return list.filter((u) => {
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
  }, [users, appUsers, organizations, q, statusFilter]);

  const handleToggleSystem = async (enabled: boolean) => {
    setSystemEnabled(enabled);
    logAction("TOGGLE_EXAMINER_SYSTEM", `System set to ${enabled ? "LIVE" : "Coming Soon"}`, "ADMIN", "Platform Admin");
    toast.success(enabled ? "Examiner Subsystem is LIVE." : "Examiner Subsystem placed in Coming Soon mode.");
  };

  const handleSuspendAccount = async (u: ExaminerUser) => {
    if (confirm(`Suspend institutional account for "${u.organizationName || u.name}"?`)) {
      try {
        await suspendExaminerAccount(u.id);
        if (u.organizationId) await toggleOrganizationSuspension(u.organizationId, "suspended");
        logAction("SUSPEND_INSTITUTION_ACCOUNT", `Suspended institutional account for ${u.organizationName || u.name} (${u.examinerId})`, "ADMIN", "Platform Admin");
        toast.success(`Institutional account for "${u.organizationName || u.name}" suspended.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not suspend this account.");
      }
    }
  };

  const handleRestoreAccount = async (u: ExaminerUser) => {
    if (confirm(`Restore institutional account access for "${u.organizationName || u.name}"?`)) {
      try {
        await reactivateExaminerAccount(u.id);
        if (u.organizationId) await toggleOrganizationSuspension(u.organizationId, "active");
        logAction("RESTORE_INSTITUTION_ACCOUNT", `Restored institutional account access for ${u.organizationName || u.name} (${u.examinerId})`, "ADMIN", "Platform Admin");
        toast.success(`Institutional account access for "${u.organizationName || u.name}" restored.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not restore this account.");
      }
    }
  };

  const handleDeleteAccount = async (u: ExaminerUser) => {
    if (confirm(`Are you sure you want to remove institutional account "${u.organizationName || u.name}"? This action cannot be undone.`)) {
      try {
        await deleteExaminerAccount(u.id);
        logAction("REMOVE_INSTITUTION_ACCOUNT", `Removed institutional account ${u.organizationName || u.name} (${u.examinerId})`, "ADMIN", "Platform Admin");
        toast.success(`Institutional account "${u.organizationName || u.name}" removed.`);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not remove this account.");
      }
    }
  };

  const handleSendNoticeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeUser || !noticeSubject.trim() || !noticeMessage.trim()) {
      toast.error("Please fill in subject and message.");
      return;
    }
    sendAccountNotice(noticeUser.id, noticeSubject.trim(), noticeMessage.trim());
    logAction("SEND_ACCOUNT_NOTICE", `Sent official notice to ${noticeUser.name} (${noticeUser.examinerId}): ${noticeSubject}`, "ADMIN", "Platform Admin");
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
            Oversee subscribed institutions, manage account status, and issue official administrative notices
          </p>
        </div>

        <div className="flex items-center gap-3 bg-white p-3 rounded-2xl border shadow-xs">
          <Switch id="sys-live" checked={systemEnabled} onCheckedChange={handleToggleSystem} />
          <Label htmlFor="sys-live" className="text-xs font-bold cursor-pointer">
            {systemEnabled ? "⚡ Subsystem LIVE" : "🌙 Coming Soon Mode"}
          </Label>
        </div>
      </div>

      {/* Main Account Management Table */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9 bg-card text-xs"
              placeholder="Search by institution name, org code, representative, or Examiner ID..."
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
                            {org?.name || u.organizationName || "Subscribed Institution"}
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
                          <Badge className={
                            (sub?.plan || org?.subscriptionPlan) && (sub?.plan || org?.subscriptionPlan) !== "none"
                              ? "bg-purple-100 text-[#5B3E96] border-none font-bold uppercase text-[9px]"
                              : "bg-slate-100 text-slate-600 border-none font-bold uppercase text-[9px]"
                          }>
                            {(sub?.plan || org?.subscriptionPlan || "NONE").replace(/_/g, " ")}
                          </Badge>
                          {sub?.paymentRef && (
                            <div className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {sub.paymentRef}</div>
                          )}
                        </td>

                        <td className="px-4 py-3 text-slate-600 text-[11px]">
                          {org?.subscriptionStart || sub?.periodStart ? (
                            <div>
                              <div>Start: {new Date(org?.subscriptionStart || sub?.periodStart!).toLocaleDateString()}</div>
                              <div className="font-semibold text-slate-800">End: {org?.subscriptionEnd || sub?.periodEnd ? new Date(org?.subscriptionEnd || sub?.periodEnd!).toLocaleDateString() : "N/A"}</div>
                            </div>
                          ) : (
                            <span className="italic text-slate-400">No active dates</span>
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
      </div>

      {/* MODAL: SEND OFFICIAL NOTICE TO SUBSCRIBER */}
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
