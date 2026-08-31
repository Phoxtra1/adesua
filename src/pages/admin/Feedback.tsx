import { useState } from "react";
import { useApp } from "@/lib/store";
import { AdminLayout } from "./AdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { MessageSquare, Search, Filter, CheckCircle2, Clock, MessageCircle, User, Building, GraduationCap, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { UserFeedback, FeedbackCategory } from "@/lib/types";

const CATEGORY_LABELS: Record<FeedbackCategory, { label: string; class: string }> = {
  suggestion: { label: "Suggestion", class: "bg-blue-50 text-blue-700 border-blue-200" },
  complaint: { label: "Complaint", class: "bg-rose-50 text-rose-700 border-rose-200" },
  problem: { label: "Problem", class: "bg-amber-50 text-amber-700 border-amber-200" },
  feature_request: { label: "Feature Request", class: "bg-purple-50 text-[#5B3E96] border-purple-200" },
  improvement: { label: "Improvement", class: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  general: { label: "General", class: "bg-slate-100 text-slate-700 border-slate-200" },
};

export default function AdminFeedback() {
  const feedbackList = useApp((s) => s.feedbackList);
  const updateFeedbackStatus = useApp((s) => s.updateFeedbackStatus);
  const deleteFeedback = useApp((s) => s.deleteFeedback);

  const [q, setQ] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [activeFeedback, setActiveFeedback] = useState<UserFeedback | null>(null);
  const [adminNotes, setAdminNotes] = useState("");

  const filtered = feedbackList.filter((fb) => {
    const matchesQ =
      fb.subject.toLowerCase().includes(q.toLowerCase()) ||
      fb.message.toLowerCase().includes(q.toLowerCase()) ||
      fb.userName.toLowerCase().includes(q.toLowerCase()) ||
      fb.userEmail.toLowerCase().includes(q.toLowerCase());
    const matchesCat = selectedCat === "all" || fb.category === selectedCat;
    const matchesStatus = selectedStatus === "all" || fb.status === selectedStatus;
    return matchesQ && matchesCat && matchesStatus;
  });

  const handleUpdateStatus = async (status: UserFeedback["status"]) => {
    if (!activeFeedback) return;
    await updateFeedbackStatus(activeFeedback.id, status, adminNotes);
    toast.success(`Feedback status updated to ${status}`);
    setActiveFeedback(null);
    setAdminNotes("");
  };

  const handleDelete = async (id: string, subject: string) => {
    if (!confirm(`Are you sure you want to permanently delete feedback "${subject}"?`)) return;
    await deleteFeedback(id);
    toast.success("Feedback entry removed");
    if (activeFeedback?.id === id) {
      setActiveFeedback(null);
    }
  };

  return (
    <AdminLayout activeKey="feedback">
      <div className="mb-6">
        <h1 className="display text-2xl font-semibold text-[#0F172A]">User Feedback & Inquiries</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review, categorize, respond to, and manage user submissions, suggestions, complaints, and feature requests
        </p>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9 bg-card text-xs"
            placeholder="Search feedback by keyword, user name, or email..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="h-9 rounded-xl border bg-card px-3 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="all">All Categories</option>
            <option value="suggestion">Suggestions</option>
            <option value="complaint">Complaints</option>
            <option value="problem">Problems</option>
            <option value="feature_request">Feature Requests</option>
            <option value="improvement">Improvements</option>
            <option value="general">General</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="h-9 rounded-xl border bg-card px-3 text-xs font-semibold text-slate-700 shadow-sm"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>
      </div>

      {/* Submissions List */}
      {filtered.length === 0 ? (
        <div className="surface p-12 rounded-2xl border bg-card text-center space-y-3">
          <MessageSquare className="h-10 w-10 text-muted-foreground mx-auto" />
          <h3 className="font-bold text-slate-800 text-sm">No feedback submissions found</h3>
          <p className="text-xs text-muted-foreground">Real feedback submitted by users from the platform will land here.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((fb) => {
            const catInfo = CATEGORY_LABELS[fb.category] ?? CATEGORY_LABELS.general;
            return (
              <div
                key={fb.id}
                className="surface p-5 rounded-2xl border bg-card space-y-3 shadow-sm hover:border-purple-200 transition-all"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] font-bold uppercase tracking-wider ${catInfo.class}`}>
                      {catInfo.label}
                    </Badge>
                    <Badge
                      className={`text-[10px] font-bold uppercase tracking-wider border-none ${
                        fb.status === "resolved"
                          ? "bg-emerald-100 text-emerald-800"
                          : fb.status === "reviewed"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {fb.status}
                    </Badge>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-medium">
                    {new Date(fb.createdAt).toLocaleDateString()} at {new Date(fb.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif text-base font-bold text-slate-900">{fb.subject}</h3>
                  <p className="text-xs text-slate-700 leading-relaxed">{fb.message}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="flex items-center gap-1 font-semibold text-slate-800">
                      <User className="h-3.5 w-3.5 text-[#5B3E96]" /> {fb.userName} ({fb.userEmail})
                    </span>
                    {fb.userLevel && (
                      <span className="flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5 text-slate-400" /> {fb.userLevel}
                      </span>
                    )}
                    {fb.userInstitution && (
                      <span className="flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 text-slate-400" /> {fb.userInstitution}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs font-semibold border-rose-200 text-rose-600 hover:bg-rose-50 gap-1"
                      onClick={() => handleDelete(fb.id, fb.subject)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs font-semibold text-[#5B3E96] border-purple-200 hover:bg-purple-50"
                      onClick={() => {
                        setActiveFeedback(fb);
                        setAdminNotes(fb.adminNotes ?? "");
                      }}
                    >
                      Review & Respond
                    </Button>
                  </div>
                </div>

                {fb.adminNotes && (
                  <div className="mt-2 p-3 bg-purple-50/60 rounded-xl border border-purple-100 text-xs text-purple-950 space-y-0.5">
                    <p className="font-bold text-[10px] uppercase tracking-wider text-[#5B3E96]">Admin Notes / Response:</p>
                    <p>{fb.adminNotes}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Review Dialog */}
      <Dialog open={!!activeFeedback} onOpenChange={() => setActiveFeedback(null)}>
        {activeFeedback && (
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                Review Feedback Entry
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Update processing status, add internal resolution notes, or remove entry
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="p-3 bg-slate-50 border rounded-xl space-y-1">
                <p className="text-xs font-bold text-slate-900">{activeFeedback.subject}</p>
                <p className="text-xs text-slate-700 leading-relaxed">{activeFeedback.message}</p>
                <p className="text-[10px] text-muted-foreground pt-1">
                  Submitted by <strong>{activeFeedback.userName}</strong> ({activeFeedback.userEmail})
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-800">Admin Notes / Response</label>
                <Textarea
                  placeholder="Enter response notes or internal tracking details..."
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  rows={3}
                  className="text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDelete(activeFeedback.id, activeFeedback.subject)}
                  className="text-xs font-semibold text-rose-600 border-rose-200 hover:bg-rose-50 gap-1"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Entry
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpdateStatus("pending")}
                    className="text-xs font-semibold text-amber-700 border-amber-200 hover:bg-amber-50"
                  >
                    Mark Pending
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUpdateStatus("reviewed")}
                    className="text-xs font-semibold text-blue-700 border-blue-200 hover:bg-blue-50"
                  >
                    Mark Reviewed
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleUpdateStatus("resolved")}
                    className="action-bg text-xs font-bold px-4"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Mark Resolved
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </AdminLayout>
  );
}
