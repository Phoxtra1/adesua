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
  Search, Eye, RefreshCw, Filter, Clock, CheckCircle, XCircle, AlertCircle, Ban, AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { userService } from "@/services/userService";

export default function AdminUsers() {
  const rawUsers = useApp((s) => s.users);
  const users = useMemo(() => rawUsers.filter((u) => u.accountType !== "admin"), [rawUsers]);
  const setStatus = useApp((s) => s.setUserStatus);
  const requestInfo = useApp((s) => s.requestInfo);
  const deleteUser = useApp((s) => s.deleteUser);

  // States
  const [q, setQ] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // Filters
  const [filterVerification, setFilterVerification] = useState<string>("all");
  const [filterAccount, setFilterAccount] = useState<string>("all");
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [filterSubscription, setFilterSubscription] = useState<string>("all");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  // Modals / Selection states
  const [activeUser, setActiveUser] = useState<any>(null);
  const [reqModalOpen, setReqModalOpen] = useState(false);
  const [reqMessage, setReqMessage] = useState("");
  const [reqDocumentsList, setReqDocumentsList] = useState<string[]>(["Learner ID"]);
  const [newDocReq, setNewDocReq] = useState("");

  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspensionReason, setSuspensionReason] = useState("");
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Summary counts
  const summary = useMemo(() => {
    return {
      pending: users.filter((u) => u.status === "pending").length,
      infoRequested: users.filter((u) => u.status === "info_requested").length,
      approved: users.filter((u) => u.status === "approved").length,
      rejected: users.filter((u) => u.status === "rejected").length,
      suspended: users.filter((u) => u.status === "suspended").length,
      total: users.length
    };
  }, [users]);

  // Handle manual Refresh
  const handleRefresh = async () => {
    try {
      await useApp.getState().refresh();
      toast.success("User records successfully updated.");
    } catch {
      toast.error("Failed to reload users.");
    }
  };

  // Row-level action handlers
  const handleRowApprove = async (u: any) => {
    try {
      await userService.approveUser(u.id);
      toast.success(`${u.name}'s application approved and activated!`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to approve user.");
    }
  };

  const handleRowRequestInfo = (u: any) => {
    setActiveUser(u);
    setReqMessage("");
    setReqModalOpen(true);
  };

  // Helper to add dynamic document checklist item
  const handleAddDocReq = () => {
    if (!newDocReq.trim()) return;
    if (reqDocumentsList.includes(newDocReq.trim())) {
      toast.error("Requirement already added.");
      return;
    }
    setReqDocumentsList([...reqDocumentsList, newDocReq.trim()]);
    setNewDocReq("");
  };

  const handleRemoveDocReq = (doc: string) => {
    setReqDocumentsList(reqDocumentsList.filter((d) => d !== doc));
  };

  // Status mappings
  const tabFilterMap: Record<string, (u: any) => boolean> = {
    all: () => true,
    pending: (u) => u.status === "pending",
    approved: (u) => u.status === "approved",
    rejected: (u) => u.status === "rejected",
    request_info: (u) => u.status === "info_requested",
    info_received: (u) => u.status === "pending" && u.documents && u.documents.length > 0,
    suspended: (u) => u.status === "suspended",
  };

  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      // 1. Tab filter
      if (!tabFilterMap[activeTab](u)) return false;

      // 2. Search query (Name, Email, ID, School, Institution)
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

      // 3. Multi filters
      if (filterVerification !== "all" && u.status !== filterVerification) return false;
      if (filterAccount !== "all") {
        if (filterAccount === "active" && u.status === "suspended") return false;
        if (filterAccount === "suspended" && u.status !== "suspended") return false;
      }
      if (filterLevel !== "all" && u.level !== filterLevel) return false;
      if (filterSubscription !== "all" && u.plan !== filterSubscription) return false;

      // Date Filters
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
  }, [users, activeTab, q, filterVerification, filterAccount, filterLevel, filterSubscription, filterDateFrom, filterDateTo]);

  return (
    <AdminLayout activeKey="users">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-2xl font-semibold text-[#0F172A]">User Management</h1>
          <p className="text-sm text-muted-foreground mt-1">Review learner applications, verify credentials, and dispatch feedback</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleRefresh} className="h-9 gap-1.5 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </Button>
          <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className={`h-9 gap-1.5 text-xs ${showFilters ? "bg-slate-100 text-[#5B3E96] border-[#5B3E96]" : ""}`}>
            <Filter className="h-3.5 w-3.5" /> Filters
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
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
            <p className="text-xl font-bold text-slate-800">{summary.infoRequested}</p>
            <p className="text-[11px] text-muted-foreground font-medium mt-0.5">Info Requested</p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
            <AlertCircle className="h-4 w-4" />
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
      </div>

      {/* Filtering Section */}
      {showFilters && (
        <div className="mb-6 p-4 rounded-xl border bg-slate-50/60 grid gap-4 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 text-xs">
          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Verification</Label>
            <select value={filterVerification} onChange={(e) => setFilterVerification(e.target.value)} className="w-full h-9 px-2 border rounded-md bg-white">
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="info_requested">Info Requested</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Account Status</Label>
            <select value={filterAccount} onChange={(e) => setFilterAccount(e.target.value)} className="w-full h-9 px-2 border rounded-md bg-white">
              <option value="all">All Accounts</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Level</Label>
            <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="w-full h-9 px-2 border rounded-md bg-white">
              <option value="all">All Levels</option>
              <option value="JHS">JHS</option>
              <option value="SHS">SHS</option>
              <option value="Tertiary">Tertiary</option>
              <option value="Professional">Professional</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="font-semibold text-slate-700">Subscription Plan</Label>
            <select value={filterSubscription} onChange={(e) => setFilterSubscription(e.target.value)} className="w-full h-9 px-2 border rounded-md bg-white">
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

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-slate-100 p-1 rounded-xl w-full flex overflow-x-auto justify-start h-auto">
          <TabsTrigger value="all" className="rounded-lg text-xs font-semibold py-2">All Users</TabsTrigger>
          <TabsTrigger value="pending" className="rounded-lg text-xs font-semibold py-2">Pending Approval</TabsTrigger>
          <TabsTrigger value="approved" className="rounded-lg text-xs font-semibold py-2">Approved</TabsTrigger>
          <TabsTrigger value="rejected" className="rounded-lg text-xs font-semibold py-2">Rejected</TabsTrigger>
          <TabsTrigger value="request_info" className="rounded-lg text-xs font-semibold py-2">Request Info</TabsTrigger>
          <TabsTrigger value="info_received" className="rounded-lg text-xs font-semibold py-2">Document/Info Received</TabsTrigger>
          <TabsTrigger value="suspended" className="rounded-lg text-xs font-semibold py-2">Suspended</TabsTrigger>
        </TabsList>

        <div className="relative max-w-md my-4">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9 bg-card"
            placeholder="Search by name, email, adesua ID, school or level..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="text-xs text-muted-foreground italic mb-2">
          Displaying {filteredUsers.length} of {users.length} users
        </div>

        {filteredUsers.length === 0 ? (
          <EmptyState title="No registered learners found" description="Adjust filters, search keywords, or active tabs." />
        ) : (
          <>
            {/* Desktop Table view */}
            <div className="hidden md:block border bg-card rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b bg-slate-50 text-muted-foreground font-bold uppercase tracking-wider">
                    <th className="p-4">User</th>
                    <th className="p-4">Adesua ID</th>
                    <th className="p-4">School/Institution</th>
                    <th className="p-4">Level</th>
                    <th className="p-4">Registration Date</th>
                    <th className="p-4">Verification</th>
                    <th className="p-4">Account Status</th>
                    <th className="p-4">Subscription</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u) => (
                    <tr key={u.id} className="border-b hover:bg-slate-50/50 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          {u.photo ? (
                            <img src={u.photo} alt={u.name} className="w-7 h-7 rounded-full object-cover border" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 border uppercase">
                              {u.name?.charAt(0)}
                            </div>
                          )}
                          <div>
                            <p className="font-bold text-slate-800">{u.name}</p>
                            <p className="text-[10px] text-muted-foreground">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-mono font-semibold text-slate-600">{u.adesuaId || "—"}</td>
                      <td className="p-4 text-slate-700 font-medium">{u.institution || "—"}</td>
                      <td className="p-4 font-semibold text-slate-600">{u.level}</td>
                      <td className="p-4 text-muted-foreground">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                      </td>
                      <td className="p-4">
                        <Badge
                          className={
                            u.status === "approved"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-50 uppercase font-bold"
                              : u.status === "pending"
                              ? "bg-amber-50 text-amber-700 border-amber-100 hover:bg-amber-50 uppercase font-bold"
                              : u.status === "info_requested"
                              ? "bg-blue-50 text-blue-700 border-blue-100 hover:bg-blue-50 uppercase font-bold"
                              : "bg-rose-50 text-rose-700 border-rose-100 uppercase font-bold"
                          }
                        >
                          {u.status}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Badge className={u.status === "suspended" ? "bg-slate-200 text-slate-800" : "bg-emerald-50 text-emerald-700"}>
                          {u.status === "suspended" ? "Suspended" : "Active"}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <Badge className="bg-purple-50 text-[#5B3E96] uppercase border-none hover:bg-purple-50">
                          {u.plan}
                        </Badge>
                      </td>
                      <td className="p-4 text-right space-x-1 whitespace-nowrap">
                        {u.status !== "approved" && (
                          <Button
                            size="sm"
                            className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={() => handleRowApprove(u)}
                          >
                            <CheckCircle className="h-3.5 w-3.5 mr-1" /> Approve
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-semibold border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100"
                          onClick={() => handleRowRequestInfo(u)}
                        >
                          <AlertCircle className="h-3.5 w-3.5 mr-1" /> Request Info
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs font-semibold"
                          onClick={() => setActiveUser(u)}
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" /> View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards view */}
            <div className="grid gap-4 md:hidden">
              {filteredUsers.map((u) => (
                <div key={u.id} className="surface border bg-card rounded-xl p-4 shadow-sm space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {u.photo ? (
                        <img src={u.photo} alt={u.name} className="w-8 h-8 rounded-full object-cover border" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-slate-600 border uppercase">
                          {u.name?.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h4 className="font-bold text-slate-800 leading-tight">{u.name}</h4>
                        <p className="text-[10px] text-muted-foreground">{u.email}</p>
                      </div>
                    </div>
                    <Badge className="bg-purple-50 text-[#5B3E96] uppercase">{u.plan}</Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] bg-slate-50 p-2.5 rounded-lg border">
                    <div>
                      <p className="text-muted-foreground">Adesua ID</p>
                      <p className="font-mono font-semibold text-slate-800">{u.adesuaId || "—"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Level</p>
                      <p className="font-semibold text-slate-800">{u.level}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-muted-foreground">School/Institution</p>
                      <p className="font-medium text-slate-800 truncate">{u.institution || "—"}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between pt-1 gap-2">
                    <div className="flex gap-1.5">
                      <Badge className={u.status === "approved" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}>
                        {u.status}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {u.status !== "approved" && (
                        <Button
                          size="sm"
                          className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => handleRowApprove(u)}
                        >
                          <CheckCircle className="h-3.5 w-3.5 mr-1" /> Approve
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 text-xs font-semibold border-blue-200 text-blue-700 bg-blue-50 hover:bg-blue-100"
                        onClick={() => handleRowRequestInfo(u)}
                      >
                        <AlertCircle className="h-3.5 w-3.5 mr-1" /> Request Info
                      </Button>
                      <Button variant="outline" size="sm" className="h-8 text-xs font-semibold" onClick={() => setActiveUser(u)}>
                        <Eye className="h-3.5 w-3.5 mr-1" /> View Profile
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Tabs>

      {/* Detailed learner profiling, review workspace & verification timeline */}
      <Dialog open={!!activeUser && !reqModalOpen && !approveConfirmOpen && !rejectModalOpen && !suspendModalOpen && !deleteConfirmOpen} onOpenChange={() => setActiveUser(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="border-b pb-4 mb-4">
            <DialogTitle className="font-serif text-xl font-bold text-[#0F172A]">Learner Profile & Verification dossier</DialogTitle>
            <DialogDescription className="text-xs">
              Review submitted credentials, activity timelines, subscription access levels, and audit logs.
            </DialogDescription>
          </DialogHeader>

          {activeUser && (
            <div className="space-y-6 text-xs text-slate-700">
              {/* Profile Overview */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50 p-4 rounded-xl border">
                <div className="flex items-center gap-3">
                  {activeUser.photo ? (
                    <img src={activeUser.photo} alt={activeUser.name} className="w-12 h-12 rounded-full object-cover border-2 border-[#5B3E96]" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-[#5B3E96] text-white flex items-center justify-center font-bold text-lg border uppercase shadow-inner">
                      {activeUser.name?.charAt(0)}
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{activeUser.name}</h3>
                    <p className="text-muted-foreground text-[10px]">{activeUser.email}</p>
                    <p className="text-slate-500 text-[10px] mt-0.5">Registered: {activeUser.createdAt ? new Date(activeUser.createdAt).toLocaleDateString() : "—"}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge className="bg-purple-100 text-[#5B3E96] uppercase border-none hover:bg-purple-100 font-bold px-2.5 py-1">
                    {activeUser.plan} plan
                  </Badge>
                  <Badge className={activeUser.status === "approved" ? "bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 border-emerald-100" : "bg-amber-50 text-amber-700 font-bold px-2.5 py-1 border-amber-100"}>
                    {activeUser.status}
                  </Badge>
                </div>
              </div>

              {/* Education and Basic Information */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 p-4 border rounded-xl bg-card">
                  <h4 className="font-bold text-slate-900 text-xs tracking-wider uppercase border-b pb-1">Academic Status</h4>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-muted-foreground block">Level</span>
                      <span className="font-bold text-slate-800">{activeUser.level}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Adesua ID</span>
                      <span className="font-mono font-bold text-[#5B3E96]">{activeUser.adesuaId || "—"}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground block">School/Institution</span>
                      <span className="font-semibold text-slate-800">{activeUser.institution || "—"}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 p-4 border rounded-xl bg-card">
                  <h4 className="font-bold text-slate-900 text-xs tracking-wider uppercase border-b pb-1">Learner Aspirations</h4>
                  <p className="text-slate-600 leading-relaxed text-[11px]">
                    {activeUser.bio || "No biography or goals set yet. Once active, the user can manage interests inside settings."}
                  </p>
                </div>
              </div>

              {/* Verification Area */}
              <div className="space-y-3 border p-4 rounded-xl bg-card">
                <h4 className="font-bold text-slate-900 text-xs tracking-wider uppercase border-b pb-1.5 flex items-center justify-between">
                  <span>Verification Credentials & Documents</span>
                  {activeUser.status === "info_requested" && (
                    <Badge variant="outline" className="text-[10px] text-blue-600 border-blue-200 bg-blue-50 font-bold uppercase tracking-wider">
                      Pending User Resubmission
                    </Badge>
                  )}
                </h4>

                {/* Original instructions message */}
                {activeUser.notes && (
                  <div className="p-3 rounded-lg bg-amber-50/75 border border-amber-100 text-amber-900">
                    <p className="font-bold">Latest Administrator Notes:</p>
                    <p className="mt-0.5 italic">"{activeUser.notes}"</p>
                  </div>
                )}

                {activeUser.rejectionReason && (
                  <div className="p-3 rounded-lg bg-rose-50/75 border border-rose-100 text-rose-900">
                    <p className="font-bold">Rejection Reason:</p>
                    <p className="mt-0.5 italic">"{activeUser.rejectionReason}"</p>
                  </div>
                )}

                {activeUser.documents && activeUser.documents.length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activeUser.documents.map((doc: any, i: number) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-slate-50 border rounded-xl hover:bg-slate-100/50 transition-colors">
                        <div className="min-w-0 pr-2">
                          <p className="font-bold text-slate-800 truncate">{doc.name}</p>
                          <p className="text-[9px] text-muted-foreground mt-0.5">Uploaded {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleString() : "—"}</p>
                        </div>
                        <Button size="sm" variant="outline" className="text-xs text-[#5B3E96] font-semibold h-8 bg-white shrink-0" asChild>
                          <a href={doc.dataUrl || "#"} download={doc.name}>Download</a>
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex items-center gap-2 p-4 bg-amber-50/50 border border-amber-100 rounded-xl text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span className="font-medium text-[11px]">No formal verification credentials uploaded yet by learner.</span>
                  </div>
                )}
              </div>

              {/* Verification History Timeline */}
              <div className="space-y-3 p-4 border rounded-xl bg-card">
                <h4 className="font-bold text-slate-900 text-xs tracking-wider uppercase border-b pb-1.5">Verification & Status History</h4>
                <div className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-[1px] before:bg-slate-200">
                  {/* Register initial step */}
                  <div className="flex items-start gap-3 relative">
                    <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white flex items-center justify-center shrink-0 shadow-xs z-10 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-800">User account registered</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5">
                        {activeUser.createdAt ? new Date(activeUser.createdAt).toLocaleString() : "—"}
                      </p>
                    </div>
                  </div>

                  {/* Dynamic History elements */}
                  {activeUser.verificationHistory && activeUser.verificationHistory.map((item: any, idx: number) => (
                    <div key={idx} className="flex items-start gap-3 relative">
                      <div className="w-4 h-4 rounded-full bg-[#5B3E96] border-2 border-white flex items-center justify-center shrink-0 shadow-xs z-10 mt-0.5" />
                      <div>
                        <p className="font-bold text-slate-800">{item.action}</p>
                        {item.note && <p className="text-slate-600 mt-0.5 italic">"{item.note}"</p>}
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {item.at ? new Date(item.at).toLocaleString() : "—"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Profile Operations Action Workspace */}
              <div className="border-t pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {activeUser.status !== "approved" && (
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold animate-pulse" onClick={() => setApproveConfirmOpen(true)}>
                    Approve Account
                  </Button>
                )}
                {activeUser.status !== "rejected" && (
                  <Button className="bg-rose-600 hover:bg-rose-700 text-white font-bold" onClick={() => setRejectModalOpen(true)}>
                    Reject Application
                  </Button>
                )}
                <Button variant="outline" className="text-blue-600 font-semibold border-blue-200 bg-blue-50 hover:bg-blue-100" onClick={() => { setReqMessage(""); setReqModalOpen(true); }}>
                  Request Information
                </Button>
                {activeUser.status !== "suspended" ? (
                  <Button variant="outline" className="text-slate-600 font-semibold hover:bg-slate-100" onClick={() => setSuspendModalOpen(true)}>
                    Suspend User
                  </Button>
                ) : (
                  <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold" onClick={async () => { await setStatus(activeUser.id, "approved"); setActiveUser(null); toast.success("Learner restored to active status"); }}>
                    Restore Account
                  </Button>
                )}
                <Button variant="destructive" className="font-bold" onClick={() => setDeleteConfirmOpen(true)}>
                  Delete Account
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* 1. APPROVAL CONFIRMATION MODAL */}
      <Dialog open={approveConfirmOpen} onOpenChange={setApproveConfirmOpen}>
        <DialogContent className="max-w-sm text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Approve this user account?</DialogTitle>
            <DialogDescription className="text-xs">
              Confirming will transition this user account's verification status to Approved and open full learning workspace access.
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

      {/* 2. REJECTION DIALOG */}
      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Reject User Application</DialogTitle>
            <DialogDescription className="text-xs">
              Provide a clear, detailed explanation on why the learner profile or submitted documents were rejected.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="font-bold">Reason for Rejection *</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Scanned copy of Identification card is blurred and unreadable. Please upload a clear photo."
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
                await setStatus(activeUser.id, "rejected", rejectionReason);
                toast.error(`Application for ${activeUser.name} has been rejected.`);
                setRejectModalOpen(false);
                setActiveUser(null);
                setRejectionReason("");
              }}>Reject User</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* 3. SUSPEND USER DIALOG */}
      <Dialog open={suspendModalOpen} onOpenChange={setSuspendModalOpen}>
        <DialogContent className="max-w-md text-xs">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold">Suspend Learner Account</DialogTitle>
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
                await setStatus(activeUser.id, "suspended", suspensionReason || undefined);
                toast.warning(`Account for ${activeUser.name} has been suspended.`);
                setSuspendModalOpen(false);
                setActiveUser(null);
                setSuspensionReason("");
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
              toast.success(`Learner profile for ${activeUser.name} has been permanently deleted.`);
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
              Inform the learner exactly what credentials, certificates, or letters are missing to secure approval.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-3">
            <div className="space-y-1.5">
              <Label className="font-bold">Message Directive *</Label>
              <Textarea
                value={reqMessage}
                onChange={(e) => setReqMessage(e.target.value)}
                placeholder="e.g. Please upload your scanned identification or training enrollment letter to complete registration."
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

              {reqDocumentsList.length === 0 ? (
                <p className="text-[10px] text-muted-foreground italic">No specific document categories listed. General instructions apply.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {reqDocumentsList.map((doc) => (
                    <Badge key={doc} className="bg-slate-200 text-slate-800 border hover:bg-slate-200 flex items-center gap-1 font-semibold text-[10px]">
                      <span>{doc}</span>
                      <button type="button" onClick={() => handleRemoveDocReq(doc)} className="text-rose-600 hover:text-rose-950 font-bold ml-0.5">×</button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="flex gap-2.5">
              <Button variant="outline" className="flex-1 font-semibold" onClick={() => setReqModalOpen(false)}>Cancel</Button>
              <Button className="flex-1 action-bg font-bold" onClick={async () => {
                if (!activeUser) return;
                if (!reqMessage.trim()) {
                  toast.error("Please enter a message directive first.");
                  return;
                }
                const fullMessage = reqDocumentsList.length
                  ? `${reqMessage.trim()}\n\nRequested documents: ${reqDocumentsList.join(", ")}`
                  : reqMessage.trim();
                try {
                  await requestInfo(activeUser.id, fullMessage);
                  useApp.setState((s) => ({
                    users: s.users.map((u) => u.id === activeUser.id ? { ...u, requiredDocuments: reqDocumentsList } : u)
                  }));
                  toast.success(`Information request dispatched to ${activeUser.name}`);
                  setReqModalOpen(false);
                  setActiveUser(null);
                } catch (err: any) {
                  toast.error(err?.message || "Could not send the request.");
                }
              }}>Send Request</Button>
            </div>

          </div>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
