import { useEffect, type ReactElement } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useApp } from "@/lib/store";
import { PlatformLoader } from "@/components/ui/platform-loader";
import { LanguagePrompt } from "@/components/site/LanguagePrompt";
import { TranslationLayer } from "@/components/site/TranslationLayer";
import { IdleScreenSaver } from "@/components/site/IdleScreenSaver";
import { SessionGuard } from "@/components/site/SessionGuard";

// Public pages
import Index from "./pages/Index";
import DemoPage from "./pages/Demo";
import Pending from "./pages/Pending";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ResetPin from "./pages/ResetPin";
import ReferralPortal from "./pages/ReferralPortal";

import UserOverview from "./pages/dashboard/Overview";
import UserCapacity from "./pages/dashboard/Capacity";
import UserLibrary from "./pages/dashboard/Library";
import BookReader from "./pages/dashboard/BookReader";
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

// Admin pages (clean direct access, no auth blocks on /admin)
import AdminOverview from "./pages/admin/Overview";
import AdminAnalytics from "./pages/admin/Analytics";
import AdminUsers from "./pages/admin/Users";
import AdminReferrals from "./pages/admin/Referrals";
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

const queryClient = new QueryClient();

function ThemeSync() {
  const theme = useApp((s) => s.settings.theme);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return null;
}

/**
 * Boots the Supabase session listener, realtime channels and the first data
 * load exactly once. Without this the store never leaves `ready: false`,
 * which is what made /pending (and every guarded route) render blank.
 */
function StoreBootstrap() {
  useEffect(() => {
    const dispose = useApp.getState().init();
    return () => {
      if (typeof dispose === "function") dispose();
    };
  }, []);
  return null;
}


function RequireUser({ children }: { children: ReactElement }) {
  const ready = useApp((s) => s.ready);
  const currentUserId = useApp((s) => s.currentUserId);
  const users = useApp((s) => s.users);
  const user = users.find((u) => u.id === currentUserId);

  if (!ready) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#FAF6F0]">
        <PlatformLoader size={60} label="Loading session..." />
      </div>
    );
  }

  const hasSessionInStorage = typeof window !== "undefined" && Boolean(
    localStorage.getItem("adesua-last-active-user-id") ||
    Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"))
  );

  // Not signed in at all and no active session stored
  if (!currentUserId && !user && !hasSessionInStorage) return <Navigate to="/" replace />;

  const isLocallyApproved =
    user?.status === "approved" ||
    (currentUserId && localStorage.getItem(`adesua_approved_user_${currentUserId}`) === "true") ||
    hasSessionInStorage;

  if (user?.accountType === "admin") return <Navigate to="/admin" replace />;

  if (isLocallyApproved) {
    if (user && user.status === "approved") {
      try {
        localStorage.setItem(`adesua_approved_user_${user.id}`, "true");
      } catch {}
    }
    return children;
  }

  // Explicitly pending/rejected/info requested states
  if (user && (user.status === "pending" || user.status === "info_requested" || user.status === "rejected")) {
    return <Navigate to="/pending" replace />;
  }

  // If session exists but network drop delayed profile hydration, preserve dashboard access
  if (currentUserId && !user) {
    return children;
  }

  return children;
}



import { ErrorBoundary } from "@/components/ErrorBoundary";

const App = () => (
  <ErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ThemeSync />
          <TranslationLayer />
          <StoreBootstrap />
          <SessionGuard />
          <IdleScreenSaver />
          <LanguagePrompt />
        <Routes>
          {/* Public Entrance */}
          <Route path="/" element={<Index />} />
          <Route path="/demo" element={<DemoPage />} />
          <Route path="/pending" element={<Pending />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-pin" element={<ResetPin />} />
          <Route path="/referral" element={<ReferralPortal />} />

          {/* User authenticated dashboard section */}
          <Route path="/dashboard" element={<RequireUser><UserOverview /></RequireUser>} />
          <Route path="/capacity" element={<RequireUser><UserCapacity /></RequireUser>} />
          <Route path="/library" element={<RequireUser><UserLibrary /></RequireUser>} />
          <Route path="/library/:id" element={<RequireUser><BookReader /></RequireUser>} />
          <Route path="/assessment" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/start" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/continue" element={<RequireUser><UserAssessment /></RequireUser>} />
          <Route path="/assessment/history" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/assessment/results/:id" element={<RequireUser><UserProgress /></RequireUser>} />
          <Route path="/career-pathways" element={<RequireUser><UserCareers /></RequireUser>} />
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
          <Route path="/portfolio" element={<RequireUser><UserPortfolio /></RequireUser>} />
          <Route path="/profile" element={<RequireUser><UserProfile /></RequireUser>} />
          <Route path="/settings" element={<RequireUser><UserSettings /></RequireUser>} />

          <Route path="/dashboard/subscription" element={<RequireUser><UserSubscription /></RequireUser>} />
          <Route path="/dashboard/notifications" element={<RequireUser><UserNotifications /></RequireUser>} />
          <Route path="/dashboard/code-practice" element={<RequireUser><CodePracticePage /></RequireUser>} />
          <Route path="/dashboard/code-practice/:lang" element={<RequireUser><CodePracticePage /></RequireUser>} />

          {/* Admin console section (Direct clean access, no auth blockers) */}
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/overview" element={<AdminOverview />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/billing" element={<AdminBilling />} />
          <Route path="/admin/feedback" element={<AdminFeedback />} />
          <Route path="/admin/demo-video" element={<AdminDemoVideo />} />

          <Route path="/admin/learning-materials" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/create" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/:id" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/:id/edit" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/:id/preview" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/review" element={<AdminMaterials />} />
          <Route path="/admin/learning-materials/history" element={<AdminMaterials />} />

          <Route path="/admin/career-pathways" element={<AdminCareers />} />
          <Route path="/admin/career-pathways/create" element={<AdminCareers />} />
          <Route path="/admin/career-pathways/:id/edit" element={<AdminCareers />} />

          <Route path="/admin/institutions" element={<AdminInstitutions />} />
          <Route path="/admin/institutions-intel" element={<AdminInstitutions />} />
          <Route path="/admin/institution-intel" element={<AdminInstitutions />} />
          <Route path="/admin/institutions/intel" element={<AdminInstitutions />} />
          <Route path="/admin/institutions/create" element={<AdminInstitutions />} />
          <Route path="/admin/institutions/:id/edit" element={<AdminInstitutions />} />

          <Route path="/admin/opportunities" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities-intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunity-intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/create" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/:id/edit" element={<AdminOpportunities />} />

          <Route path="/admin/scholarships" element={<AdminScholarships />} />
          <Route path="/admin/opportunities-intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunity-intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/intel" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/create" element={<AdminOpportunities />} />
          <Route path="/admin/opportunities/:id/edit" element={<AdminOpportunities />} />

          <Route path="/admin/scholarships" element={<AdminScholarships />} />
          <Route path="/admin/scholarships/create" element={<AdminScholarships />} />
          <Route path="/admin/scholarships/:id/edit" element={<AdminScholarships />} />

          <Route path="/admin/scholarship-intel" element={<AdminScholarshipsIntel />} />

          <Route path="/admin/announcements" element={<AdminAnnouncements />} />
          <Route path="/admin/announcements/create" element={<AdminAnnouncements />} />
          <Route path="/admin/announcements/:id/edit" element={<AdminAnnouncements />} />
          <Route path="/admin/announcements/history" element={<AdminAnnouncements />} />

          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/users/pending" element={<AdminUsers />} />
          <Route path="/admin/users/:id" element={<AdminUsers />} />
          <Route path="/admin/users/:id/activity" element={<AdminUsers />} />
          <Route path="/admin/users/:id/approval" element={<AdminUsers />} />
          <Route path="/admin/users/:id/request-info" element={<AdminUsers />} />

          <Route path="/admin/referrals" element={<AdminReferrals />} />

          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/settings/platform" element={<AdminSettings />} />
          <Route path="/admin/settings/test-mode" element={<AdminSettings />} />
          <Route path="/admin/settings/language" element={<AdminSettings />} />
          <Route path="/admin/settings/notifications" element={<AdminSettings />} />
          <Route path="/admin/settings/dipa" element={<AdminSettings />} />
          <Route path="/admin/settings/preferences" element={<AdminSettings />} />
          <Route path="/admin/settings/account" element={<AdminSettings />} />
          <Route path="/admin/settings/audit-logs" element={<AdminSettings />} />

          {/* Catch-all Not Found Route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
</ErrorBoundary>
);

export default App;
