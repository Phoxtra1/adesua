import { useMemo, useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Ban,
  Check,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Filter,
  RefreshCw,
  Search,
  Send,
  Users,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import type { User } from "@/lib/types";

export default function AdminUsers() {
  const rawUsers = useApp((s) => s.users);
  const users = useMemo(
    () => rawUsers.filter((u) => u.accountType !== "admin"),
    [rawUsers],
  );
  const setStatus = useApp((s) => s.setUserStatus);
  const sendMessage = useApp((s) => s.sendMessage);
  const refresh = useApp((s) => s.refresh);

  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [sendingMap, setSendingMap] = useState<Record<string, boolean>>({});
  const [busyMap, setBusyMap] = useState<Record<string, boolean>>({});

  const [filterLevel, setFilterLevel] = useState("all");
  const [filterSubscription, setFilterSubscription] = useState("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  const [docUser, setDocUser] = useState<User | null>(null);
  const [activeUser, setActiveUser] = useState<User | null>(null);

  const summary = useMemo(
    () => ({
      pending: users.filter(
        (u) => u.status === "pending" || u.status === "info_requested",
      ).length,
      approved: users.filter((u) => u.status === "approved").length,
      rejected: users.filter((u) => u.status === "rejected").length,
      suspended: users.filter((u) => u.status === "suspended").length,
      total: users.length,
    }),
    [users],
  );

  const setBusy = (id: string, v: boolean) =>
    setBusyMap((prev) => ({ ...prev, [id]: v }));

  const handleRefresh = async () => {
    try {
      await refresh();
      toast.success("User records successfully updated.");
    } catch {
      toast.error("Failed to reload users.");
    }
  };

  const handleStatus = async (
    u: User,
    status: "approved" | "rejected" | "suspended" | "pending",
    note?: string,
  ) => {
    setBusy(u.id, true);
    try {
      await setStatus(u.id, status, note);
      const label: Record<string, string> = {
        approved: `${u.name}'s account approved and activated.`,
        rejected: `Account for ${u.name} rejected.`,
        suspended: `Account for ${u.name} suspended.`,
        pending: `${u.name} restored to pending review.`,
      };
      if (status === "approved") toast.success(label[status]);
      else if (status === "rejected") toast.error(label[status]);
      else toast.warning(label[status]);
      setActiveUser(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update account status.",
      );
    } finally {
      setBusy(u.id, false);
    }
  };

  /** Single message action: type the info you want and send it to the learner. */
  const handleSendMessage = async (u: User) => {
    const msg = (messages[u.id] || "").trim();
    if (!msg) {
      toast.error("Please enter a message before sending.");
      return;
    }
    setSendingMap((prev) => ({ ...prev, [u.id]: true }));
    try {
      await sendMessage(u.id, "Message from the Adesua team", msg);
      toast.success(`Message sent to ${u.name}.`);
      setMessages((prev) => ({ ...prev, [u.id]: "" }));
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send message.",
      );
    } finally {
      setSendingMap((prev) => ({ ...prev, [u.id]: false }));
    }
  };



  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      if (q.trim()) {
        const query = q.toLowerCase();
        const match =
          u.name?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.adesuaId?.toLowerCase().includes(query) ||
          u.institution?.toLowerCase().includes(query) ||
          String(u.level ?? "").toLowerCase().includes(query);
        if (!match) return false;
      }
      if (filterLevel !== "all" && u.level !== filterLevel) return false;
      if (filterSubscription !== "all" && u.plan !== filterSubscription)
        return false;
      if (filterDateFrom && new Date(u.createdAt) < new Date(filterDateFrom))
        return false;
      if (filterDateTo) {
        const to = new Date(filterDateTo);
        to.setHours(23, 59, 59, 999);
        if (new Date(u.createdAt) > to) return false;
      }
      return true;
    });
  }, [users, q, filterLevel, filterSubscription, filterDateFrom, filterDateTo]);

  const pendingUsers = filteredUsers.filter(
    (u) => u.status === "pending" || u.status === "info_requested",
  );
  const reviewedUsers = filteredUsers.filter(
    (u) => u.status !== "pending" && u.status !== "info_requested",
  );

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return (
          <Badge className="bg-emerald-600 text-white border-transparent hover:bg-emerald-600 rounded-full px-3">
            approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-rose-600 text-white border-transparent hover:bg-rose-600 rounded-full px-3">
            rejected
          </Badge>
        );
      case "suspended":
        return (
          <Badge className="bg-slate-500 text-white border-transparent hover:bg-slate-500 rounded-full px-3">
            suspended
          </Badge>
        );
      case "info_requested":
        return (
          <Badge className="bg-amber-500 text-white border-transparent hover:bg-amber-500 rounded-full px-3">
            more_info
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-100 text-amber-800 border-amber-200 hover:bg-amber-100 rounded-full px-3">
            pending
          </Badge>
        );
    }
  };

  const renderCard = (u: User) => {
    const isPending = u.status === "pending" || u.status === "info_requested";
    const isApproved = u.status === "approved";
    const isRejected = u.status === "rejected";
    const isSuspended = u.status === "suspended";
    const busy = !!busyMap[u.id];

    return (
      <div
        key={u.id}
        className="border bg-card rounded-2xl p-5 shadow-xs transition-all hover:shadow-md"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h3 className="text-base font-bold text-slate-900">{u.name}</h3>
              {renderStatusBadge(u.status)}
            </div>

            <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
              <span>{u.level || "Learner"}</span>
              <span>•</span>
              <span className="font-mono text-slate-700">
                {u.adesuaId || u.email}
              </span>
              {u.institution && (
                <>
                  <span>•</span>
                  <span className="text-slate-700">{u.institution}</span>
                </>
              )}
            </p>

            <p className="text-[11px] text-muted-foreground">
              Registered{" "}
              {u.createdAt ? new Date(u.createdAt).toLocaleString() : "Recently"}
            </p>

            <button
              type="button"
              onClick={() => setDocUser(u)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3E96] hover:underline"
            >
              <FileText className="h-3.5 w-3.5" />
              View Document
              {u.documents && u.documents.length > 0 && (
                <span className="ml-1 text-[10px] bg-purple-100 text-[#5B3E96] px-1.5 rounded-full font-bold">
                  {u.documents.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-col gap-3 lg:w-[430px] shrink-0">
            <Input
              placeholder={
                isPending ? "Message to learner" : "Optional message to learner"
              }
              value={messages[u.id] || ""}
              onChange={(e) =>
                setMessages((prev) => ({ ...prev, [u.id]: e.target.value }))
              }
              className="h-11 text-sm bg-slate-50/80 border-slate-200 rounded-xl"
            />

            <div className="flex flex-wrap items-center gap-2 justify-end">
              {isPending && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    handleStatus(
                      u,
                      "rejected",
                      "Registration rejected by system administrator.",
                    )
                  }
                  className="h-11 rounded-xl text-sm font-semibold border-slate-200"
                >
                  <XCircle className="h-4 w-4 mr-1.5" /> Reject
                </Button>
              )}




              <Button
                variant="outline"
                disabled={!!sendingMap[u.id]}
                onClick={() => handleSendMessage(u)}
                className="h-11 rounded-xl text-sm font-semibold border-slate-200 text-muted-foreground"
              >
                <Send className="h-4 w-4 mr-1.5" /> Send
              </Button>


              {isPending && (
                <Button
                  disabled={busy}
                  onClick={() => handleStatus(u, "approved")}
                  className="h-11 rounded-xl text-sm font-bold bg-emerald-800 hover:bg-emerald-900 text-white"
                >
                  <CheckCircle className="h-4 w-4 mr-1.5" /> Approve
                </Button>
              )}

              {isApproved && (
                <Button
                  disabled={busy}
                  onClick={() =>
                    handleStatus(u, "suspended", "Suspended by admin.")
                  }
                  className="h-11 rounded-xl text-sm font-bold bg-rose-600 hover:bg-rose-700 text-white"
                >
                  <Ban className="h-4 w-4 mr-1.5" /> Suspend
                </Button>
              )}

              {(isSuspended || isRejected) && (
                <Button
                  disabled={busy}
                  onClick={() => handleStatus(u, "approved")}
                  className="h-11 rounded-xl text-sm font-bold bg-[#5B3E96] hover:bg-[#4a327d] text-white"
                >
                  <Check className="h-4 w-4 mr-1.5" />
                  {isSuspended ? "Restore" : "Re-approve"}
                </Button>
              )}

              <Button
                variant="ghost"
                onClick={() => setActiveUser(u)}
                className="h-11 rounded-xl text-sm text-muted-foreground"
              >
                <Eye className="h-4 w-4 mr-1.5" /> Profile
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AdminLayout activeKey="users">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">
            User Approval
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Review registrations, verify documents, and manage account statuses
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            className="h-9 gap-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={`h-9 gap-1.5 text-xs ${
              showFilters ? "bg-slate-100 text-[#5B3E96] border-[#5B3E96]" : ""
            }`}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>
      </div>

      {/* Summary metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        {[
          {
            v: summary.pending,
            l: "Pending Approval",
            icon: <Clock className="h-4 w-4" />,
            c: "bg-amber-50 text-amber-600",
          },
          {
            v: summary.approved,
            l: "Approved",
            icon: <CheckCircle className="h-4 w-4" />,
            c: "bg-emerald-50 text-emerald-600",
          },
          {
            v: summary.rejected,
            l: "Rejected",
            icon: <XCircle className="h-4 w-4" />,
            c: "bg-rose-50 text-rose-600",
          },
          {
            v: summary.suspended,
            l: "Suspended",
            icon: <Ban className="h-4 w-4" />,
            c: "bg-slate-100 text-slate-600",
          },
          {
            v: summary.total,
            l: "Total Users",
            icon: <Users className="h-4 w-4" />,
            c: "bg-purple-50 text-[#5B3E96]",
          },
        ].map((m) => (
          <div
            key={m.l}
            className="p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between"
          >
            <div>
              <p className="text-xl font-bold text-slate-800">{m.v}</p>
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                {m.l}
              </p>
            </div>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center ${m.c}`}
            >
              {m.icon}
            </div>
          </div>
        ))}
      </div>

      {showFilters && (
        <div className="mb-6 p-4 rounded-xl border bg-slate-50/80 grid gap-4 sm:grid-cols-2 md:grid-cols-4 text-xs">
          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Academic Level</Label>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="w-full h-9 px-2 border rounded-md bg-white"
            >
              <option value="all">All Levels</option>
              <option value="JHS">JHS</option>
              <option value="SHS">SHS</option>
              <option value="Tertiary">Tertiary</option>
              <option value="Professional">Professional</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">
              Subscription Plan
            </Label>
            <select
              value={filterSubscription}
              onChange={(e) => setFilterSubscription(e.target.value)}
              className="w-full h-9 px-2 border rounded-md bg-white"
            >
              <option value="all">All Plans</option>
              <option value="none">Free</option>
              <option value="basic">Basic</option>
              <option value="growth">Growth</option>
              <option value="pro">Pro</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Reg Date From</Label>
            <Input
              type="date"
              value={filterDateFrom}
              onChange={(e) => setFilterDateFrom(e.target.value)}
              className="h-9 text-xs bg-white"
            />
          </div>
          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Reg Date To</Label>
            <Input
              type="date"
              value={filterDateTo}
              onChange={(e) => setFilterDateTo(e.target.value)}
              className="h-9 text-xs bg-white"
            />
          </div>
        </div>
      )}

      <div className="relative max-w-md mb-6">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9 bg-card"
          placeholder="Search by name, email, Adesua ID, level, or school..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </div>

      {filteredUsers.length === 0 ? (
        <EmptyState
          title="No registered learners found"
          description="No user records match your search criteria."
        />
      ) : (
        <div className="space-y-6">
          {pendingUsers.length > 0 && (
            <section className="rounded-2xl border bg-card/60 p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Pending Approval ({pendingUsers.length})
              </h2>
              <div className="space-y-4">{pendingUsers.map(renderCard)}</div>
            </section>
          )}

          {reviewedUsers.length > 0 && (
            <section className="rounded-2xl border bg-card/60 p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                Reviewed Users ({reviewedUsers.length})
              </h2>
              <div className="space-y-4">{reviewedUsers.map(renderCard)}</div>
            </section>
          )}
        </div>
      )}

      {/* DOCUMENT VIEWER */}
      <Dialog open={!!docUser} onOpenChange={() => setDocUser(null)}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#0F172A]">
              Submitted Registration Documents
            </DialogTitle>
            <DialogDescription className="text-xs">
              Review documents submitted by {docUser?.name}.
            </DialogDescription>
          </DialogHeader>

          {docUser && (
            <div className="space-y-4 pt-2">
              {docUser.documents && docUser.documents.length > 0 ? (
                <div className="space-y-2">
                  {docUser.documents.map((doc, i) => (
                    <div
                      key={doc.id ?? i}
                      className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-800 truncate">
                          {doc.name || `Document #${i + 1}`}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {doc.uploadedAt
                            ? `Uploaded ${new Date(doc.uploadedAt).toLocaleString()}`
                            : "Submitted during registration"}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs text-[#5B3E96] font-semibold shrink-0"
                        asChild
                      >
                        <a
                          href={doc.url || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          View / Download
                        </a>
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold text-xs">No document attached</p>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      {docUser.name} registered without attaching an ID or
                      verification document.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* LEARNER PROFILE */}
      <Dialog open={!!activeUser} onOpenChange={() => setActiveUser(null)}>
        <DialogContent className="max-w-lg text-xs">
          <DialogHeader className="border-b pb-3">
            <DialogTitle className="text-lg font-bold text-[#0F172A]">
              Learner Profile &amp; Registration Dossier
            </DialogTitle>
            <DialogDescription className="text-xs">
              Complete registration details for {activeUser?.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2.5 pt-4">
            <Button variant="outline" className="flex-1 font-semibold" onClick={() => setApproveConfirmOpen(false)}>Cancel</Button>
            <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold" onClick={async () => {
              try {
                await setStatus(activeUser.id, "approved");
                toast.success(`${activeUser.name} application approved and activated!`);
                setApproveConfirmOpen(false);
                setActiveUser(null);
              } catch (err: any) {
                toast.error(`Approval failed: ${err.message || "Unauthorized action"}`);
              }
            }}>Approve User</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 2. REJECTION DIALOG */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Reject User Application</DialogTitle>
            <DialogDescription className="text-xs">
              Provide a clear, detailed explanation on why the student profile or submitted documents were rejected.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="font-bold">Reason for Rejection *</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Scanned copy of Student Identification card is blurred and unreadable. Please upload a clear photo."
                className="min-h-[100px]"
              />
            </div>
            <div className="flex gap-2.5">
              <Button variant="outline" className="flex-1 font-semibold" onClick={() => setRejectModalOpen(false)}>Cancel</Button>
              <Button className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold" onClick={async () => {
                if (!rejectionReason.trim()) {
                  toast.error("Please enter a reason for the rejection.");
                  return;
                }
                try {
                  await setStatus(activeUser.id, "rejected", rejectionReason);
                  toast.error(`Application for ${activeUser.name} has been rejected.`);
                  setRejectModalOpen(false);
                  setActiveUser(null);
                  setRejectionReason("");
                } catch (err: any) {
                  toast.error(`Rejection failed: ${err.message || "Unauthorized action"}`);
                }
              }}>Reject User</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 3. SUSPEND USER DIALOG */}
      <Dialog open={suspendModalOpen} onOpenChange={setSuspendModalOpen}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Suspend Student Account</DialogTitle>
            <DialogDescription className="text-xs">
              Temporarily block this user from logging into Adesua dashboards and studying.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="font-bold">Suspension Reason (Optional)</Label>
              <Textarea
                value={suspensionReason}
                onChange={(e) => setSuspensionReason(e.target.value)}
                placeholder="e.g. Suspected account sharing or violation of community content guidelines."
                className="min-h-[80px]"
              />
            </div>
            <div className="flex gap-2.5">
              <Button variant="outline" className="flex-1 font-semibold" onClick={() => setSuspendModalOpen(false)}>Cancel</Button>
              <Button className="flex-1 bg-slate-800 hover:bg-slate-900 text-white font-bold" onClick={async () => {
                try {
                  await setStatus(activeUser.id, "suspended", suspensionReason || undefined);
                  toast.warning(`Account for ${activeUser.name} has been suspended.`);
                  setSuspendModalOpen(false);
                  setActiveUser(null);
                  setSuspensionReason("");
                } catch (err: any) {
                  toast.error(`Suspension failed: ${err.message || "Unauthorized action"}`);
                }
              }}>Suspend User</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 4. DELETE ACCOUNT DIALOG */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-sm text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-rose-600">Delete this user account?</DialogTitle>
            <DialogDescription className="text-xs">
              Warning: This action is destructive. Deleting the account will permanently remove all profile records, subscription data, and lesson learning progress.
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2.5 pt-4">
            <Button variant="outline" className="flex-1 font-semibold" onClick={() => setDeleteConfirmOpen(false)}>Cancel</Button>
            <Button variant="destructive" className="flex-1 font-bold" onClick={async () => {
              await deleteUser(activeUser.id);
              toast.success(`Student profile for ${activeUser.name} has been permanently deleted.`);
              setDeleteConfirmOpen(false);
              setActiveUser(null);
            }}>Delete Account</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 5. REQUEST ADDITIONAL INFORMATION MODAL */}
      <Dialog open={reqModalOpen} onOpenChange={setReqModalOpen}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Request More Information</DialogTitle>
            <DialogDescription className="text-xs">
              Inform the student exactly what credentials, certificates, or letters are missing to secure approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="font-bold">Message Directive *</Label>
              <Textarea
                value={reqMessage}
                onChange={(e) => setReqMessage(e.target.value)}
                placeholder="e.g. Please upload your scanned high school admission letter or WASSCE results certificate to complete registration."
                className="min-h-[100px]"
              />
            </div>

            {/* Checklist items list */}
            <div className="space-y-2 border p-3 rounded-lg bg-slate-50/60">
              <Label className="font-bold text-slate-800">Requested Document Requirements</Label>

              <div className="flex gap-2 mb-2">
                <Input
                  value={newDocReq}
                  onChange={(e) => setNewDocReq(e.target.value)}
                  placeholder="e.g. Admission Letter, National ID"
                  className="h-8 text-xs bg-white"
                />
                <Button type="button" size="sm" onClick={handleAddDocReq} className="h-8 text-xs font-bold bg-[#5B3E96] text-white">
                  Add Document Requirement
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 border rounded-xl bg-card">
                <div>
                  <span className="text-muted-foreground block text-[10px]">
                    Adesua ID
                  </span>
                  <span className="font-mono font-bold text-slate-800">
                    {activeUser.adesuaId || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">
                    Academic Level
                  </span>
                  <span className="font-bold text-slate-800">
                    {activeUser.level || "—"}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground block text-[10px]">
                    School / Institution
                  </span>
                  <span className="font-semibold text-slate-800">
                    {activeUser.institution || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">
                    Registration Date
                  </span>
                  <span className="font-semibold text-slate-800">
                    {activeUser.createdAt
                      ? new Date(activeUser.createdAt).toLocaleDateString()
                      : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">
                    Subscription Plan
                  </span>
                  <span className="font-bold text-[#5B3E96] uppercase">
                    {activeUser.plan || "Free"}
                  </span>
                </div>
              </div>

              {activeUser.notes && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                  <p className="font-bold text-[11px]">
                    Administrator Notes / Instructions:
                  </p>
                  <p className="mt-0.5 italic">{activeUser.notes}</p>
                </div>
              )}

              <div className="flex gap-2.5 pt-1">
                <Button
                  variant="outline"
                  className="flex-1 font-semibold"
                  onClick={() => setActiveUser(null)}
                >
                  Close
                </Button>
                {activeUser.status !== "approved" && (
                  <Button
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                    disabled={!!busyMap[activeUser.id]}
                    onClick={() => handleStatus(activeUser, "approved")}
                  >
                    Approve User
                  </Button>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
