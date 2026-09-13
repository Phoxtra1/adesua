import { useApp } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Bell, ShieldCheck, HelpCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function UserNotifications() {
  const currentUser = useApp((s) => s.currentUser());
  const user = currentUser;
  const items = useApp((s) =>
    s.notifications.filter((n) => n.audience === "all" || (user?.id && n.audience === user.id)),
  );
  const markRead = useApp((s) => s.markRead);

  return (
    <UserLayout activeKey="notifications">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="display text-2xl font-semibold text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">Systems broadcasts, profiling reports, and messaging alerts</p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 border border-dashed rounded-2xl bg-card min-h-[250px]">
          <Bell className="h-8 w-8 text-muted-foreground animate-bounce mb-3" />
          <h3 className="text-sm font-bold text-slate-800">No alerts to show</h3>
          <p className="text-xs text-muted-foreground mt-0.5">We will notify you when system events or updates occur.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((n) => (
            <div
              key={n.id}
              className={`surface p-5 rounded-2xl border bg-card flex flex-col justify-between transition-all relative ${
                n.read ? "opacity-75 border-slate-100" : "border-[#5B3E96]/20 bg-[#5B3E96]/5"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <Badge variant={n.read ? "secondary" : "default"} className="text-[9px] uppercase tracking-wider font-bold">
                      {n.read ? "Read" : "New"}
                    </Badge>
                    <p className="text-xs font-bold text-foreground">{n.title}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed max-w-2xl">{n.body}</p>
              </div>

              {!n.read && (
                <div className="mt-4 flex justify-end">
                  <Button size="sm" variant="ghost" className="text-xs text-[#5B3E96] hover:text-[#5B3E96] hover:bg-[#5B3E96]/5" onClick={() => markRead(n.id)}>
                    Mark as Read
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </UserLayout>
  );
}
