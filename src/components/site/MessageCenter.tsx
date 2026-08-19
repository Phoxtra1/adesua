import { useState } from "react";
import { useApp } from "@/lib/store";
import type { Notification } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FileUp, MessageSquare, Inbox } from "lucide-react";
import { toast } from "sonner";

/**
 * Shared message thread dialog. Learners read an administrator message here and
 * can reply with text plus supporting document uploads. Replies are pushed back
 * to the admin user review queue and move the profile back to "pending".
 */
export function MessageDialog({
  notification,
  onOpenChange,
  allowReply = true,
}: {
  notification: Notification | null;
  onOpenChange: (open: boolean) => void;
  allowReply?: boolean;
}) {
  const respond = useApp((s) => s.respondToRequest);
  const [message, setMessage] = useState("");
  const [docs, setDocs] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const canReply =
    allowReply && !!notification && notification.audience !== "all";

  const send = async () => {
    if (!notification) return;
    if (!message.trim() && docs.length === 0) {
      toast.error("Add a reply message or attach a document.");
      return;
    }
    setSubmitting(true);
    try {
      await respond(notification.id, message, docs);
      setMessage("");
      setDocs([]);
      toast.success("Reply sent to the review team.");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || "Failed to send reply");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={!!notification} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">{notification?.title}</DialogTitle>
          <DialogDescription className="text-[11px]">
            {notification && new Date(notification.createdAt).toLocaleString()}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border bg-muted/40 p-4 text-sm leading-relaxed text-foreground">
          {notification?.body}
        </div>

        {notification?.requiredDocuments && notification.requiredDocuments.length > 0 && (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {notification.requiredDocuments.map((doc) => (
              <div
                key={doc}
                className="flex items-center gap-2 rounded-lg border bg-card px-2.5 py-1.5 text-xs font-medium"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-action" />
                {doc}
              </div>
            ))}
          </div>
        )}

        {notification?.response && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
            <p className="font-bold text-emerald-700">Your reply</p>
            <p className="mt-1 text-muted-foreground">{notification.response.message}</p>
          </div>
        )}

        {canReply && (
          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold">Reply to administrator</label>
              <Textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your response..."
                className="min-h-[90px]"
              />
            </div>

            <div
              className="relative cursor-pointer rounded-xl border border-dashed p-4 text-center transition-colors hover:bg-muted/50"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (e.dataTransfer.files) setDocs((d) => [...d, ...Array.from(e.dataTransfer.files)]);
              }}
            >
              <input
                type="file"
                multiple
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(e) => e.target.files && setDocs((d) => [...d, ...Array.from(e.target.files!)])}
              />
              <FileUp className="mx-auto mb-1.5 h-5 w-5 text-muted-foreground" />
              <p className="text-xs font-bold">Attach documents</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">PDF, JPEG, PNG up to 10MB</p>
            </div>

            {docs.length > 0 && (
              <div className="space-y-1.5 rounded-lg border bg-card p-3">
                {docs.map((d, i) => (
                  <div key={i} className="flex items-center justify-between rounded-md bg-muted/60 px-2 py-1.5 text-xs">
                    <span className="max-w-[220px] truncate font-medium">{d.name}</span>
                    <button
                      type="button"
                      className="px-1 font-bold text-rose-600"
                      onClick={() => setDocs((c) => c.filter((_, idx) => idx !== i))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            <Button className="w-full" disabled={submitting} onClick={send}>
              <MessageSquare className="mr-2 h-4 w-4" />
              {submitting ? "Sending reply..." : "Send reply to administrator"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Inbox list used on the pending screen and inside the dashboard bell. */
export function MessageList({
  items,
  onOpen,
  empty = "No messages yet.",
}: {
  items: Notification[];
  onOpen: (n: Notification) => void;
  empty?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-6 text-center">
        <Inbox className="h-5 w-5 text-muted-foreground" />
        <p className="text-xs text-muted-foreground">{empty}</p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((n) => (
        <li key={n.id}>
          <button
            onClick={() => onOpen(n)}
            className={`w-full rounded-xl border p-3 text-left transition-colors hover:bg-muted/60 ${
              n.read ? "bg-card" : "border-[#5B3E96]/30 bg-[#5B3E96]/5"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-bold">{n.title}</p>
              <div className="flex shrink-0 items-center gap-2">
                {!n.read && <Badge className="h-4 px-1.5 text-[9px]">New</Badge>}
                <time className="text-[10px] text-muted-foreground">
                  {new Date(n.createdAt).toLocaleDateString()}
                </time>
              </div>
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] text-muted-foreground">{n.body}</p>
          </button>
        </li>
      ))}
    </ul>
  );
}
