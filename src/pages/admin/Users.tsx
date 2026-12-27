import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { LearnerThread } from "@/components/admin/LearnerThread";
import type { User } from "@/lib/types";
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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { isUserOnline } from "@/lib/types";
import { supabase } from "@/integrations/supabase/client";

export default function AdminUsers() {
  const rawUsers = useApp((s) => s.users);
  const users = useMemo(
    () => (Array.isArray(rawUsers) ? rawUsers : []).filter((u) => u.accountType !== "admin" && u.accountType !== "institution"),
    [rawUsers],
  );
  const setStatus = useApp((s) => s.setUserStatus);
  const deleteUser = useApp((s) => s.deleteUser);
  const sendMessage = useApp((s) => s.sendMessage);
  const refreshAdmin = useApp((s) => s.refreshAdmin);
  const [queueState, setQueueState] = useState<"loading" | "ready" | "unavailable">("loading");
  const queueLoadRef = useRef<Promise<boolean> | null>(null);
  const queuedReloadRef = useRef(false);
  const mountedRef = useRef(false);
  const refreshTimerRef = useRef<number | null>(null);

  // Coalesce simultaneous initial/auth/realtime refreshes. If an event arrives
  // while a request is running, schedule one follow-up rather than starting a
  // second request that competes to replace the visible queue.
  const loadQueue = useCallback(async () => {
    if (queueLoadRef.current) {
      queuedReloadRef.current = true;
      return queueLoadRef.current;
    }

    // A background reload keeps the visible list in place instead of
    // flipping the page back to its loading state.
    setQueueState((state) => (state === "ready" ? state : "loading"));
    const request = (async () => {
      try {
        await refreshAdmin();
        setQueueState("ready");
        return true;
      } catch {
        // A failed background reload must not hide a list that already loaded.
        setQueueState((state) => (state === "ready" ? state : "unavailable"));
        return false;
      }
    })();
    queueLoadRef.current = request;

    try {
      return await request;
    } finally {
      if (queueLoadRef.current === request) queueLoadRef.current = null;
      if (queuedReloadRef.current && mountedRef.current) {
        queuedReloadRef.current = false;
        window.setTimeout(() => {
          if (mountedRef.current) void loadQueue();
        }, 150);
      }
    }
  }, [refreshAdmin]);

  // Supabase auth and realtime can emit several events for one logical action.
  // Debounce those signals into a single queue refresh.
  const scheduleQueueRefresh = useCallback(() => {
    if (refreshTimerRef.current !== null) {
      window.clearTimeout(refreshTimerRef.current);
    }
    refreshTimerRef.current = window.setTimeout(() => {
      refreshTimerRef.current = null;
      void loadQueue();
    }, 180);
  }, [loadQueue]);

  useEffect(() => {
    mountedRef.current = true;
    void loadQueue();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // Token renewals and the initial event are not a change of access; reloading
      // on them made the page refresh repeatedly.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") scheduleQueueRefresh();
    });

    const onLocalEvent = () => scheduleQueueRefresh();
    window.addEventListener("adesua:user-registered", onLocalEvent);
    window.addEventListener("adesua:admin-session", onLocalEvent);

    const channel = supabase
      .channel("admin-user-approval-queue")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "profiles" },
        scheduleQueueRefresh,
      )
      .subscribe();

    return () => {
      mountedRef.current = false;
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current);
        refreshTimerRef.current = null;
      }
      window.removeEventListener("adesua:user-registered", onLocalEvent);
        window.removeEventListener("adesua:admin-session", onLocalEvent);
      subscription.unsubscribe();
      void supabase.removeChannel(channel);
    };
  }, [loadQueue, scheduleQueueRefresh]);

  const [q, setQ] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [sendingMap, setSendingMap] = useState<Record<string, boolean>>({});
  const [busyMap, setBusyMap] = useState<Record<string, boolean>>({});
  const [pendingDelete, setPendingDelete] = useState<User | null>(null);

  // The preview/iframe environment can block window.confirm, which made the
  // Remove button look dead. Confirmation now happens in-app.
  const handleDeleteUser = async (u: User) => {
    setPendingDelete(null);
    setBusy(u.id, true);
    try {
      await deleteUser(u.id);
      toast.success(`Learner ${u.name} removed.`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove user record.");
    } finally {
      setBusy(u.id, false);
    }
  };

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
    if (await loadQueue()) {
      toast.success("User records successfully updated.");
    } else {
      toast.error("Unable to refresh learner records. Please try again.");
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
              {isUserOnline(u) && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Live Now
                </span>
              )}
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
            <LearnerThread userId={u.id} />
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

              <Button
                variant="ghost"
                disabled={busy}
                onClick={() => setPendingDelete(u)}
                className="h-11 rounded-xl text-sm text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4 mr-1.5" /> Remove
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

      {queueState !== "ready" && (
        <div role="status" className="surface mb-6 rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
          {queueState === "loading"
            ? "Loading the registration queue…"
            : "The registration queue is unavailable in this session. This does not mean registrations were removed. Any previously loaded records remain below."}
        </div>
      )}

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
              <p className="text-xl font-bold text-slate-800">{queueState !== "ready" && users.length === 0 ? "—" : m.v}</p>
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

      {filteredUsers.length === 0 && queueState !== "ready" ? null : filteredUsers.length === 0 ? (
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
          {activeUser && (
            <div className="space-y-4 pt-3">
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

              <div className="flex gap-2.5 pt-1">
                <Button variant="outline" className="flex-1 font-semibold" onClick={() => setActiveUser(null)}>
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
          )}
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!pendingDelete} onOpenChange={(o) => !o && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {pendingDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes their account and record. They will no longer be able to sign in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-rose-600 hover:bg-rose-700 text-white"
              onClick={() => pendingDelete && handleDeleteUser(pendingDelete)}
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminLayout>
  );
}
