import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { LANGUAGE_LABELS, type LangCode } from "@/lib/i18n";
import { Logo } from "@/components/site/Logo";
import { DipaWidget } from "@/components/site/DipaWidget";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Bell,
  Bookmark,
  BookOpen,
  Compass,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Landmark,
  LogOut,
  Menu,
  Settings,
  Sparkles,
  UserRound,
} from "lucide-react";
import {
  Assessment,
  Careers,
  Institutions,
  Library,
  Overview,
  Portfolio,
  SavedItems,
  Scholarships,
  SectionHeader,
  Subscription,
} from "@/components/user/sections";

type Key =
  | "overview"
  | "library"
  | "assessment"
  | "careers"
  | "institutions"
  | "scholarships"
  | "portfolio"
  | "saved"
  | "subscription"
  | "notifications"
  | "settings";

const nav: { key: Key; label: string; icon: React.ElementType }[] = [
  { key: "overview", label: "Dashboard", icon: LayoutDashboard },
  { key: "library", label: "Library", icon: BookOpen },
  { key: "assessment", label: "Assessment", icon: Sparkles },
  { key: "careers", label: "Career pathways", icon: Compass },
  { key: "institutions", label: "Institutions", icon: Landmark },
  { key: "scholarships", label: "Scholarships", icon: GraduationCap },
  { key: "portfolio", label: "Portfolio", icon: UserRound },
  { key: "saved", label: "Saved", icon: Bookmark },
  { key: "subscription", label: "Subscription", icon: CreditCard },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "settings", label: "Settings", icon: Settings },
];

function Notifications() {
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const items = useApp((s) =>
    s.notifications.filter(
      (n) => n.audience === "all" || n.audience === user.id,
    ),
  );
  const markRead = useApp((s) => s.markRead);
  return (
    <div>
      <SectionHeader title="Notifications" subtitle="Updates from Adesua" />
      {items.length === 0 ? (
        <div className="surface p-10 text-center text-sm text-muted-foreground">
          You have no notifications.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`surface p-5 ${n.read ? "opacity-70" : ""}`}
              onClick={() => markRead(n.id)}
            >
              <div className="flex items-center justify-between">
                <p className="font-semibold">{n.title}</p>
                <span className="text-xs text-muted-foreground">
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function UserSettings() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  return (
    <div>
      <SectionHeader title="Settings" subtitle="Preferences for your account" />
      <div className="surface max-w-xl space-y-5 p-6">
        <div className="space-y-1.5">
          <Label>Language</Label>
          <Select
            value={settings.language}
            onValueChange={(v) => setSettings({ language: v as LangCode })}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(LANGUAGE_LABELS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-between">
          <Label>Dark mode</Label>
          <Switch
            checked={settings.theme === "dark"}
            onCheckedChange={(v) => setSettings({ theme: v ? "dark" : "light" })}
          />
        </div>
        <div className="flex items-center justify-between">
          <Label>Notifications</Label>
          <Switch
            checked={settings.notifications}
            onCheckedChange={(v) => setSettings({ notifications: v })}
          />
        </div>
        <div className="rounded-xl bg-muted p-4 text-sm">
          <p className="font-semibold">Account</p>
          <p className="mt-1 font-mono text-muted-foreground">
            {user.adesuaId} · recovery {user.recoveryCode}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const user = useApp((s) => s.users.find((u) => u.id === s.currentUserId))!;
  const signOut = useApp((s) => s.signOut);
  const unread = useApp(
    (s) =>
      s.notifications.filter(
        (n) => !n.read && (n.audience === "all" || n.audience === s.currentUserId),
      ).length,
  );
  const [active, setActive] = useState<Key>("overview");
  const [open, setOpen] = useState(false);

  const render = () => {
    switch (active) {
      case "library":
        return <Library />;
      case "assessment":
        return <Assessment />;
      case "careers":
        return <Careers />;
      case "institutions":
        return <Institutions />;
      case "scholarships":
        return <Scholarships />;
      case "portfolio":
        return <Portfolio />;
      case "saved":
        return <SavedItems />;
      case "subscription":
        return <Subscription />;
      case "notifications":
        return <Notifications />;
      case "settings":
        return <UserSettings />;
      default:
        return <Overview />;
    }
  };

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="space-y-1">
      {nav.map((item) => (
        <button
          key={item.key}
          onClick={() => {
            setActive(item.key);
            onPick?.();
          }}
          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            active === item.key
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted hover:text-foreground"
          }`}
        >
          <item.icon className="h-4 w-4" />
          {item.label}
          {item.key === "notifications" && unread > 0 && (
            <Badge className="ml-auto bg-action text-action-foreground">
              {unread}
            </Badge>
          )}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="fixed hidden h-full w-64 flex-col border-r bg-card p-4 md:flex">
        <div className="mb-6 px-2">
          <Logo />
        </div>
        <NavList />
        <div className="mt-auto border-t pt-4">
          <p className="truncate px-3 text-xs text-muted-foreground">
            {user.name} · {user.adesuaId}
          </p>
          <Button
            variant="ghost"
            className="mt-2 w-full justify-start"
            onClick={() => {
              signOut();
              navigate("/");
            }}
          >
            <LogOut className="mr-2 h-4 w-4" /> Sign out
          </Button>
        </div>
      </aside>

      <div className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
        <Logo size={30} />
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

      <main className="flex-1 p-5 pt-20 md:ml-64 md:p-8">{render()}</main>
      <DipaWidget />
    </div>
  );
}
