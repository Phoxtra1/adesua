import { useNavigate, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { useApp } from "@/lib/store";
import { isAccountApproved } from "@/lib/accountApproval";
import { appwrite, Query } from "@/lib/appwrite";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { MessageDialog, MessageList } from "@/components/site/MessageCenter";
import type { Notification } from "@/lib/types";
import { Clock, FileUp, LogOut, ShieldCheck, AlertCircle, Bell, MessageSquare, UserCheck } from "lucide-react";
import { toast } from "sonner";

export default function Pending() {
  const navigate = useNavigate();
  const ready = useApp((s) => s.ready);
  const currentUserId = useApp((s) => s.currentUserId);
  const user = useApp((s) => s.users.find((u) => u.id === currentUserId));
  const notifications = useApp((s) => s.notifications);
  const respond = useApp((s) => s.respondToRequest);
  const markRead = useApp((s) => s.markRead);
  const signOut = useApp((s) => s.signOut);
  const [message, setMessage] = useState("");
  const [docs, setDocs] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [active, setActive] = useState<Notification | null>(null);
  const [graceOver, setGraceOver] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [, setApprovedTick] = useState(0);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setGraceOver(true), 4000);
    return () => window.clearTimeout(t);
  }, []);

  // Live approval watcher: while the learner waits on this page, poll the
  // profile record every 2.5s and listen for live realtime updates so an admin
  // approval redirects to the dashboard instantly without needing a manual refresh.
  useEffect(() => {
    if (!currentUserId) return;
    let cancelled = false;

    const handleApproved = (adesuaId?: string) => {
      try {
        localStorage.setItem(`adesua_approved_user_${currentUserId}`, "true");
        if (adesuaId) {
          localStorage.setItem(`adesua_approved_user_${adesuaId}`, "true");
        }
      } catch { /* ignore */ }
      setLiveStatus("approved");
      toast.success("Your account has been approved! Opening your dashboard...");
      setApprovedTick((n) => n + 1);
      setTimeout(() => {
        navigate("/dashboard", { replace: true });
      }, 400);
    };

    const checkStatus = async () => {
      // 1. Check local store & localStorage flags for instant reactivity
      const stUser = useApp.getState().users.find((u) => u.id === currentUserId || (currentUserId && u.adesuaId === currentUserId));
      const isApprovedInStore = stUser?.status === "approved" ||
        localStorage.getItem(`adesua_approved_user_${currentUserId}`) === "true" ||
        (stUser?.adesuaId && localStorage.getItem(`adesua_approved_user_${stUser.adesuaId}`) === "true");

      if (isApprovedInStore) {
        handleApproved(stUser?.adesuaId);
        return;
      }

      if (document.visibilityState !== 'visible' || !navigator.onLine) return;

      try {
        const doc: any = await appwrite.getDocument("profiles", currentUserId);
        if (cancelled || !doc) return;
        setLiveStatus(doc.status ?? null);

        // Keep the store's copy of this learner in step with the server
        useApp.setState((st) => ({
          users: st.users.some((u) => u.id === currentUserId)
            ? st.users.map((u) => (u.id === currentUserId && u.status !== doc.status ? { ...u, status: doc.status } : u))
            : st.users,
        }));

        // Pull the latest admin messages
        try {
          const res: any = await appwrite.listDocuments("notifications", [
            Query.equal("user_id", currentUserId), Query.orderDesc("$createdAt"), Query.limit(50),
          ]);
          if (!cancelled && !res?.error && res?.documents) {
            const mine = res.documents.map((r: any) => ({
              id: r.$id,
              audience: r.user_id,
              kind: r.kind,
              title: r.title,
              body: r.body ?? "",
              createdAt: r.$createdAt || r.created_at,
              read: !!r.read,
              needsResponse: !!r.needs_response,
              response: r.response_json ? (() => { try { return JSON.parse(r.response_json); } catch { return undefined; } })() : undefined,
              fromUserId: r.from_user_id ?? undefined,
            })) as Notification[];
            useApp.setState((st) => ({
              notifications: [...mine, ...st.notifications.filter((n) => n.audience !== currentUserId)],
            }));
            localStorage.setItem(`adesua-inbox:${currentUserId}`, JSON.stringify(mine));
          }
        } catch { /* keep current notifications */ }

        if (doc.status !== "approved") {
          try { localStorage.removeItem(`adesua_approved_user_${currentUserId}`); } catch { /* ignore */ }
          return;
        }

        if (doc.status === "approved") {
          handleApproved(doc.adesua_id);
        }
      } catch { /* preserve snapshot while server unreachable */ }
    };

    void checkStatus();
    const interval = window.setInterval(() => void checkStatus(), 2500);

    const onEvent = () => void checkStatus();
    window.addEventListener("adesua:approval", onEvent);
    window.addEventListener("adesua:status-change", onEvent);
    window.addEventListener("storage", onEvent);

    const channel = supabase
      .channel(`pending-user-${currentUserId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${currentUserId}` },
        () => { void checkStatus(); },
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("adesua:approval", onEvent);
      window.removeEventListener("adesua:status-change", onEvent);
      window.removeEventListener("storage", onEvent);
      void supabase.removeChannel(channel);
    };
  }, [currentUserId, navigate]);

  // 0. Signing out
  if (leaving) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Signing out..." />
      </div>
    );
  }

  // 1. Loading state guard while initial session & profiles load
  if (!ready) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Verifying account status..." />
      </div>
    );
  }

  // 2. Not logged in guard
  if (!user && !currentUserId) {
    if (!graceOver) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#FAF6F0]">
          <PlatformLoader size={60} label="Verifying account status..." />
        </div>
      );
    }
    return <Navigate to="/" replace />;
  }

  // 3. If user is approved, redirect to dashboard or admin
  const isLocallyApproved = isAccountApproved(liveStatus) ||
    (currentUserId && localStorage.getItem(`adesua_approved_user_${currentUserId}`) === "true");

  if (isLocallyApproved) {
    return <Navigate to={user?.accountType === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const learnerNotifications = notifications
    .filter((n) => n.audience === user?.id || n.audience === currentUserId || n.audience === "all")
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  const latestNotification = learnerNotifications[0];
  const request = learnerNotifications.find(
    (n) => n.audience !== "all" && n.needsResponse,
  );

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    setDocs((d) => [...d, ...Array.from(files)]);
  };

  const handleSendResponse = async () => {
    if (!request) return;
    if (!message.trim() && docs.length === 0) {
      toast.error("Please enter a response message or attach supporting documents.");
      return;
    }
    setSubmitting(true);
    try {
      await respond(request.id, message, docs);
      toast.success("Response sent to the review team.");
      setMessage("");
      setDocs([]);
    } catch {
      toast.error("Failed to send response. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusContent = () => {
    if (!user) {
      return {
        title: "Account Status",
        description: "Reviewing your account details...",
        badge: "Under Review",
        badgeVariant: "secondary" as const,
        icon: Clock,
        iconBg: "bg-amber-500/20 text-[#E87A24]",
      };
    }

    if (user.status === "info_requested") {
      return {
        title: "Information Requested",
        description: "The administrator requires additional verification details before activating your account. Please review the message below and reply.",
        badge: "Action Required",
        badgeVariant: "destructive" as const,
        icon: AlertCircle,
        iconBg: "bg-amber-500/20 text-[#E87A24]",
      };
    }

    if (user.status === "rejected") {
      return {
        title: "Application Not Approved",
        description: "An administrator reviewed your application and could not approve it at this time. You may provide updated information below for reconsideration.",
        badge: "Not Approved",
        badgeVariant: "destructive" as const,
        icon: AlertCircle,
        iconBg: "bg-rose-500/10 text-rose-600",
      };
    }

    return {
      title: "Your Account is Awaiting Approval",
      description: "An administrator is reviewing your registration details. Your account will automatically activate as soon as an admin approves your request.",
      badge: "Pending Approval",
      badgeVariant: "secondary" as const,
      icon: Clock,
      iconBg: "bg-amber-500/20 text-[#E87A24]",
    };
  };

  const statusContent = getStatusContent();
  const IconComponent = statusContent.icon;

  return (
    <div className="soft-bg flex min-h-screen flex-col bg-[#FAF6F0] text-slate-900">
      <header className="flex items-center justify-between px-6 py-5 border-b border-amber-900/5">
        <Logo />
        <Button
          variant="ghost"
          className="text-slate-700 hover:text-slate-950 hover:bg-slate-200/50"
          disabled={leaving}
          onClick={async () => {
            setLeaving(true);
            try {
              await signOut();
            } finally {
              navigate("/", { replace: true });
            }
          }}
        >
          <LogOut className="mr-2 h-4 w-4" /> Sign out
        </Button>
      </header>

      <main className="mx-auto w-full max-w-xl flex-1 px-6 py-12">
        <div className="surface rise-in p-8 rounded-2xl bg-white border border-slate-200/80 shadow-md">
          <div className="flex items-center justify-between mb-5">
            <div className={`flex h-12 w-12 items-center justify-center rounded-full ${statusContent.iconBg}`}>
              <IconComponent className="h-6 w-6" />
            </div>
            <Badge variant={statusContent.badgeVariant} className="px-3 py-1 text-xs font-semibold">
              {statusContent.badge}
            </Badge>
          </div>

          <h1 className="display text-2xl font-bold font-serif text-slate-900">
            {statusContent.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            {statusContent.description}
          </p>

          {user && (
            <div className="mt-6 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4">
              <div className="border-b border-slate-200/60 pb-3 mb-3 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Applicant Name</span>
                  <p className="text-base font-bold text-slate-900 mt-0.5">{user.name}</p>
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-800 bg-amber-100/70 px-2.5 py-1 rounded-full border border-amber-200">
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>Awaiting Admin Approval</span>
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Adesua ID</dt>
                  <dd className="font-mono font-bold text-slate-900 mt-0.5">{user.adesuaId}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Recovery Code</dt>
                  <dd className="font-mono font-bold text-amber-700 mt-0.5">{user.recoveryCode}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Institution</dt>
                  <dd className="font-medium text-slate-800 mt-0.5">{user.institution || "Not specified"}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Education Level</dt>
                  <dd className="font-medium text-slate-800 mt-0.5">{user.level || "General"}</dd>
                </div>
              </dl>
            </div>
          )}

          <section aria-live="polite" className="mt-6">
            <div className="mb-2 flex items-center gap-2">
              <Bell className="h-4 w-4 text-slate-700" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Messages from the review team
              </h2>
            </div>
            <MessageList
              items={learnerNotifications}
              empty="No messages yet. You will see administrator requests here."
              onOpen={(n) => {
                setActive(n);
                if (!n.read) void markRead(n.id);
              }}
            />
            {learnerNotifications.filter((n: any) => n.response?.message || n.response?.docs?.length).map((n: any) => (
              <div key={n.id + "-reply"} className="mt-2 rounded-lg border bg-white p-3 text-xs text-slate-800">
                <p className="text-[10px] font-semibold text-slate-500">
                  Your reply · {n.response.at ? new Date(n.response.at).toLocaleString() : ""}
                  {n.response.docs?.length ? ` · ${n.response.docs.length} document(s)` : ""}
                </p>
                <p className="whitespace-pre-wrap">{n.response.message || "Documents submitted"}</p>
              </div>
            ))}
            <MessageDialog notification={active} onOpenChange={(o) => !o && setActive(null)} />
          </section>

          {/* Active Verification Request Box */}
          {request && user && (
            <div className="mt-6 space-y-4 rounded-xl border border-amber-500/40 bg-amber-50/50 p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                  <ShieldCheck className="h-4 w-4 text-[#E87A24] animate-pulse" />
                  <span>Verification Request Details</span>
                </div>
                <span className="text-[11px] text-amber-700">
                  {new Date(request.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="bg-white border border-amber-200/80 rounded-lg p-3 space-y-1 text-slate-700 shadow-sm">
                <p className="text-xs font-bold text-slate-800">Administrator Message:</p>
                <p className="text-xs text-slate-600 leading-relaxed italic">"{request.body}"</p>
              </div>

              {/* Checklist items dynamic representation */}
              {user.requiredDocuments && user.requiredDocuments.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Requested Documents Checklist:</p>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {user.requiredDocuments.map((doc) => (
                      <div key={doc} className="flex items-center gap-2 bg-white border px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700">
                        <div className="w-1.5 h-1.5 rounded-full bg-[#E87A24]" />
                        <span>{doc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tracker status preview */}
              <div className="border-t border-amber-200/60 pt-3 space-y-2">
                <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Verification Flow State Tracker:</p>

                <div className="grid grid-cols-4 gap-1 text-[9px] font-bold text-center uppercase tracking-wider">
                  <div className={`p-2 rounded-lg border ${user.status === "info_requested" ? "bg-[#5B3E96] text-white border-[#5B3E96]" : "bg-white text-slate-400"}`}>
                    Info Requested
                  </div>
                  <div className={`p-2 rounded-lg border ${!request.needsResponse && user.status === "pending" && user.documents.length > 0 ? "bg-[#E87A24] text-white border-[#E87A24]" : "bg-white text-slate-400"}`}>
                    Submitted
                  </div>
                  <div className={`p-2 rounded-lg border ${user.status === "pending" ? "bg-amber-500 text-white border-amber-500" : "bg-white text-slate-400"}`}>
                    Under Review
                  </div>
                  <div className={`p-2 rounded-lg border ${(user.status as string) === "approved" ? "bg-emerald-600 text-white border-emerald-600" : user.status === "rejected" ? "bg-rose-600 text-white border-rose-600" : "bg-white text-slate-400"}`}>
                    Approved/Rejected
                  </div>
                </div>

                <div className="text-[10px] text-muted-foreground italic text-center">
                  {user.status === "info_requested" && "Status: Please upload files to respond to our request."}
                  {user.status === "pending" && "Status: Under review. Your documents are being checked by an administrator."}
                  {user.status === "rejected" && "Status: Rejected. Please check administrator notes."}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 block">Provide Response Message *</label>
                <Textarea
                  placeholder="Tell the administration team about the uploaded credentials..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="bg-white min-h-[80px] border-slate-300 focus:border-[#E87A24]"
                />
              </div>

              {/* Drag and Drop file upload */}
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-slate-800">Attach Document Scans (PDF, JPG, PNG)</p>
                <div
                  className="border border-dashed border-slate-300 rounded-xl p-4 bg-white hover:bg-slate-50 text-center relative cursor-pointer transition-colors"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (e.dataTransfer.files) onFiles(e.dataTransfer.files);
                  }}
                >
                  <input
                    type="file"
                    multiple
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => onFiles(e.target.files)}
                  />
                  <FileUp className="h-5 w-5 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-slate-700">Drag & drop files or click to browse</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">Supports PDF, JPEG, PNG up to 10MB</p>
                </div>

                {docs.length > 0 && (
                  <div className="space-y-1.5 bg-white border p-3 rounded-lg">
                    <p className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Selected Scan Attachments ({docs.length}):</p>
                    {docs.map((d, i) => (
                      <div key={i} className="flex items-center justify-between p-1.5 bg-slate-50 border rounded-md text-xs">
                        <span className="truncate font-medium text-slate-600 max-w-[200px]">{d.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-emerald-600 uppercase bg-emerald-50 px-1.5 py-0.5 rounded">Ready to Send</span>
                          <button
                            type="button"
                            onClick={() => setDocs((curr) => curr.filter((_, idx) => idx !== i))}
                            className="text-rose-600 hover:text-rose-950 font-bold px-1"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <Button
                className="w-full bg-[#E87A24] hover:bg-[#D66C1B] text-white font-semibold shadow-sm"
                disabled={submitting}
                onClick={handleSendResponse}
              >
                {submitting ? (
                  "Sending Response..."
                ) : (
                  <span className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4" /> Send Response to Administrator
                  </span>
                )}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
