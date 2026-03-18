import { Bell, CheckCircle } from "lucide-react";

type Notification = {
  id: string;
  type: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
};

interface NotificationListProps {
  notifications: Notification[];
  onMarkRead: (id: string) => void;
}

export function NotificationList({ notifications, onMarkRead }: NotificationListProps) {
  return (
    <div className="bg-card rounded-2xl border border-border/50 shadow-card overflow-hidden">
      <div className="p-4 border-b border-border/50 flex items-center justify-between">
        <h3 className="font-semibold text-foreground flex items-center gap-2">
          <Bell className="h-4 w-4" /> Notifications
        </h3>
      </div>
      <div className="divide-y divide-border/50">
        {notifications.map((n) => (
          <div key={n.id} className={`p-4 ${!n.read ? "bg-gold/5" : ""}`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-foreground">{n.title}</p>
                <p className="text-xs text-muted-foreground mt-1">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-2">{n.timestamp}</p>
              </div>
              {!n.read && (
                <button onClick={() => onMarkRead(n.id)} className="shrink-0" title="Mark as read">
                  <CheckCircle className="h-4 w-4 text-gold hover:text-gold-light" />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
