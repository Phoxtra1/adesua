import { useState } from "react";
import { useApp } from "@/lib/store";
import type { Notification } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Bell } from "lucide-react";
import { MessageDialog, MessageList } from "./MessageCenter";

export function NotificationBell() {
  const currentUserId = useApp((s) => s.currentUserId);
  const notifications = useApp((s) => s.notifications);
  const markRead = useApp((s) => s.markRead);
  const [active, setActive] = useState<Notification | null>(null);
  const [open, setOpen] = useState(false);

  const items = notifications.filter(
    (n) => n.audience === "all" || n.audience === currentUserId,
  );
  const unread = items.filter((n) => !n.read).length;

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon" className="relative h-8 w-8" aria-label="Notifications">
            <Bell className="h-4 w-4" />
            {unread > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-action px-1 text-[9px] font-bold text-action-foreground">
                {unread}
              </span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-80 p-3">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Notifications
          </p>
          <div className="max-h-80 overflow-y-auto pr-1">
            <MessageList
              items={items}
              empty="You have no notifications."
              onOpen={(n) => {
                setActive(n);
                setOpen(false);
                if (!n.read) void markRead(n.id);
              }}
            />
          </div>
        </PopoverContent>
      </Popover>

      <MessageDialog
        notification={active}
        allowReply={false}
        onOpenChange={(o) => !o && setActive(null)}
      />
    </>
  );
}
