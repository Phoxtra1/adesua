import { useApp, savePersistentUserPhoto, getPersistentUserPhoto } from "@/lib/store";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/site/Logo";
import {
  LayoutDashboard,
  BookOpen,
  Sparkles,
  Compass,
  Landmark,
  School,
  GraduationCap,
  UserRound,
  Bookmark,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  Lock,
  Loader2,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Camera,
  BrainCircuit,
  Wallet,
  Moon,
  Sun,
  Calculator,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { NotificationBell } from "@/components/site/NotificationBell";
import { FeedbackModal } from "@/components/FeedbackModal";
import { useEntitlement } from "@/hooks/useEntitlement";
import { ScreenSaver } from "@/components/ScreenSaver";
import { DipaVoicePlayerBar } from "@/components/voice/DipaVoicePlayerBar";
import { toast } from "sonner";
import { useDashboardTheme } from "@/hooks/useDashboardTheme";

const nav = [
  { key: "overview", path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "capacity", path: "/capacity", label: "Capacity", icon: BrainCircuit, need: "growth" },
  { key: "library", path: "/library", label: "Library", icon: BookOpen },
  { key: "assessment", path: "/assessment", label: "Assessment", icon: Sparkles },
  { key: "formulas", path: "/formulas", label: "Formula System", icon: Calculator, need: "growth" },
  { key: "careers", path: "/career-pathways", label: "Career Pathways", icon: Compass, need: "growth" },
  { key: "institutions", path: "/institutions", label: "Institutions", icon: School },
  { key: "opportunities", path: "/dashboard/opportunities", label: "Opportunities", icon: Landmark, need: "pro" },
  { key: "scholarships", path: "/scholarships", label: "Scholarships", icon: GraduationCap, need: "pro" },
  { key: "portfolio", path: "/portfolio", label: "Portfolio", icon: UserRound },
  { key: "saved", path: "/saved-items", label: "Saved", icon: Bookmark },
  { key: "subscription", path: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
  { key: "settings", path: "/settings", label: "Settings", icon: Settings },
] as { key: string; path: string; label: string; icon: any; need?: "basic" | "growth" | "pro" }[];

export function UserLayout({ children, activeKey }: { children: React.ReactNode; activeKey: string }) {
  const navigate = useNavigate();
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser || {
    id: "guest",
    adesuaId: "ADS-GUEST",
    email: "guest@adesua.app",
    name: "Learner",
    institution: "General Learner",
    level: "SHS" as const,
    accountType: "individual" as const,
    status: "approved" as const,
    createdAt: new Date().toISOString(),
    lastSeen: new Date().toISOString(),
    plan: "free" as const,
    photo: "",
    bio: "",
    skills: [],
    goals: [],
    careerInterests: [],
    documents: [],
    online: true,
  };
  const signOut = useApp((s) => s.signOut);
  const updateUser = useApp((s) => s.updateUser);
  const recordUserActivity = useApp((s) => s.recordUserActivity);
  const { theme, toggleTheme, isDark } = useDashboardTheme("dashboard");
  const { hasAccess, ready: planReady } = useEntitlement();
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  // Automatic timestamped activity logging for active dashboard sessions
  useEffect(() => {
    if (user && user.id && user.id !== "guest") {
      const lastRecordedKey = `adesua_last_session_log_${user.id}`;
      const lastRecorded = localStorage.getItem(lastRecordedKey);
      const nowMs = Date.now();
      if (!lastRecorded || nowMs - parseInt(lastRecorded, 10) > 15 * 60 * 1000) {
        localStorage.setItem(lastRecordedKey, String(nowMs));
        recordUserActivity({
          userId: user.id,
          userName: user.name,
          userLevel: user.level,
          type: "session",
          action: "Active Dashboard Session",
          details: `Active on view: ${activeKey}`,
        });
      }
    }
  }, [user?.id, activeKey, recordUserActivity]);

  const [screenSaverOpen, setScreenSaverOpen] = useState(() => {
    try {
      return localStorage.getItem("adesua_screen_locked") === "true";
    } catch {
      return false;
    }
  });
  const [collapsed, setCollapsed] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const lockScreen = () => {
    try {
      localStorage.setItem("adesua_screen_locked", "true");
    } catch {}
    setScreenSaverOpen(true);
  };

  const unlockScreen = () => {
    try {
      localStorage.setItem("adesua_screen_locked", "false");
    } catch {}
    setScreenSaverOpen(false);
  };

  // Automatic screen saver trigger after 15 minutes of idle inactivity
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const IDLE_TIMEOUT_MS = 15 * 60 * 1000;

    const resetTimer = () => {
      if (screenSaverOpen) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        lockScreen();
      }, IDLE_TIMEOUT_MS);
    };

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [screenSaverOpen]);

  const handleAvatarFilePicker = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size must be less than 5MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const dataUrl = event.target?.result as string;
      try {
        savePersistentUserPhoto(user.id, dataUrl);
        await updateUser(user.id, { photo: dataUrl });
        toast.success("Profile picture updated successfully!");
      } catch {
        toast.error("Failed to update profile picture.");
      }
    };
    reader.readAsDataURL(file);
  };

  /** Premium destinations prompt for the right plan before navigating. */
  const go = (item: { path: string; label: string; need?: string }) => {
    if (item.need && !planReady) return;
    if (item.need && !hasAccess(item.need as "basic" | "growth" | "pro")) {
      navigate("/dashboard/subscription");
      return;
    }
    navigate(item.path);
  };

  const NavList = ({ onPick, isCollapsed }: { onPick?: () => void; isCollapsed?: boolean }) => (
    <nav className="space-y-1">
      {nav.map((item) => {
        const locked = !!item.need && planReady && !hasAccess(item.need);
        const pendingPlan = !!item.need && !planReady;
        return (
          <button
            key={item.key}
            title={isCollapsed ? item.label : undefined}
            onClick={() => {
              go(item);
              onPick?.();
            }}
            className={`flex w-full items-center transition-all ${
              isCollapsed
                ? "justify-center h-10 w-10 mx-auto rounded-xl"
                : "gap-3 rounded-xl px-3 py-2.5 text-sm font-medium"
            } ${
              activeKey === item.key
                ? "bg-[#5B3E96] text-white shadow-sm font-semibold"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <item.icon className="h-4 w-4 shrink-0" />
            {!isCollapsed && <span className="flex-1 text-left truncate">{item.label}</span>}
            {!isCollapsed && (
              pendingPlan ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60 shrink-0" />
              ) : (
                locked && <Lock className="h-3.5 w-3.5 opacity-70 shrink-0" />
              )
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className={`dashboard-theme flex min-h-screen bg-background text-foreground ${theme === "dark" ? "dark" : ""}`}>
      {/* Hidden File Input for Direct Avatar Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleAvatarFilePicker}
        className="hidden"
      />

      {/* Collapsible Sidebar for Desktop */}
      <aside
        className={`fixed hidden h-full flex-col border-r bg-card p-3 md:flex transition-all duration-300 z-30 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Sidebar Header: Logo & Collapse Toggle */}
        <div className="mb-4 flex items-center justify-between px-2 pt-1">
          {collapsed ? (
            <div className="flex w-full items-center justify-center">
              <Logo size={32} withText={false} />
            </div>
          ) : (
            <Logo />
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            className="h-8 w-8 text-muted-foreground hover:text-foreground shrink-0"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
        </div>

        {/* Scrollable Navigation Items */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-1 custom-scrollbar">
          <NavList isCollapsed={collapsed} />
        </div>

        {/* Sidebar Footer - Clean User & Sign Out */}
        <div className="mt-auto border-t pt-3 space-y-1">
          {!collapsed ? (
            <>
              <p className="truncate px-3 text-xs text-muted-foreground font-medium">
                {user?.name} · <span className="font-mono">{user?.adesuaId}</span>
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs text-muted-foreground hover:text-foreground"
                onClick={() => {
                  signOut("manual");
                  navigate("/");
                }}
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </Button>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 py-1">
              <Button
                variant="ghost"
                size="icon"
                title="Sign out"
                onClick={() => {
                  signOut("manual");
                  navigate("/");
                }}
                className="h-9 w-9 text-muted-foreground hover:text-foreground"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </aside>

      {/* Header Mobile Bar */}
      <div className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between border-b bg-card px-4 py-3 md:hidden">
        <Logo />
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (planReady && !hasAccess("growth")) {
                navigate("/dashboard/subscription");
              } else {
                navigate("/formulas");
              }
            }}
            className="h-8 px-2 text-xs font-semibold text-[#5B3E96] dark:text-purple-300 flex items-center gap-1"
          >
            <Calculator className="h-4 w-4" />
            Formula
            {planReady && !hasAccess("growth") && <Lock className="h-3 w-3 opacity-70 ml-0.5" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleTheme} title={isDark ? "Use light learner theme" : "Use dark learner theme"}>
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Lock Screen Locker"
            onClick={lockScreen}
            className="h-9 w-9 text-amber-600 hover:bg-amber-50"
          >
            <Lock className="h-4 w-4" />
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4 flex flex-col">
              <div className="mb-6 mt-2">
                <Logo />
              </div>
              <div className="flex-1 overflow-y-auto">
                <NavList onPick={() => setOpen(false)} />
              </div>
              <div className="mt-4 border-t pt-2 space-y-1">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-xs text-red-600"
                  onClick={() => {
                    signOut("manual");
                    navigate("/");
                  }}
                >
                  <LogOut className="mr-2 h-4 w-4" /> Sign out
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Main Content View with Desktop Top Bar shifted to Right */}
      <main
        className={`flex-1 p-5 pt-20 md:pt-6 md:p-8 overflow-y-auto min-h-screen transition-all duration-300 ${
          collapsed ? "md:ml-20" : "md:ml-64"
        }`}
      >
        {/* Desktop Top Right Menu Bar */}
        <header className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-border">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B3E96] dark:text-purple-400">
              Adesua Career Development Portal
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={toggleTheme} title={isDark ? "Use light learner theme" : "Use dark learner theme"} className="h-9 w-9">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setFeedbackOpen(true)}
              className="h-9 text-xs font-semibold text-[#5B3E96] dark:text-purple-300 border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center gap-1.5 shadow-sm"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              Feedback
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                if (planReady && !hasAccess("growth")) {
                  navigate("/dashboard/subscription");
                } else {
                  navigate("/formulas");
                }
              }}
              className="h-9 text-xs font-semibold text-[#5B3E96] dark:text-purple-300 border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center gap-1.5 shadow-sm"
            >
              <Calculator className="h-3.5 w-3.5" />
              Formula
              {planReady && !hasAccess("growth") && <Lock className="h-3 w-3 opacity-70" />}
            </Button>

            <NotificationBell />

            {/* Single Unified Lock Button Beside Notification Bell */}
            <Button
              variant="outline"
              size="sm"
              onClick={lockScreen}
              title="Lock Screen Locker"
              className="h-9 text-xs font-semibold text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800 hover:bg-amber-50 dark:hover:bg-amber-950/50 flex items-center gap-1.5 shadow-sm"
            >
              <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
              Lock
            </Button>

            {/* Avatar Capsule - Clicking opens device image picker directly */}
            <div
              onClick={() => fileInputRef.current?.click()}
              title="Click to Upload Profile Picture from device"
              className="flex items-center gap-2 cursor-pointer border border-border pl-1.5 pr-3 py-1 rounded-full hover:border-[#5B3E96] hover:bg-muted/50 transition-all shadow-xs group shrink-0"
            >
              <div className="relative shrink-0 flex items-center justify-center">
                {user?.photo || getPersistentUserPhoto(user?.id, user?.adesuaId, user?.email) ? (
                  <img src={user?.photo || getPersistentUserPhoto(user?.id, user?.adesuaId, user?.email)} alt={user.name || "Profile"} className="h-7 w-7 rounded-full object-cover object-center aspect-square shrink-0 border border-purple-200" />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-[#5B3E96] text-white flex items-center justify-center font-bold text-xs shadow-xs aspect-square shrink-0">
                    {user?.name ? user.name.charAt(0).toUpperCase() : "A"}
                  </div>
                )}
                <div className="absolute -bottom-0.5 -right-0.5 bg-[#5B3E96] text-white p-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="h-2 w-2" />
                </div>
              </div>
              <span className="text-xs font-bold text-foreground max-w-[110px] truncate">{user?.name?.split(" ")[0] || "Profile"}</span>
            </div>
          </div>
        </header>

        {children}
      </main>

      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      <ScreenSaver open={screenSaverOpen} onUnlock={unlockScreen} />
      <DipaVoicePlayerBar />
    </div>
  );
}

export default UserLayout;
