import { Component, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate, useNavigate, useLocation } from "react-router-dom";
import { appwrite } from "@/lib/appwrite";
import { supabase } from "@/integrations/supabase/client";
import { isAccountApproved } from "@/lib/accountApproval";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useApp } from "@/lib/store";
import { CredentialsModal } from "@/components/site/CredentialsModal";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { SessionGuard } from "@/components/site/SessionGuard";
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
import PracticalSpace from "./pages/dashboard/PracticalSpace";
import UserCapacity from "./pages/dashboard/Capacity";
import UserLibrary from "./pages/dashboard/Library";
import LibraryItemRouter from "./pages/dashboard/LibraryItemRouter";
import UserAssessment from "./pages/dashboard/Assessment";
import UserCareers from "./pages/dashboard/Careers";
import UserOpportunities from "./pages/dashboard/Opportunities";
import UserInstitutions from "./pages/dashboard/Institutions";
import UserScholarships from "./pages/dashboard/Scholarships";
import UserPortfolio from "./pages/dashboard/Portfolio";
import UserSavedItems from "./pages/dashboard/SavedItems";
import UserSubscription from "./pages/dashboard/Subscription";
import UserNotifications from "./pages/dashboard/Notifications";
import UserSettings from "./pages/dashboard/Settings";
import UserProgress from "./pages/dashboard/Progress";
import UserProfile from "./pages/dashboard/Profile";
import CodePracticePage from "./pages/dashboard/CodePractice";
import AdesuaArena from "./pages/dashboard/Arena";
import FormulaWorkspace from "./pages/dashboard/FormulaWorkspace";
import AdesuaStudioPage from "./pages/dashboard/AdesuaStudio";

// Admin pages (clean direct access, no auth blocks on /admin)
import AdminOverview from "./pages/admin/Overview";
import AdminAnalytics from "./pages/admin/Analytics";
import AdminUsers from "./pages/admin/Users";
import AdminBilling from "./pages/admin/Billing";
import AdminMaterials from "./pages/admin/Materials";
import AdminCareers from "./pages/admin/Careers";
import AdminOpportunities from "./pages/admin/Opportunities";
import AdminInstitutions from "./pages/admin/Institutions";
import AdminScholarships from "./pages/admin/Scholarships";
import AdminScholarshipsIntel from "./pages/admin/ScholarshipIntel";
import AdminAnnouncements from "./pages/admin/Announcements";
import AdminSettings from "./pages/admin/Settings";
import AdminFeedback from "./pages/admin/Feedback";
import AdminDemoVideo from "./pages/admin/DemoVideo";
import AdminDiscount from "./pages/admin/Discount";
import AdminFormulaManagement from "./pages/admin/FormulaManagement";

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
  const [profileCheck, setProfileCheck] = useState<{ id: string; profile: any } | null>(null);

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

function RequireAdmin({ children }: { children: ReactElement }) {
  const currentUserId = useApp((s) => s.currentUserId);
  const [adminCheck, setAdminCheck] = useState<{
    id: string;
    status: "allowed" | "denied" | "error";
  } | null>(null);

  useEffect(() => {
    if (!currentUserId) {
      setAdminCheck(null);
      return;
    }

    let cancelled = false;
    setAdminCheck(null);
    void (async () => {
      try {
        // The app may restore currentUserId from local storage before Supabase
        // has finished restoring its persisted auth session. Wait for that
        // session first; an early is_admin() call can otherwise return false
        // and incorrectly send an administrator to the learner pending page.
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        const sessionUserId = sessionData.session?.user?.id;
        if (sessionError) throw sessionError;

        if (!sessionUserId || sessionUserId !== currentUserId) {
          if (!cancelled) setAdminCheck({ id: currentUserId, status: "denied" });
          return;
        }

        const { data, error } = await supabase.rpc("is_admin");
        if (cancelled) return;
        if (error) {
          console.error("[Adesua] administrator role check failed:", error);
          setAdminCheck({ id: currentUserId, status: "error" });
          return;
        }
        setAdminCheck({
          id: currentUserId,
          status: data === true ? "allowed" : "denied",
        });
      } catch (error) {
        if (!cancelled) {
          console.error("[Adesua] administrator session verification failed:", error);
          setAdminCheck({ id: currentUserId, status: "error" });
        }
      }
    })();

    return () => { cancelled = true; };
  }, [currentUserId]);

  if (!currentUserId) return <Navigate to="/login" replace />;
  if (!adminCheck || adminCheck.id !== currentUserId) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Verifying administrator access..." />
      </div>
    );
  }

  // Admin routes are never redirected to /pending. That page is exclusively
  // for learner accounts awaiting approval.
  if (adminCheck.status === "denied") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0] p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">Administrator access required</h1>
          <p className="mt-2 text-sm text-slate-600">
            This is the administrator console. Learner approval status does not control this route.
            Sign in with an administrator account to continue.
          </p>
          <a
            href="/login"
            className="mt-4 inline-block rounded-lg bg-[#E87A24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F172A]"
          >
            Go to sign in
          </a>
        </div>
      </div>
    );
  }
  if (adminCheck.status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0] p-6">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-slate-900">Administrator access could not be verified</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your session is still active. Refresh the page to retry the administrator check.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-lg bg-[#E87A24] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F172A]"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }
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
          <Route path="/practical-space" element={<RequireUser><PracticalSpace /></RequireUser>} />
          <Route path="/dashboard/practical-space" element={<RequireUser><PracticalSpace /></RequireUser>} />
          <Route path="/capacity" element={<RequireUser><UserCapacity /></RequireUser>} />
          <Route path="/library" element={<RequireUser><UserLibrary /></RequireUser>} />
          <Route path="/library/:id" element={<RequireUser><LibraryItemRouter /></RequireUser>} />
          <Route path="/assessment" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/start" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/continue" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/history" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/assessment/results/:id" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/career-pathways" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/career-pathway" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/dashboard/career-pathway" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/dashboard/career-pathways" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/dashboard/careers" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/dashboard/career" element={<RequireUser><UserCareers /></RequireUser>} />
          <Route path="/institutions" element={<RequireUser><UserInstitutions /></RequireUser>} />
          <Route path="/institutions-intel" element={<RequireUser><UserInstitutions /></RequireUser>} />
          <Route path="/institution-intel" element={<RequireUser><UserInstitutions /></RequireUser>} />
          <Route path="/institutions/:id" element={<RequireUser><UserInstitutions /></RequireUser>} />
          <Route path="/dashboard/institutions" element={<RequireUser><UserInstitutions /></RequireUser>} />
          <Route path="/dashboard/institutions-intel" element={<RequireUser><UserInstitutions /></RequireUser>} />

          <Route path="/opportunities" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/opportunities-intel" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/opportunity-intel" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/opportunities/:id" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/dashboard/opportunities" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/dashboard/opportunities-intel" element={<RequireUser><UserOpportunities /></RequireUser>} />
          <Route path="/scholarships" element={<RequireUser><UserScholarships /></RequireUser>} />
          <Route path="/scholarships/:id" element={<RequireUser><UserScholarships /></RequireUser>} />
          <Route path="/progress" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/saved-items" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/saved" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/dashboard/saved" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/dashboard/saved-items" element={<RequireUser><UserSavedItems /></RequireUser>} />
          <Route path="/portfolio" element={<RequireUser><UserPortfolio /></RequireUser>} />
          <Route path="/arena" element={<RequireUser><AdesuaArena /></RequireUser>} />
          <Route path="/dashboard/arena" element={<RequireUser><AdesuaArena /></RequireUser>} />
          <Route path="/practical" element={<RequireUser><AdesuaStudioPage /></RequireUser>} />
          <Route path="/adesua-studio" element={<RequireUser><AdesuaStudioPage /></RequireUser>} />
          <Route path="/practical-studio" element={<RequireUser><AdesuaStudioPage /></RequireUser>} />
          <Route path="/dashboard/practical" element={<RequireUser><AdesuaStudioPage /></RequireUser>} />
          <Route path="/dashboard/adesua-studio" element={<RequireUser><AdesuaStudioPage /></RequireUser>} />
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
          <Route path="/formulas" element={<RequireUser><FormulaWorkspace /></RequireUser>} />
          <Route path="/formula" element={<RequireUser><FormulaWorkspace /></RequireUser>} />
          <Route path="/dashboard/formulas" element={<RequireUser><FormulaWorkspace /></RequireUser>} />
          <Route path="/dashboard/formula" element={<RequireUser><FormulaWorkspace /></RequireUser>} />

          {/* Admin console section (Direct clean access, no auth blockers) */}
          <Route path="/admin" element={<RequireAdmin><AdminOverview /></RequireAdmin>} />
          <Route path="/admin/overview" element={<RequireAdmin><AdminOverview /></RequireAdmin>} />
          <Route path="/admin/analytics" element={<RequireAdmin><AdminAnalytics /></RequireAdmin>} />
          <Route path="/admin/billing" element={<RequireAdmin><AdminBilling /></RequireAdmin>} />
          <Route path="/admin/discount" element={<RequireAdmin><AdminDiscount /></RequireAdmin>} />
          <Route path="/admin/discounts" element={<RequireAdmin><AdminDiscount /></RequireAdmin>} />
          <Route path="/admin/formula" element={<RequireAdmin><AdminFormulaManagement /></RequireAdmin>} />
          <Route path="/admin/formulas" element={<RequireAdmin><AdminFormulaManagement /></RequireAdmin>} />
          <Route path="/admin/feedback" element={<RequireAdmin><AdminFeedback /></RequireAdmin>} />
          <Route path="/admin/demo-video" element={<RequireAdmin><AdminDemoVideo /></RequireAdmin>} />

          <Route path="/admin/learning-materials" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/create" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id/edit" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/:id/preview" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/review" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />
          <Route path="/admin/learning-materials/history" element={<RequireAdmin><AdminMaterials /></RequireAdmin>} />

          <Route path="/admin/career-pathways" element={<RequireAdmin><AdminCareers /></RequireAdmin>} />
          <Route path="/admin/career-pathways/create" element={<RequireAdmin><AdminCareers /></RequireAdmin>} />
          <Route path="/admin/career-pathways/:id/edit" element={<RequireAdmin><AdminCareers /></RequireAdmin>} />

          <Route path="/admin/institutions" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />
          <Route path="/admin/institutions-intel" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />
          <Route path="/admin/institution-intel" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />
          <Route path="/admin/institutions/intel" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />
          <Route path="/admin/institutions/create" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />
          <Route path="/admin/institutions/:id/edit" element={<RequireAdmin><AdminInstitutions /></RequireAdmin>} />

          <Route path="/admin/opportunities" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />
          <Route path="/admin/opportunities-intel" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />
          <Route path="/admin/opportunity-intel" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />
          <Route path="/admin/opportunities/intel" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />
          <Route path="/admin/opportunities/create" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />
          <Route path="/admin/opportunities/:id/edit" element={<RequireAdmin><AdminOpportunities /></RequireAdmin>} />

          <Route path="/admin/scholarships" element={<RequireAdmin><AdminScholarships /></RequireAdmin>} />
          <Route path="/admin/scholarships/create" element={<RequireAdmin><AdminScholarships /></RequireAdmin>} />
          <Route path="/admin/scholarships/:id/edit" element={<RequireAdmin><AdminScholarships /></RequireAdmin>} />

          <Route path="/admin/scholarship-intel" element={<RequireAdmin><AdminScholarshipsIntel /></RequireAdmin>} />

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
