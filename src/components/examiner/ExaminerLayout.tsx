import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useExaminer } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";
import { useDashboardTheme } from "@/hooks/useDashboardTheme";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import logo from "@/assets/adesua-logo.png";
import {
  LayoutDashboard,
  FileSpreadsheet,
  Camera,
  UploadCloud,
  CheckSquare,
  Sparkles,
  Award,
  CreditCard,
  History,
  Settings,
  LogOut,
  UserCheck,
  Building2,
  Sliders,
  Palette,
  Moon,
  Sun,
  Send,
  Menu,
  X,
} from "lucide-react";

interface ExaminerLayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function ExaminerLayout({
  children,
  title,
  subtitle,
  actions,
}: ExaminerLayoutProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const testMode = useApp((s) => s.settings.testMode);
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const currentOrg = useExaminer((s) => s.currentOrganization);
  const currentSub = useExaminer((s) => s.currentSubscription);
  const logoutExaminer = useExaminer((s) => s.logoutExaminer);

  // Mobile drawer state
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // School Customization State with LocalStorage Persistence
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [schoolName, setSchoolName] = useState(
    currentOrg?.name || localStorage.getItem("adesua_examiner_school_name") || "School Organization"
  );
  const [schoolMotto, setSchoolMotto] = useState(
    localStorage.getItem("adesua_examiner_school_motto") || "Excellence & Knowledge"
  );
  const [themeColor, setThemeColor] = useState(
    localStorage.getItem("adesua_examiner_theme_color") || "#5B3E96"
  );

  useEffect(() => {
    try {
      localStorage.setItem("adesua_examiner_school_name", schoolName);
      localStorage.setItem("adesua_examiner_school_motto", schoolMotto);
      localStorage.setItem("adesua_examiner_theme_color", themeColor);
    } catch {}
  }, [schoolName, schoolMotto, themeColor]);

  const roleLabels: Record<string, string> = {
    platform_manager: "Platform Manager",
    chief_examiner: "Chief Examiner",
    examiner: "Subject Examiner",
    scanner_operator: "Scanner Operator",
    moderator: "Senior Moderator",
    results_officer: "Results Officer",
  };

  const navItems = [
    { label: "Dashboard", path: "/examiner/workspace", icon: LayoutDashboard, roles: [] },
    { label: "Examinations", path: "/examiner/exams", icon: FileSpreadsheet, roles: ["chief_examiner", "platform_manager", "results_officer"] },
    { label: "Script Capture", path: "/examiner/capture", icon: Camera, roles: ["scanner_operator", "chief_examiner", "examiner", "platform_manager"] },
    { label: "Batch Upload", path: "/examiner/batch-upload", icon: UploadCloud, roles: ["scanner_operator", "chief_examiner", "platform_manager"] },
    { label: "Marker Portal", path: "/examiner/marker", icon: CheckSquare, roles: ["examiner", "moderator", "chief_examiner", "platform_manager"] },
    { label: "Marking Engine", path: "/examiner/marking", icon: CheckSquare, roles: ["examiner", "chief_examiner", "platform_manager"] },
    { label: "Moderation", path: "/examiner/moderation", icon: Sparkles, roles: ["moderator", "chief_examiner", "platform_manager"] },
    { label: "Results Release", path: "/examiner/results", icon: Award, roles: ["results_officer", "chief_examiner", "platform_manager"] },
    { label: "Script Delivery", path: "/examiner/delivery", icon: Send, roles: [] },
    { label: "Subscriptions", path: "/examiner/subscriptions", icon: CreditCard, roles: ["chief_examiner", "platform_manager"] },
    { label: "Audit History", path: "/examiner/audit", icon: History, roles: ["chief_examiner", "platform_manager", "moderator"] },
    { label: "Platform Console", path: "/examiner/admin", icon: Settings, roles: ["platform_manager"] },
  ];

  const { theme, toggleTheme, isDark } = useDashboardTheme("examiner");

  const handleLogout = (e?: React.MouseEvent) => {
    e?.preventDefault();
    e?.stopPropagation();
    setMobileMenuOpen(false);
    logoutExaminer();
    navigate("/examiner/auth", { replace: true });
  };

  return (
    <div className={`dashboard-theme flex min-h-screen bg-background text-foreground font-sans antialiased ${theme === "dark" ? "dark" : ""}`}>
      {/* Dynamic Theme Injector for Examiner Subsystem */}
      <style>{`
        :root {
          --examiner-primary: ${themeColor};
        }
        .examiner-active-nav {
          background-color: ${themeColor} !important;
        }
        .examiner-theme-bg {
          background-color: ${themeColor} !important;
        }
        .examiner-theme-text {
          color: ${themeColor} !important;
        }
        .examiner-theme-border {
          border-color: ${themeColor} !important;
        }
      `}</style>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-950/70 z-40 md:hidden backdrop-blur-xs"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside className={`fixed md:sticky md:top-0 inset-y-0 left-0 z-50 w-64 bg-[#0F172A] text-slate-100 flex flex-col h-screen shadow-xl shrink-0 transition-transform duration-200 md:translate-x-0 ${
        mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="flex-1 overflow-y-auto p-4 space-y-6 min-h-0">
          {/* Logo & Brand Header */}
          <div className="p-3 bg-slate-900/80 rounded-2xl border border-slate-800 space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src={logo}
                alt="Adesua logo"
                className="h-9 w-9 rounded-full object-cover shadow-sm border border-purple-400/30 shrink-0"
              />
              <div className="text-left">
                <span className="font-serif text-base font-extrabold text-white block leading-tight">
                  Adesua
                </span>
                <span className="text-[11px] text-purple-300 font-sans tracking-wide lowercase block">
                  examiner system
                </span>
              </div>
            </div>

            {/* School / Institution Account Card */}
            {(currentOrg || schoolName) && (
              <div className="pt-2 border-t border-slate-800 text-left space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                    Subscribed School
                  </span>
                  {(currentExaminer?.role === "chief_examiner" || currentExaminer?.role === "platform_manager") && (
                    <button
                      onClick={() => setCustomizeOpen(true)}
                      className="text-[9px] font-bold text-purple-300 hover:text-white flex items-center gap-1"
                    >
                      <Sliders className="h-3 w-3" /> Theme
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white font-bold">
                  <Building2 className="h-3.5 w-3.5 text-purple-400 shrink-0" style={{ color: themeColor }} />
                  <span className="truncate">{schoolName}</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Term Status:</span>
                  {(() => {
                    const isSubActive =
                      currentSub?.status === "active" ||
                      currentOrg?.subscriptionStatus === "active";
                    if (isSubActive) {
                      return (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[9px]">
                          ACTIVE
                        </Badge>
                      );
                    }
                    if (testMode) {
                      return (
                        <Badge className="bg-purple-500/20 text-purple-300 border-purple-500/40 text-[9px]">
                          TEST MODE
                        </Badge>
                      );
                    }
                    if (currentSub?.status === "expired" || currentOrg?.subscriptionStatus === "expired") {
                      return (
                        <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/40 text-[9px]">
                          EXPIRED
                        </Badge>
                      );
                    }
                    return (
                      <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[9px]">
                        NO PLAN
                      </Badge>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Navigation Links (Filtered by Role) */}
          <nav className="space-y-1 text-left">
            {navItems.map((item) => {
              const active = location.pathname === item.path;
              const hasRole = item.roles.length === 0 || (currentExaminer && item.roles.includes(currentExaminer.role));
              if (!hasRole) return null;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  style={active ? { backgroundColor: themeColor } : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    active
                      ? "text-white shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/80 hover:text-white"
                  }`}
                >
                  <item.icon className={`h-4 w-4 ${active ? "text-white" : "text-slate-400"}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Direct Navigation Panel Sign Out Tab */}
            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-all text-left cursor-pointer border border-rose-900/30 mt-2"
            >
              <LogOut className="h-4 w-4 text-rose-400 shrink-0" />
              <span>Sign Out</span>
            </button>
          </nav>
        </div>

        {/* User Operator Card & Logout */}
        <div className="p-4 border-t border-slate-800 bg-[#0F172A] shrink-0 text-left space-y-3">
          {currentExaminer && (
            <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 space-y-1">
              <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">
                Authorized Staff Operator
              </div>
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-purple-400 shrink-0" style={{ color: themeColor }} />
                <span className="font-bold text-xs text-white truncate">{currentExaminer.name}</span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="font-mono text-purple-300" style={{ color: themeColor }}>{currentExaminer.examinerId}</span>
                <span className="capitalize text-slate-300 font-semibold">
                  {roleLabels[currentExaminer.role] || currentExaminer.role}
                </span>
              </div>
            </div>
          )}

          <Button
            type="button"
            variant="ghost"
            onClick={handleLogout}
            className="w-full text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 bg-slate-900/60 border border-rose-900/40 text-xs font-bold flex items-center justify-start gap-2 py-2.5 px-3 rounded-xl transition-colors shadow-xs cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-rose-400 shrink-0" />
            <span>Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-card/90 backdrop-blur-md border-b border-border px-4 md:px-6 py-3 md:py-4 flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-3 text-left">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden h-9 w-9 text-foreground shrink-0"
              title="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
            <div>
              <h1 className="text-lg md:text-xl font-bold font-serif text-foreground tracking-tight">{title}</h1>
              {subtitle && <p className="text-[11px] md:text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={toggleTheme} title={isDark ? "Use light examiner theme" : "Use dark examiner theme"} className="h-9 w-9">
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="md:hidden border-rose-200 dark:border-rose-900/50 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold flex items-center gap-1.5 h-9 px-2.5 cursor-pointer z-10 shrink-0"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
              <span className="text-xs font-bold">Sign Out</span>
            </Button>
            {actions}
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 md:p-8 flex-1 space-y-6">{children}</main>

        {/* Footer */}
        <footer className="border-t border-border bg-card py-4 px-6 text-xs text-muted-foreground text-left flex justify-between items-center">
          <span>© 2026 Adesua Examiner System. Confidential Examination Subsystem.</span>
          <span>School Code: {currentOrg?.code || "INSTITUTION-ORG"}</span>
        </footer>
      </div>

      {/* SCHOOL BRANDING & THEME CUSTOMIZATION DIALOG */}
      <Dialog open={customizeOpen} onOpenChange={setCustomizeOpen}>
        <DialogContent className="sm:max-w-md bg-card text-card-foreground p-6 rounded-3xl text-left">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold flex items-center gap-2">
              <Palette className="h-5 w-5 text-purple-600" style={{ color: themeColor }} /> Customize School Workspace Theme
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Personalize your school workspace theme color and institutional profile.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-foreground">School / Institution Name</Label>
              <Input
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                className="text-xs font-bold"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-foreground">School Motto</Label>
              <Input
                value={schoolMotto}
                onChange={(e) => setSchoolMotto(e.target.value)}
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-foreground">Primary Brand Theme Color</Label>
              <div className="flex items-center gap-3 pt-1">
                {["#5B3E96", "#1E3A8A", "#065F46", "#831843", "#9A3412"].map((c) => (
                  <button
                    key={c}
                    onClick={() => setThemeColor(c)}
                    style={{ backgroundColor: c }}
                    className={`h-8 w-8 rounded-full border-2 transition-all ${
                      themeColor === c ? "border-slate-900 scale-110 shadow-md" : "border-transparent"
                    }`}
                  />
                ))}
              </div>
            </div>

            <Button
              onClick={() => {
                setCustomizeOpen(false);
              }}
              style={{ backgroundColor: themeColor }}
              className="w-full text-white font-bold text-xs py-3 rounded-xl shadow-md mt-2"
            >
              Apply Theme & School Settings
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default ExaminerLayout;
