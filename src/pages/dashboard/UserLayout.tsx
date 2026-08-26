import { useApp } from "@/lib/store";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/site/Logo";
import {
  LayoutDashboard,
  BookOpen,
  Sparkles,
  Compass,
  Landmark,
  GraduationCap,
  UserRound,
  Bookmark,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  Lock,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { useState, useEffect } from "react";
import { NotificationBell } from "@/components/site/NotificationBell";
import { FeedbackModal } from "@/components/FeedbackModal";
import { MessageSquare } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useEntitlement } from "@/hooks/useEntitlement";
import { ScreenSaver } from "@/components/ScreenSaver";

const nav = [
  { key: "overview", path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "library", path: "/library", label: "Library", icon: BookOpen },
  { key: "assessment", path: "/assessment", label: "Assessment", icon: Sparkles },
  { key: "careers", path: "/career-pathways", label: "Career Pathways", icon: Compass },
  { key: "institutions", path: "/institutions", label: "Institutions", icon: Landmark },
  { key: "scholarships", path: "/scholarships", label: "Scholarships", icon: GraduationCap, need: "pro" },
  { key: "portfolio", path: "/portfolio", label: "Portfolio", icon: UserRound },
  { key: "saved", path: "/saved-items", label: "Saved", icon: Bookmark },
  { key: "subscription", path: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
  { key: "settings", path: "/settings", label: "Settings", icon: Settings },
] as { key: string; path: string; label: string; icon: any; need?: "basic" | "growth" | "pro" }[];

export function UserLayout({ children, activeKey }: { children: React.ReactNode; activeKey: string }) {
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const signOut = useApp((s) => s.signOut);
  const { hasAccess, ready: planReady } = useEntitlement();
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [screenSaverOpen, setScreenSaverOpen] = useState(false);

  // Automatic screen saver trigger after 2 minutes of idle inactivity
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const IDLE_TIMEOUT_MS = 2 * 60 * 1000;

    const resetTimer = () => {
      if (screenSaverOpen) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        setScreenSaverOpen(true);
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

  /** Premium destinations prompt for the right plan before navigating. */
  const go = (item: { path: string; label: string; need?: string }) => {
    if (item.need && !planReady) return;
    if (item.need && !hasAccess(item.need as "basic" | "growth" | "pro")) {
      navigate("/dashboard/subscription");
      return;
    }
    navigate(item.path);
  };

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="space-y-1">
      {nav.map((item) => {
        const locked = !!item.need && planReady && !hasAccess(item.need);
        const pendingPlan = !!item.need && !planReady;
        return (
          <button
            key={item.key}
            onClick={() => {
              go(item);
              onPick?.();
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              activeKey === item.key
                ? "bg-[#5B3E96] text-white"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <item.icon className="h-4 w-4" />
            <span className="flex-1 text-left">{item.label}</span>
            {pendingPlan ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin opacity-60" />
            ) : (
              locked && <Lock className="h-3.5 w-3.5 opacity-70" />
            )}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF6F0]">
      {/* Sidebar for Desktop */}
      <aside className="fixed hidden h-full w-64 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-4 flex items-center justify-between px-2">
          <Logo />
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              title="Submit Feedback"
              onClick={() => setFeedbackOpen(true)}
              className="h-8 w-8 text-[#5B3E96] hover:bg-purple-50"
            >
              <MessageSquare className="h-4 w-4" />
            </Button>
            <LanguageSelector variant="outline" />
            <NotificationBell />
          </div>
        </div>
        <NavList />
        <div className="mt-auto border-t pt-4 space-y-1">
          <p className="truncate px-3 text-xs text-muted-foreground">
            {user?.name} · {user?.adesuaId}
          </p>
          <Button
            variant="ghost"
            size="sm"
            title="Lock Screen Saver"
            onClick={() => setScreenSaverOpen(true)}
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground"
          >
            <Lock className="mr-2 h-3.5 w-3.5 text-amber-500" /> Lock Screen Saver
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-xs text-muted-foreground hover:text-foreground"
            onClick={() => {
              signOut("manual");
              navigate("/");
            }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Header Mobile Menu */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
        <Logo size={30} />
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="icon"
            title="Submit Feedback"
            onClick={() => setFeedbackOpen(true)}
            className="h-8 w-8 text-[#5B3E96] hover:bg-purple-50"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            title="Lock Screen Saver"
            onClick={() => setScreenSaverOpen(true)}
            className="h-8 w-8 text-amber-600 hover:bg-amber-50"
          >
            <Lock className="h-4 w-4" />
          </Button>
          <LanguageSelector variant="outline" />
          <NotificationBell />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4">
              <div className="mb-6 mt-2">
                <Logo />
              </div>
              <NavList onPick={() => setOpen(false)} />
              <div className="mt-4 border-t pt-2 space-y-1">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-xs"
                  onClick={() => {
                    setOpen(false);
                    setScreenSaverOpen(true);
                  }}
                >
                  <Lock className="mr-2 h-4 w-4 text-amber-500" /> Lock Screen Saver
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-xs"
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

      <main className="flex-1 p-5 pt-20 md:ml-64 md:p-8 overflow-y-auto min-h-screen">
        {children}
      </main>

      <FeedbackModal open={feedbackOpen} onOpenChange={setFeedbackOpen} />
      <ScreenSaver open={screenSaverOpen} onUnlock={() => setScreenSaverOpen(false)} />
    </div>
  );
}
