import { useNavigate, Navigate } from "react-router-dom";
import { useState } from "react";
import { useApp } from "@/lib/store";
import { Logo } from "@/components/site/Logo";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { Clock, FileUp, LogOut, ShieldCheck, AlertCircle, CheckCircle2, MessageSquare } from "lucide-react";
import { toast } from "sonner";

export default function Pending() {
  const navigate = useNavigate();
  const ready = useApp((s) => s.ready);
  const currentUserId = useApp((s) => s.currentUserId);
  const user = useApp((s) => s.users.find((u) => u.id === currentUserId));
  const notifications = useApp((s) => s.notifications);
  const respond = useApp((s) => s.respondToRequest);
  const signOut = useApp((s) => s.signOut);
  const [message, setMessage] = useState("");
  const [docs, setDocs] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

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
    return <Navigate to="/" replace />;
  }

  // 3. If user is approved, redirect to dashboard or admin
  if (user && user.status === "approved") {
    return <Navigate to={user.accountType === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  const request = notifications.find(
    (n) => (n.audience === user?.id || n.audience === "all") && n.needsResponse,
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
      setMessage("");
      setDocs([]);
      toast.success("Response sent to the review team successfully!");
    } catch (err: any) {
      toast.error(err.message || "Failed to send response");
    } finally {
      setSubmitting(false);
    }
  };

  // Status configuration details
  const getStatusContent = () => {
    if (!user) {
      return {
        title: "Account Initialization in Progress",
        description: "Your session is initializing. Please wait a moment while we retrieve your application status.",
        badge: "Initializing",
        badgeVariant: "secondary" as const,
        icon: Clock,
        iconBg: "bg-amber-500/10 text-amber-600",
      };
    }

    if (user.status === "info_requested") {
      return {
        title: "Additional Information Requested",
        description: "An administrator has reviewed your application and requested further details or verification documents before final approval.",
        badge: "Action Required",
        badgeVariant: "default" as const,
        icon: AlertCircle,
        iconBg: "bg-amber-500/20 text-amber-600 dark:bg-amber-500/30 dark:text-amber-400",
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
      description: "An administrator is reviewing your details. You will be notified here as soon as your workspace opens.",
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
          onClick={() => {
            void signOut();
            navigate("/");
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
            <dl className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200/70 bg-slate-50/70 p-4 text-sm">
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
          )}

          {/* Active Verification Request Box */}
          {request && (
            <div className="mt-6 space-y-4 rounded-xl border border-amber-500/40 bg-amber-50/50 p-5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-bold text-amber-900">
                  <ShieldCheck className="h-4 w-4 text-[#E87A24]" /> Information Requested
                </p>
                <span className="text-[11px] text-amber-700">
                  {new Date(request.createdAt).toLocaleDateString()}
                </span>
              </div>
              
              <div className="rounded-lg bg-white p-3 border border-amber-200/80 text-sm text-slate-700 shadow-sm">
                {request.body}
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-700">Your Response</label>
                <Textarea
                  placeholder="Provide details or explanations requested by administrator..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="bg-white border-slate-300 focus:border-[#E87A24] focus:ring-[#E87A24]"
                />
              </div>

              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors w-fit">
                  <FileUp className="h-4 w-4 text-[#E87A24]" />
                  Attach Supporting Documents (ID, Admission letter, etc.)
                  <input
                    type="file"
                    multiple
                    className="hidden"
                    onChange={(e) => onFiles(e.target.files)}
                  />
                </label>

                {docs.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {docs.map((d, index) => (
                      <p key={`${d.name}-${index}`} className="text-xs text-slate-600 flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{d.name}</span>
                        <span className="text-[10px] text-slate-400">({(d.size / 1024).toFixed(1)} KB)</span>
                      </p>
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
