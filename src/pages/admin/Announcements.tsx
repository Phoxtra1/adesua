import { useState } from "react";
import { useApp, uid, now } from "@/lib/store";
import type { Announcement } from "@/lib/types";
import { AdminLayout } from "./AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Trash } from "lucide-react";
import { toast } from "sonner";

export default function AdminAnnouncements() {
  const rawAnn = useApp((s) => s.announcements);
  const announcements = Array.isArray(rawAnn) ? rawAnn : [];
  const saveAnn = useApp((s) => s.saveAnnouncement);
  const deleteAnn = useApp((s) => s.removeAnnouncement);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [audience, setAudience] = useState("all");
  const [status, setStatus] = useState<"draft" | "published" | "scheduled">("published");
  const [scheduledFor, setScheduledFor] = useState("");

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      toast.error("Title and Announcement message body are required.");
      return;
    }

    const payload: Announcement = {
      id: uid(),
      title,
      body,
      audience: audience === "all" ? "all" : [audience],
      status,
      scheduledFor: status === "scheduled" ? scheduledFor : undefined,
      createdAt: now(),
    };


    try {
      await saveAnn(payload);
      toast.success(`Announcement successfully ${status === "published" ? "broadcast" : "saved"}!`);
      setTitle("");
      setBody("");
      setScheduledFor("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save this announcement.");
    }
  };

  return (
    <AdminLayout activeKey="announcements">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">Announcements & Notifications</h1>
        <p className="text-sm text-muted-foreground mt-1">Broadcast direct message alerts, system updates, and scheduled notifications</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Creation Form */}
        <div className="surface p-6 rounded-2xl border bg-card lg:col-span-2 space-y-4 shadow-sm">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Broadcast Composer</h2>

          <form onSubmit={handlePublish} className="space-y-4 text-xs">
            <div className="space-y-1">
              <Label htmlFor="ann-title" className="font-bold">Broadcast Title *</Label>
              <Input id="ann-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Scheduled System Downtime Alert" className="h-10 text-xs" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="ann-body" className="font-bold">Broadcast Message Body *</Label>
              <Textarea id="ann-body" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your announcement detail or notification brief here..." className="min-h-[100px]" />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="ann-aud" className="font-bold">Target Audience</Label>
                <select id="ann-aud" value={audience} onChange={(e) => setAudience(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="all">All Platform Users</option>
                  <option value="learners">Learners Only</option>
                  <option value="examiners">Examiners & Subscribed Institutions</option>
                  <option value="referrers">Referrers & Affiliates</option>
                  <option value="JHS">JHS Cohorts</option>
                  <option value="SHS">SHS Cohorts</option>
                  <option value="Tertiary">Tertiary Cohorts</option>
                </select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="ann-status" className="font-bold">Dispatch Status</Label>
                <select id="ann-status" value={status} onChange={(e: any) => setStatus(e.target.value)} className="w-full h-10 px-3 border rounded-md bg-background">
                  <option value="published">Broadcast Immediately</option>
                  <option value="scheduled">Schedule For Later</option>
                  <option value="draft">Save Draft</option>
                </select>
              </div>

              {status === "scheduled" && (
                <div className="space-y-1">
                  <Label htmlFor="ann-date" className="font-bold">Scheduled Dispatch Date</Label>
                  <Input id="ann-date" type="datetime-local" value={scheduledFor} onChange={(e) => setScheduledFor(e.target.value)} className="h-10 text-xs" />
                </div>
              )}
            </div>

            <Button type="submit" className="action-bg text-xs font-bold px-6 py-2">
              Dispatch Broadcast
            </Button>
          </form>
        </div>

        {/* History / Active list */}
        <div className="surface p-6 rounded-2xl border bg-card space-y-4 max-h-[550px] overflow-y-auto shadow-sm">
          <h2 className="font-bold font-serif text-sm border-b pb-2 text-slate-900">Broadcast History</h2>

          {announcements.length === 0 ? (
            <p className="text-xs text-muted-foreground">No broadcasts cataloged.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="p-3 bg-slate-50 border rounded-xl space-y-1.5 text-[11px] relative">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-slate-800 line-clamp-1">{a.title}</p>
                    <button
                      onClick={async () => {
                        if (confirm("Delete this broadcast?")) {
                          try {
                            await deleteAnn(a.id);
                            toast.success("Broadcast removed.");
                          } catch (error) {
                            toast.error(error instanceof Error ? error.message : "Could not remove broadcast.");
                          }
                        }
                      }}
                      className="text-rose-600 hover:text-rose-800"
                    >
                      <Trash className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-muted-foreground line-clamp-2">{a.body}</p>
                  <div className="flex items-center justify-between text-[9px] text-muted-foreground pt-1 border-t">
                    <span className="uppercase font-bold tracking-wider">{a.status}</span>
                    <span>{new Date(a.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
