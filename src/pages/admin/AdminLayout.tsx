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

  GraduationCap,
  Sparkles,
  Megaphone,
  LineChart,
  Bell,
  Settings,
  LogOut,
  Menu,
} from "lucide-react";
import { useState } from "react";

const nav = [
  { key: "overview", path: "/admin", label: "Overview", icon: LayoutDashboard },
  { key: "analytics", path: "/admin/analytics", label: "Analytics", icon: LineChart },
  { key: "users", path: "/admin/users", label: "Users & Approvals", icon: Users },
  { key: "materials", path: "/admin/learning-materials", label: "Learning Materials", icon: BookOpen },
  { key: "careers", path: "/admin/career-pathways", label: "Career Pathways", icon: Compass },
  { key: "institutions", path: "/admin/institutions", label: "Institutions", icon: Landmark },
  { key: "partners", path: "/admin/partners", label: "Partners & Licensing", icon: Building2 },

  { key: "scholarships", path: "/admin/scholarships", label: "Scholarships", icon: GraduationCap },
  { key: "scholarship-intel", path: "/admin/scholarship-intel", label: "Scholarship Intel", icon: Sparkles },
  { key: "announcements", path: "/admin/announcements", label: "Announcements", icon: Megaphone },
  { key: "settings", path: "/admin/settings", label: "Platform Settings", icon: Settings },
];

import { LanguageSelector } from "@/components/LanguageSelector";
import { StripeActivationPrompt } from "@/components/admin/StripeActivationPrompt";

export function AdminLayout({ children, activeKey }: { children: React.ReactNode; activeKey: string }) {
  const navigate = useNavigate();
  const admin = useApp((s) => s.users.find((u) => u.id === s.currentUserId && u.accountType === "admin"));
  const signOut = useApp((s) => s.signOut);
  const [open, setOpen] = useState(false);

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="space-y-1">
      {nav.map((item) => (
        <button
          key={item.key}
          onClick={() => {
            navigate(item.path);
            onPick?.();
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            activeKey === item.key
              ? "bg-[#5B3E96] text-white"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#FAF6F0]">
      {/* Sidebar for Desktop */}
      <aside className="fixed hidden h-full w-64 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-4 flex items-center justify-between px-2">
          <Logo to="/admin" />
          <LanguageSelector variant="outline" />
        </div>
        <NavList />
        <div className="mt-auto border-t pt-4">
          <p className="truncate px-3 text-xs text-muted-foreground">
            {admin?.name || "System Administrator"}
          </p>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start text-muted-foreground hover:text-foreground"
            onClick={() => {
              signOut();
              navigate("/");
            }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      {/* Header Mobile Menu */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
        <Logo size={30} to="/admin" />
        <div className="flex items-center gap-2">
          <LanguageSelector variant="outline" />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72 p-4">
              <div className="mb-6 mt-2 flex items-center justify-between">
                <Logo to="/admin" />
              </div>
              <NavList onPick={() => setOpen(false)} />
              <Button
                variant="ghost"
                className="mt-4 w-full justify-start"
                onClick={() => {
                  signOut();
                  navigate("/");
                }}
              >
                <LogOut className="mr-2 h-4 w-4" /> Sign out
              </Button>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      <main className="flex-1 p-5 pt-20 md:ml-64 md:p-8 overflow-y-auto min-h-screen">
        <StripeActivationPrompt />
        {children}
      </main>
    </div>
  );
}
