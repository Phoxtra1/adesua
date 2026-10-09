import { useApp } from "@/lib/store";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Logo } from "@/components/site/Logo";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Compass,
  Landmark,
  Building2,
  School,
  GraduationCap,
  Megaphone,
  LineChart,
  Settings,
  LogOut,
  Menu,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Video,
  Share2,
  CreditCard,
  Tag,
  Moon,
  Sun,
} from "lucide-react";
import { useState } from "react";
import { useDashboardTheme } from "@/hooks/useDashboardTheme";
import { SyncStatusBadge } from "@/components/site/SyncStatusBadge";

const nav = [
  { key: "overview", path: "/admin", label: "Overview", icon: LayoutDashboard },
  { key: "analytics", path: "/admin/analytics", label: "Analytics", icon: LineChart },
  { key: "billing", path: "/admin/subscriptions", label: "Managed Subscriptions", icon: CreditCard },
  { key: "discount", path: "/admin/discount", label: "Discount", icon: Tag },
  { key: "users", path: "/admin/users", label: "Users & Approvals", icon: Users },
  { key: "examiners", path: "/admin/examiners", label: "Examiner System", icon: ShieldCheck },
  { key: "referrals", path: "/admin/referrals", label: "Referral & Finance", icon: Share2 },
  { key: "formula", path: "/admin/formula", label: "Formula System", icon: BookOpen },
  { key: "feedback", path: "/admin/feedback", label: "User Feedback", icon: MessageSquare },
  { key: "demo-video", path: "/admin/demo-video", label: "Demo Video", icon: Video },
  { key: "materials", path: "/admin/learning-materials", label: "Learning Materials", icon: BookOpen },
  { key: "careers", path: "/admin/career-pathways", label: "Career & Intel", icon: Compass },
  { key: "institutions", path: "/admin/institutions", label: "Institutions & Intel", icon: School },
  { key: "opportunities", path: "/admin/opportunities", label: "Opportunities & Intel", icon: Landmark },
  { key: "scholarships", path: "/admin/scholarships", label: "Scholarships & Intel", icon: GraduationCap },
  { key: "announcements", path: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { key: "settings", path: "/admin/settings", label: "Platform Settings", icon: Settings },
];

export function AdminLayout({ children, activeKey }: { children: React.ReactNode; activeKey: string }) {
  const navigate = useNavigate();
  const admin = useApp((s) => s.users.find((u) => u.id === s.currentUserId && u.accountType === "admin"));
  const signOut = useApp((s) => s.signOut);
  const { theme, toggleTheme, isDark } = useDashboardTheme("admin");
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  const NavList = ({ onPick, isCollapsed }: { onPick?: () => void; isCollapsed?: boolean }) => (
    <nav className="space-y-1">
      {nav.map((item) => (
        <button
          key={item.key}
          title={isCollapsed ? item.label : undefined}
          onClick={() => {
            navigate(item.path);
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
        </button>
      ))}
    </nav>
  );

  return (
    <div className={`dashboard-theme flex min-h-screen bg-background text-foreground ${theme === "dark" ? "dark" : ""}`}>
      {/* Collapsible Sidebar for Desktop */}
      <aside
        className={`fixed hidden h-full flex-col border-r bg-card p-3 md:flex transition-all duration-300 z-30 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {/* Sidebar Header */}
        <div className="mb-4 flex items-center justify-between px-2 pt-1">
          {collapsed ? (
            <div className="flex w-full items-center justify-center">
              <Logo size={32} withText={false} to="/admin" />
            </div>
          ) : (
            <Logo to="/admin" />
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

        {/* Scrollable Navigation List */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-1 custom-scrollbar">
          <NavList isCollapsed={collapsed} />
        </div>

        {/* Sidebar Footer */}
        <div className="mt-auto border-t pt-3 space-y-1">
          {!collapsed ? (
            <>
              <p className="truncate px-3 text-xs text-muted-foreground font-medium flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#5B3E96] dark:text-purple-400" />
                {admin?.name || "System Admin"}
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
            <div className="flex flex-col items-center py-1">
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

      {/* Mobile Menu Bar */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
        <Logo size={30} to="/admin" />
        <div className="flex items-center gap-2">
          <SyncStatusBadge />
          <Button variant="ghost" size="icon" onClick={toggleTheme} title={isDark ? "Use light admin theme" : "Use dark admin theme"}>
            {isDark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4 flex flex-col">
              <div className="mb-6 mt-2 flex items-center justify-between">
                <Logo to="/admin" />
              </div>
              <div className="flex-1 overflow-y-auto">
                <NavList onPick={() => setOpen(false)} />
              </div>
              <Button
                variant="ghost"
                className="mt-4 w-full justify-start text-xs"
                onClick={() => {
                  signOut("manual");
                  navigate("/");
                }}
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Main Content View with Desktop Top Bar */}
      <main
        className={`flex-1 p-5 pt-20 md:pt-6 md:p-8 overflow-y-auto min-h-screen transition-all duration-300 ${
          collapsed ? "md:ml-20" : "md:ml-64"
        }`}
      >
        {/* Desktop Top Right Menu Bar */}
        <header className="hidden md:flex items-center justify-between mb-6 pb-4 border-b border-border">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#5B3E96] dark:text-purple-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Adesua Administrative Console
            </span>
          </div>

          <div className="flex items-center gap-3">
            <SyncStatusBadge />
            <Button variant="outline" size="icon" onClick={toggleTheme} title={isDark ? "Use light admin theme" : "Use dark admin theme"} className="h-9 w-9">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                signOut("manual");
                navigate("/");
              }}
              className="h-9 text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1.5 shadow-sm"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
