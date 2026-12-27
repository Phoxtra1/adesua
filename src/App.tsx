import { Component, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useNavigate, useLocation } from "react-router-dom";
import { appwrite } from "@/lib/appwrite";
import { isAccountApproved } from "@/lib/accountApproval";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useApp } from "@/lib/store";
import { CredentialsModal } from "@/components/site/CredentialsModal";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { SessionGuard } from "@/components/site/SessionGuard";
import { supabase } from "@/integrations/supabase/client";
import { initializePrivateAdmin, privateAdminHeaders } from "@/lib/adminSession";
import { PwaInstallPrompt } from "@/components/site/PwaInstallPrompt";

// Public pages
import Index from "./pages/Index";
import DemoPage from "./pages/Demo";
import Pending from "./pages/Pending";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPin from "./pages/ResetPin";

import UserOverview from "./pages/dashboard/Overview";
import UserCapacity from "./pages/dashboard/Capacity";
import UserLibrary from "./pages/dashboard/Library";
import LibraryItemRouter from "./pages/dashboard/LibraryItemRouter";
import UserAssessment from "./pages/dashboard/Assessment";
import CareerCenter from "./pages/dashboard/CareerCenter";
import UserPortfolio from "./pages/dashboard/Portfolio";
import UserSavedItems from "./pages/dashboard/SavedItems";
import UserSubscription from "./pages/dashboard/Subscription";
import UserNotifications from "./pages/dashboard/Notifications";
import UserSettings from "./pages/dashboard/Settings";
import UserProgress from "./pages/dashboard/Progress";
import UserProfile from "./pages/dashboard/Profile";
import CodePracticePage from "./pages/dashboard/CodePractice";
import AdesuaArena from "./pages/dashboard/Arena";

// Admin pages (clean direct access, no auth blocks on /admin)
import AdminOverview from "./pages/admin/Overview";
import AdminAnalytics from "./pages/admin/Analytics";
import AdminUsers from "./pages/admin/Users";
import AdminBilling from "./pages/admin/Billing";
import AdminMaterials from "./pages/admin/Materials";

import AdminAnnouncements from "./pages/admin/Announcements";
import AdminSettings from "./pages/admin/Settings";
import AdminFeedback from "./pages/admin/Feedback";
import AdminDemoVideo from "./pages/admin/DemoVideo";
import AdminDiscount from "./pages/admin/Discount";

const queryClient = new QueryClient();

function ThemeSync() {
  return null;
}

/**
 * Boots the Supabase session listener, realtime channels and the first data
 * load exactly once. Without this the store never leaves `ready: false`,
 * which is what made /pending (and every guarded route) render blank.
 */
function StoreBootstrap() {
  useEffect(() => {
    let dispose: unknown;
    try {
      dispose = useApp.getState().init();
    } catch (err) {
      // Never let a boot failure blank the whole application.
      console.error("[Adesua] store init failed", err);
    }
    return () => {
      if (typeof dispose === "function") (dispose as () => void)();
    };
  }, []);
  return null;
}

/**
 * Isolates a global side-effect widget so a crash inside it cannot take the
 * router (and therefore the whole page) down with it.
 */
class SafeMount extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error("[Adesua] non-critical widget crashed", error);
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}


function RequireUser({ children }: { children: ReactElement }) {
  const ready = useApp((s) => s.ready);
  const currentUserId = useApp((s) => s.currentUserId);
  const [authCheck, setAuthCheck] = useState<{ id: string; valid: boolean } | null>(null);
  const [profileCheck, setProfileCheck] = useState<{ id: string; profile: any } | null>(null);

  // The persisted Zustand user id is a UI hint, not proof of authentication.
  // When online, require Supabase Auth to resolve the same user before rendering
  // a protected page. Preserve the app's existing offline-first access mode.
  useEffect(() => {
    if (!currentUserId) {
      setAuthCheck(null);
      return;
    }

    let cancelled = false;
    let checkVersion = 0;

    const verifyAuth = async () => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        if (!cancelled) setAuthCheck({ id: currentUserId, valid: true });
        return;
      }

      const version = ++checkVersion;
      if (!cancelled) setAuthCheck(null);
      try {
        const { data, error } = await supabase.auth.getUser();
        if (!cancelled && version === checkVersion) {
          setAuthCheck({
            id: currentUserId,
            valid: !error && data.user?.id === currentUserId,
          });
        }
      } catch {
        if (!cancelled && version === checkVersion) {
          setAuthCheck({ id: currentUserId, valid: false });
        }
      }
    };

    void verifyAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // Avoid calling Supabase Auth methods inside its auth-state callback.
      window.setTimeout(() => void verifyAuth(), 0);
    });
    window.addEventListener("online", verifyAuth);

    return () => {
      cancelled = true;
      checkVersion += 1;
      subscription.unsubscribe();
      window.removeEventListener("online", verifyAuth);
    };
  }, [currentUserId]);

  useEffect(() => {
    if (!currentUserId) {
      setProfileCheck(null);
      return;
    }
    let cancelled = false;
    setProfileCheck(null);
    void appwrite.getDocument("profiles", currentUserId).then((profile) => {
      if (!cancelled) setProfileCheck({ id: currentUserId, profile });
    }).catch(() => {
      if (!cancelled) setProfileCheck({ id: currentUserId, profile: null });
    });
    return () => { cancelled = true; };
  }, [currentUserId]);

  if (!ready) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Loading session..." />
      </div>
    );
  }
  if (!currentUserId) return <Navigate to="/login" replace />;

  const isOnline = typeof navigator === "undefined" || navigator.onLine;
  if (isOnline && (!authCheck || authCheck.id !== currentUserId)) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Verifying authentication..." />
      </div>
    );
  }
  if (isOnline && !authCheck?.valid) return <Navigate to="/login" replace />;

  if (!profileCheck || profileCheck.id !== currentUserId) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Verifying account approval..." />
      </div>
    );
  }

  const profile = profileCheck.profile;
  if (!profile) return <Navigate to="/pending" replace />;
  if (profile.account_type === "admin") return <Navigate to="/admin" replace />;
  if (!isAccountApproved(profile.status)) return <Navigate to="/pending" replace />;

  return children;
}

/**
 * Whenever a signed-in learner opens the app (including reopening it on the
 * homepage), check their live account status and send anyone who is not yet
 * approved back to the waiting page, where admin messages are shown.
 */
/** Presence heartbeat: marks the signed-in learner online every 2 minutes, offline on tab close. */
function PresenceHeartbeat() {
  const uid = useApp((s) => s.currentUserId);
  useEffect(() => {
    if (!uid) return;
    const beat = () => {
      appwrite.updateDocument("profiles", uid, { online: true, last_seen: new Date().toISOString() }).catch(() => {});
    };
    beat();
    const t = setInterval(beat, 2 * 60 * 1000);
    const vis = () => { if (document.visibilityState === "visible") beat(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", vis); };
  }, [uid]);
  return null;
}

function ApprovalRedirect() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUserId = useApp((s) => s.currentUserId);

  useEffect(() => {
    if (!currentUserId) return;
    const path = location.pathname;
    const exempt = ["/pending", "/login", "/register", "/reset-pin", "/demo"];
    if (exempt.includes(path) || path.startsWith("/admin")) return;
    let cancelled = false;
    void (async () => {
      const doc: any = await appwrite.getDocument("profiles", currentUserId).catch(() => null);
      if (cancelled) return;
      if (!doc) {
        navigate("/pending", { replace: true });
        return;
      }
      if (doc.account_type === "admin") return;
      if (!isAccountApproved(doc.status)) {
        try { localStorage.removeItem(`adesua_approved_user_${currentUserId}`); } catch {}
        navigate("/pending", { replace: true });
      }
    })();
    return () => { cancelled = true; };
  }, [currentUserId, location.pathname, navigate]);

  return null;
}

/**
 * Admin pages are rendered only after the server confirms either a Supabase
 * administrator role or a valid private owner-device session. Client flags
 * and local storage alone never grant access.
 */
function RequireAdmin({ children }: { children: ReactElement }) {
  const [access, setAccess] = useState<"checking" | "allowed" | "denied">("checking");

  useEffect(() => {
    let cancelled = false;
    let checkVersion = 0;

    const verifyAccess = async () => {
      const version = ++checkVersion;
      if (!cancelled) setAccess("checking");
      try {
        await initializePrivateAdmin();
        const { data, error } = await supabase.functions.invoke("cloud-data", {
          body: { action: "admin_session_check" },
          headers: privateAdminHeaders(),
        });
        if (!cancelled && version === checkVersion) {
          setAccess(!error && data?.authorized === true ? "allowed" : "denied");
        }
      } catch {
        if (!cancelled && version === checkVersion) setAccess("denied");
      }
    };

    void verifyAccess();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      // Re-check after sign-in/sign-out without re-entering the auth callback.
      window.setTimeout(() => void verifyAccess(), 0);
    });
    const onPrivateAdminSession = () => void verifyAccess();
    window.addEventListener("adesua:admin-session", onPrivateAdminSession);

    return () => {
      cancelled = true;
      checkVersion += 1;
      subscription.unsubscribe();
      window.removeEventListener("adesua:admin-session", onPrivateAdminSession);
    };
  }, []);

  if (access === "checking") {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Verifying administrator access..." />
      </div>
    );
  }
  if (access !== "allowed") return <Navigate to="/login" replace />;
  return children;
}

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <SafeMount><StoreBootstrap /></SafeMount>
          <SafeMount><SessionGuard /></SafeMount>
          <SafeMount><ApprovalRedirect /></SafeMount>
          <SafeMount><PresenceHeartbeat /></SafeMount>
          <SafeMount><CredentialsModal /></SafeMount>
          <SafeMount><PwaInstallPrompt /></SafeMount>
        <Routes>
          {/* Public Entrance */}
          <Route path="/" element={<Index />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="/pending" element={<Pending />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-pin" element={<ResetPin />} />

          {/* User authenticated dashboard section */}
          <Route path="/dashboard" element={<RequireUser><UserOverview /></RequireUser>} />
          <Route path="/capacity" element={<RequireUser><UserCapacity /></RequireUser>} />
          <Route path="/library" element={<RequireUser><UserLibrary /></RequireUser>} />
          <Route path="/library/:id" element={<RequireUser><LibraryItemRouter /></RequireUser>} />
          <Route path="/career-center" element={<RequireUser><CareerCenter /></RequireUser>} />
          <Route path="/dashboard/career-pathway" element={<Navigate to="/career-center" replace />} />
          <Route path="/career-pathway" element={<Navigate to="/career-center" replace />} />
          <Route path="/assessment" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/start" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/continue" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/history" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/assessment/results/:id" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/institutions" element={<Navigate to="/career-center" replace />} />
          <Route path="/institutions-intel" element={<Navigate to="/career-center" replace />} />
          <Route path="/institution-intel" element={<Navigate to="/career-center" replace />} />
          <Route path="/institutions/:id" element={<Navigate to="/career-center" replace />} />
          <Route path="/dashboard/institutions" element={<Navigate to="/career-center" replace />} />
          <Route path="/dashboard/institutions-intel" element={<Navigate to="/career-center" replace />} />

          <Route path="/progress" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/saved-items" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/saved" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/dashboard/saved" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/dashboard/saved-items" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/portfolio" element={<RequireUser><UserPortfolio /></RequireUser>} />
          <Route path="/arena" element={<RequireUser><AdesuaArena /></RequireUser>} />
          <Route path="/dashboard/arena" element={<RequireUser><AdesuaArena /></RequireUser>} />
          <Route path="/profile" element={<RequireUser><UserProfile /></RequireUser>} />
          <Route path="/settings" element={<RequireUser><UserSettings /></RequireUser>} />

          <Route path="/dashboard/subscription" element={<RequireUser><UserSubscription /></RequireUser>} />
          <Route path="/checkout/sikasem" element={<Navigate to="/dashboard/subscription" replace />} />
          <Route path="/dashboard/checkout" element={<Navigate to="/dashboard/subscription" replace />} />
          <Route path="/dashboard/notifications" element={<RequireUser><UserNotifications /></RequireUser>} />
          <Route path="/code-practice" element={<RequireUser><CodePracticePage /></RequireUser>} />
          <Route path="/code-practice/:lang" element={<RequireUser><CodePracticePage /></RequireUser>} />
          <Route path="/dashboard/code-practice" element={<RequireUser><CodePracticePage /></RequireUser>} />
          <Route path="/dashboard/code-practice/:lang" element={<RequireUser><CodePracticePage /></RequireUser>} />

          {/* Admin console section (Direct clean access, no auth blockers) */}
          <Route path="/admin" element={<RequireAdmin><AdminOverview /></RequireAdmin>} />
          <Route path="/admin/overview" element={<RequireAdmin><AdminOverview /></RequireAdmin>} />
          <Route path="/admin/analytics" element={<RequireAdmin><AdminAnalytics /></RequireAdmin>} />
          <Route path="/admin/billing" element={<RequireAdmin><AdminBilling /></RequireAdmin>} />
          <Route path="/admin/discount" element={<RequireAdmin><AdminDiscount /></RequireAdmin>} />
          <Route path="/admin/discounts" element={<RequireAdmin><AdminDiscount /></RequireAdmin>} />
          <Route path="/admin/feedback" element={<RequireAdmin><AdminFeedback /></RequireAdmin>} />
          <Route path="/admin/demo-video" element={<RequireAdmin><AdminDemoVideo /></RequireAdmin>} />

          <Route path="/admin/learning-materials" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/create" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id/edit" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id/preview" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/review" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/history" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />


          <Route path="/admin/institutions" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/institutions-intel" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/institution-intel" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/institutions/intel" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/institutions/create" element={<Navigate to="/admin" replace />} />
          <Route path="/admin/institutions/:id/edit" element={<Navigate to="/admin" replace />} />




          <Route path="/admin/announcements" element={<RequireAdmin><AdminAnnouncements /></RequireAdmin>} />
          <Route path="/admin/announcements/create" element={<RequireAdmin><AdminAnnouncements /></RequireAdmin>} />
          <Route path="/admin/announcements/:id/edit" element={<RequireAdmin><AdminAnnouncements /></RequireAdmin>} />
          <Route path="/admin/announcements/history" element={<RequireAdmin><AdminAnnouncements /></RequireAdmin>} />

          <Route path="/admin/users" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="/admin/users/pending" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="/admin/users/:id" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="/admin/users/:id/activity" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="/admin/users/:id/approval" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />
          <Route path="/admin/users/:id/request-info" element={<RequireAdmin><AdminUsers /></RequireAdmin>} />

          <Route path="/admin/settings" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/platform" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/test-mode" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/language" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/notifications" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/dipa" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/preferences" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/account" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />
          <Route path="/admin/settings/audit-logs" element={<RequireAdmin><AdminSettings /></RequireAdmin>} />

          {/* Catch-all Not Found Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
</ErrorBoundary>
);

export default App;
