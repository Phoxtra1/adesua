import { useState } from "react";
import { useApp } from "@/lib/store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageSquare, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { FeedbackCategory } from "@/lib/types";

const CATEGORIES: { value: FeedbackCategory; label: string; desc: string }[] = [
  { value: "suggestion", label: "Suggestion", desc: "Ideas to make Adesua better" },
  { value: "complaint", label: "Complaint", desc: "Report issues or unsatisfactory experience" },
  { value: "problem", label: "Problem Encountered", desc: "Technical bugs or broken features" },
  { value: "feature_request", label: "Feature Request", desc: "New tools or content you want" },
  { value: "improvement", label: "Desired Improvement", desc: "Enhancing existing tools or UI" },
  { value: "general", label: "General Feedback", desc: "Any other comments or thoughts" },
];

interface FeedbackModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FeedbackModal({ open, onOpenChange }: FeedbackModalProps) {
  const submitFeedback = useApp((s) => s.submitFeedback);
  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      toast.error("Please fill in both subject and message");
      return;
    }

    setSubmitting(true);
    try {
      await submitFeedback({ category, subject: subject.trim(), message: message.trim() });
      toast.success("Thank you! Your feedback has been sent directly to Adesua Administrators.");
      setSubject("");
      setMessage("");
      onOpenChange(false);
    } catch {
      toast.error("Failed to submit feedback. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <div className="flex items-center gap-2 text-[#5B3E96]">
            <div className="p-2 rounded-xl bg-purple-100">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-serif text-lg font-bold text-slate-900">
                Share Your Feedback
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                We value your input. Submissions are reviewed directly by platform administrators.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Category selection */}
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-slate-800">Feedback Type</Label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                    category === cat.value
                      ? "border-[#5B3E96] bg-purple-50 text-[#5B3E96] font-bold"
                      : "border-slate-200 bg-background hover:bg-slate-50 text-slate-700 font-medium"
                  }`}
                >
                  <p className="line-clamp-1">{cat.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <Label htmlFor="feedback-subject" className="text-xs font-bold text-slate-800">
              Subject / Summary
            </Label>
            <Input
              id="feedback-subject"
              placeholder="e.g. Offline mode request for study guides"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="text-xs"
              required
            />
          </div>

          {/* Detailed Message */}
          <div className="space-y-1.5">
            <Label htmlFor="feedback-message" className="text-xs font-bold text-slate-800">
              Detailed Description
            </Label>
            <Textarea
              id="feedback-message"
              placeholder="Describe your feedback, complaint, problem, or feature request in detail..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              className="text-xs resize-none"
              required
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="text-xs font-semibold"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !subject.trim() || !message.trim()}
              className="action-bg text-xs font-bold px-5"
            >
              <Send className="h-3.5 w-3.5 mr-1.5" /> Submit Feedback
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
