import { useState, useMemo } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Search, RefreshCw, Filter, Clock, CheckCircle, XCircle, Ban, Users,
  Send, FileText, AlertCircle, Eye, AlertTriangle, Check
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { userService } from "@/services/userService";

export default function AdminUsers() {
  const rawUsers = useApp((s) => s.users);
  const users = useMemo(() => rawUsers.filter((u) => u.accountType !== "admin"), [rawUsers]);
  const setStatus = useApp((s) => s.setUserStatus);
  const requestInfo = useApp((s) => s.requestInfo);

  // States
  const [q, setQ] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // Card specific inline message state map: userId -> string
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [sendingMap, setSendingMap] = useState<Record<string, boolean>>({});

  // Filters
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [filterSubscription, setFilterSubscription] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  // Modals
  const [docUser, setDocUser] = useState<any>(null);
  const [activeUser, setActiveUser] = useState<any>(null);

  // Summary metrics (driven 100% by real user data)
  const summary = useMemo(() => {
    return {
      pending: users.filter((u) => u.status === "pending" || u.status === "info_requested").length,
      approved: users.filter((u) => u.status === "approved").length,
      rejected: users.filter((u) => u.status === "rejected").length,
      suspended: users.filter((u) => u.status === "suspended").length,
      total: users.length,
    };
  }, [users]);

  // Refresh
  const handleRefresh = async () => {
    try {
      await useApp.getState().refresh();
      toast.success("User records successfully updated.");
    } catch {
      toast.error("Failed to reload users.");
    }
  };

  // Card Action Handlers
  const handleApprove = async (u: any) => {
    try {
      await userService.approveUser(u.id);
      toast.success(`${u.name}'s account approved and activated!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to approve user.");
    }
  };

  const handleReject = async (u: any) => {
    try {
      await userService.rejectUser(u.id, "Registration rejected by system administrator.");
      toast.error(`Account for ${u.name} rejected.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to reject user.");
    }
  };

  const handleSendMessage = async (u: any) => {
    const msg = (messages[u.id] || "").trim();
    if (!msg) {
      toast.error("Please enter a message before sending.");
      return;
    }

    setSendingMap((prev) => ({ ...prev, [u.id]: true }));
    try {
      await requestInfo(u.id, msg);
      toast.success(`Message sent to ${u.name}. Account status remains ${u.status}.`);
      setMessages((prev) => ({ ...prev, [u.id]: "" }));
    } catch (err: any) {
      toast.error(err?.message || "Failed to send message.");
    } finally {
      setSendingMap((prev) => ({ ...prev, [u.id]: false }));
    }
  };

  // Tab filtering: strictly all, pending (pending/info_requested), suspended
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // 1. Tab filter
      if (activeTab === "pending" && u.status !== "pending" && u.status !== "info_requested") return false;
      if (activeTab === "suspended" && u.status !== "suspended") return false;

      // 2. Search query (Name, Email, Adesua ID, School, Level)
      if (q.trim()) {
        const query = q.toLowerCase();
        const matchesQuery =
          u.name?.toLowerCase().includes(query) ||
          u.email?.toLowerCase().includes(query) ||
          u.adesuaId?.toLowerCase().includes(query) ||
          u.institution?.toLowerCase().includes(query) ||
          u.level?.toLowerCase().includes(query);
        if (!matchesQuery) return false;
      }

      // 3. Filters
      if (filterLevel !== "all" && u.level !== filterLevel) return false;
      if (filterSubscription !== "all" && u.plan !== filterSubscription) return false;

      if (filterDateFrom) {
        const fromDate = new Date(filterDateFrom);
        const userDate = new Date(u.createdAt);
        if (userDate < fromDate) return false;
      }
      if (filterDateTo) {
        const toDate = new Date(filterDateTo);
        toDate.setHours(23, 59, 59, 999);
        const userDate = new Date(u.createdAt);
        if (userDate > toDate) return false;
      }

      return true;
    });
  }, [users, activeTab, q, filterLevel, filterSubscription, filterDateFrom, filterDateTo]);

  // Helper for rendering status badge
  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 font-bold hover:bg-emerald-100">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-rose-100 text-rose-800 border-rose-200 font-bold hover:bg-rose-100">Rejected</Badge>;
      case "suspended":
        return <Badge className="bg-slate-200 text-slate-800 border-slate-300 font-bold hover:bg-slate-200">Suspended</Badge>;
      case "info_requested":
        return <Badge className="bg-blue-100 text-blue-800 border-blue-200 font-bold hover:bg-blue-100">Info Requested</Badge>;
      case "pending":
      default:
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200 font-bold hover:bg-amber-100">Pending</Badge>;
    }
  };

  return (
    <AdminLayout activeKey="users">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">Users & Approvals</h1>
          <p className="text-sm text-muted-foreground mt-1">Review registrations, verify documents, and manage account statuses</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} className="h-9 gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(!showFilters)}
            className={`h-9 gap-1.5 text-xs ${showFilters ? "bg-slate-100 text-[#5B3E96] border-[#5B3E96]" : ""}`}
          >
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>
      </div>

      {/* Summary Metrics Bar (Driven by Real Data) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <div className="surface p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-slate-800">{summary.pending}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Pending Approval</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
            <Clock className="h-4 w-4" />
          </div>
        </div>

        <div className="surface p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-slate-800">{summary.approved}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Approved</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            <CheckCircle className="h-4 w-4" />
          </div>
        </div>

        <div className="surface p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-slate-800">{summary.rejected}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Rejected</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
            <XCircle className="h-4 w-4" />
          </div>
        </div>

        <div className="surface p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-slate-800">{summary.suspended}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Suspended</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
            <Ban className="h-4 w-4" />
          </div>
        </div>

        <div className="surface p-4 rounded-xl border bg-card shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xl font-bold text-slate-800">{summary.total}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Total Users</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-purple-50 flex items-center justify-center text-[#5B3E96]">
            <Users className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Optional Filters Row */}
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
            <Label className="font-semibold text-slate-700">Subscription Plan</Label>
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
            <Input type="date" value={filterDateFrom} onChange={(e) => setFilterDateFrom(e.target.value)} className="h-9 text-xs bg-white" />
          </div>

          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Reg Date To</Label>
            <Input type="date" value={filterDateTo} onChange={(e) => setFilterDateTo(e.target.value)} className="h-9 text-xs bg-white" />
          </div>
        </div>
      )}

      {/* Tabs & Search */}
      <div className="space-y-4">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="bg-slate-100 p-1 rounded-xl flex w-full max-w-md">
            <TabsTrigger value="all" className="flex-1 rounded-lg text-xs font-semibold py-2">
              All Users ({summary.total})
            </TabsTrigger>
            <TabsTrigger value="pending" className="flex-1 rounded-lg text-xs font-semibold py-2">
              Pending Approval ({summary.pending})
            </TabsTrigger>
            <TabsTrigger value="suspended" className="flex-1 rounded-lg text-xs font-semibold py-2">
              Suspended ({summary.suspended})
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="relative max-w-md my-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9 bg-card"
            placeholder="Search by name, email, Adesua ID, level, or school..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        {/* User Card Listing */}
        {filteredUsers.length === 0 ? (
          <EmptyState
            title="No registered learners found"
            description="No user records match your search criteria or active tab."
          />
        ) : (
          <div className="space-y-4">
            {filteredUsers.map((u) => {
              const isPending = u.status === "pending" || u.status === "info_requested";
              const isApproved = u.status === "approved";
              const isRejected = u.status === "rejected";
              const isSuspended = u.status === "suspended";

              return (
                <div
                  key={u.id}
                  className="surface border bg-card rounded-2xl p-5 shadow-xs transition-all hover:shadow-md space-y-4"
                >
                  {/* Card Main Layout */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* LEFT / MAIN AREA */}
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900">{u.name}</h3>
                        {renderStatusBadge(u.status)}
                      </div>

                      <p className="text-xs text-muted-foreground flex items-center gap-2 flex-wrap">
                        <span>{u.level || "Learner"}</span>
                        <span>•</span>
                        <span className="font-mono text-slate-700">{u.adesuaId || u.email}</span>
                        {u.institution && (
                          <>
                            <span>•</span>
                            <span className="text-slate-700">{u.institution}</span>
                          </>
                        )}
                      </p>

                      <p className="text-[11px] text-muted-foreground">
                        Registered {u.createdAt ? new Date(u.createdAt).toLocaleString() : "Recently"}
                      </p>

                      {/* View Document Action Link */}
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setDocUser(u)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B3E96] hover:underline cursor-pointer"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          View Document
                          {u.documents && u.documents.length > 0 && (
                            <span className="ml-1 text-[10px] bg-purple-100 text-[#5B3E96] px-1.5 py-0.2 rounded-full font-bold">
                              {u.documents.length}
                            </span>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* RIGHT / ACTIONS & MESSAGE AREA */}
                    <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 lg:w-auto">
                      {/* Message Input Box & Send Button */}
                      <div className="flex items-center gap-2 flex-1 sm:w-72 lg:w-80">
                        <Input
                          placeholder="Message to learner..."
                          value={messages[u.id] || ""}
                          onChange={(e) =>
                            setMessages((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                          className="h-9 text-xs bg-slate-50/80 border-slate-200"
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={sendingMap[u.id]}
                          onClick={() => handleSendMessage(u)}
                          className="h-9 text-xs font-semibold gap-1 shrink-0"
                        >
                          <Send className="h-3 w-3" /> Send
                        </Button>
                      </div>

                      {/* Action Buttons: Reject & Approve (or Suspend / Restore) */}
                      <div className="flex items-center gap-2 shrink-0">
                        {isPending && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleReject(u)}
                              className="h-9 text-xs font-bold border-rose-200 text-rose-700 hover:bg-rose-50"
                            >
                              <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleApprove(u)}
                              className="h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                            >
                              <Check className="h-3.5 w-3.5 mr-1" /> Approve
                            </Button>
                          </>
                        )}

                        {isApproved && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={async () => {
                              await userService.suspendUser(u.id, "Suspended by admin.");
                              toast.warning(`Account for ${u.name} suspended.`);
                            }}
                            className="h-9 text-xs font-bold text-slate-700 hover:bg-slate-100"
                          >
                            <Ban className="h-3.5 w-3.5 mr-1" /> Suspend
                          </Button>
                        )}

                        {isSuspended && (
                          <Button
                            size="sm"
                            onClick={() => handleApprove(u)}
                            className="h-9 text-xs font-bold bg-[#5B3E96] hover:bg-[#4a327d] text-white"
                          >
                            Restore Account
                          </Button>
                        )}

                        {isRejected && (
                          <Button
                            size="sm"
                            onClick={() => handleApprove(u)}
                            className="h-9 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            Re-approve
                          </Button>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveUser(u)}
                          className="h-9 text-xs text-muted-foreground"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> View Profile
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* DOCUMENT VIEWER DIALOG */}
      <Dialog open={!!docUser} onOpenChange={() => setDocUser(null)}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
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
                  {docUser.documents.map((doc: any, i: number) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-bold text-slate-800 truncate">{doc.name || `Document #${i + 1}`}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {doc.uploadedAt ? `Uploaded ${new Date(doc.uploadedAt).toLocaleString()}` : "Submitted during registration"}
                        </p>
                      </div>
                      <Button size="sm" variant="outline" className="text-xs text-[#5B3E96] font-semibold shrink-0" asChild>
                        <a href={doc.dataUrl || doc.url || "#"} target="_blank" rel="noopener noreferrer" download={doc.name || "document"}>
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
                      {docUser.name} registered without attaching an ID or verification document.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* FULL LEARNER PROFILE DIALOG */}
      <Dialog open={!!activeUser} onOpenChange={() => setActiveUser(null)}>
        <DialogContent className="max-w-lg text-xs">
          <DialogHeader className="border-b pb-3">
            <DialogTitle className="font-serif text-lg font-bold text-[#0F172A]">
              Learner Profile & Registration Dossier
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
                toast.success(`${activeUser.name}'s application approved and activated!`);
                setApproveConfirmOpen(false);
                setActiveUser(null);
              } catch (err: any) {
                toast.error(err?.message || "Failed to approve user.");
              }
            }}>Approve User</Button>
          </div>
        </DialogContent>
      </Dialog>

          {activeUser && (
            <div className="space-y-4 pt-2 text-slate-700">
              <div className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border">
                <div className="w-10 h-10 rounded-full bg-[#5B3E96] text-white flex items-center justify-center font-bold text-base uppercase">
                  {activeUser.name?.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-slate-900">{activeUser.name}</h4>
                  <p className="text-muted-foreground text-[10px]">{activeUser.email}</p>
                </div>
                <div className="ml-auto">
                  {renderStatusBadge(activeUser.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 border rounded-xl bg-card">
                <div>
                  <span className="text-muted-foreground block text-[10px]">Adesua ID</span>
                  <span className="font-mono font-bold text-slate-800">{activeUser.adesuaId || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Academic Level</span>
                  <span className="font-bold text-slate-800">{activeUser.level || "—"}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground block text-[10px]">School / Institution</span>
                  <span className="font-semibold text-slate-800">{activeUser.institution || "—"}</span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Registration Date</span>
                  <span className="font-semibold text-slate-800">
                    {activeUser.createdAt ? new Date(activeUser.createdAt).toLocaleDateString() : "—"}
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block text-[10px]">Subscription Plan</span>
                  <span className="font-bold text-[#5B3E96] uppercase">{activeUser.plan || "Free"}</span>
                </div>
              </div>

              {activeUser.notes && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">
                  <p className="font-bold text-[11px]">Administrator Notes / Instructions:</p>
                  <p className="mt-0.5 italic">{activeUser.notes}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
