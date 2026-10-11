import React, { useMemo, useState } from "react";
import { useExaminer, useOrgExaminations, useOrgMarkingItems, useOrgModerations } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Lock, LockOpen, CheckCircle2, AlertTriangle, ClipboardList, Gavel } from "lucide-react";
import type { MarkingItem } from "@/lib/types";

/**
 * Self-service portal for markers.
 *
 * Everything a marker needs — their own queue, exclusive locking, score
 * submission, handwriting flags and moderation outcomes — without an
 * administrator having to hand items over manually.
 */
export default function MarkerPortal() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const markingItems = useOrgMarkingItems();
  const moderations = useOrgModerations();
  const claimMarkingItem = useExaminer((s) => s.claimMarkingItem);
  const submitExaminerMark = useExaminer((s) => s.submitExaminerMark);
  const flagUnclearHandwriting = useExaminer((s) => s.flagUnclearHandwriting);
  const submitModeration = useExaminer((s) => s.submitModeration);

  const myIds = useMemo(
    () => [currentExaminer?.examinerId, currentExaminer?.id].filter(Boolean) as string[],
    [currentExaminer],
  );
  const isModerator =
    currentExaminer?.role === "moderator" ||
    currentExaminer?.role === "chief_examiner" ||
    currentExaminer?.role === "platform_manager";

  const mine = useMemo(
    () => markingItems.filter((m) => myIds.includes(m.examinerId || "") || myIds.includes(m.claimedBy || "")),
    [markingItems, myIds],
  );
  const openPool = useMemo(
    () => markingItems.filter((m) => !m.examinerId && !m.claimedBy && m.status !== "moderated"),
    [markingItems],
  );

  const [selectedId, setSelectedId] = useState<string>("");
  const active: MarkingItem | undefined =
    mine.find((m) => m.id === selectedId) || openPool.find((m) => m.id === selectedId) || mine[0];

  const [mark, setMark] = useState<string>("");
  const [comments, setComments] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const locked = !!active?.claimedBy && myIds.includes(active.claimedBy);
  const examName = examinations.find((e) => e.id === active?.examId)?.name || "Examination";
  const itemModeration = moderations.find((m) => m.questionId === active?.questionId && m.scriptId === active?.scriptId);

  const pick = (item: MarkingItem) => {
    setSelectedId(item.id);
    setMark(item.examinerMark !== undefined ? String(item.examinerMark) : String(item.dipaSuggestedMark ?? ""));
    setComments(item.examinerComments || "");
  };

  const handleClaim = async () => {
    if (!active) return;
    setBusy(true);
    const res = await claimMarkingItem(active.id);
    setBusy(false);
    if (res.success) toast.success("Script locked to you. No one else can mark it.");
    else toast.error(res.error || "This script is already locked by another marker.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active) return;
    const value = Number(mark);
    if (Number.isNaN(value) || value < 0 || value > active.maxMarks) {
      toast.error(`Enter a score between 0 and ${active.maxMarks}.`);
      return;
    }
    setBusy(true);
    try {
      await submitExaminerMark(active.id, value, comments);
      toast.success(`Score ${value}/${active.maxMarks} saved.`);
    } catch (err: any) {
      toast.error(err?.message || "The score could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleFlag = async () => {
    if (!active) return;
    setBusy(true);
    try {
      await flagUnclearHandwriting(active.id, comments || "Handwriting is not legible on the scanned script.");
      toast.success("Flagged for review.");
    } catch (err: any) {
      toast.error(err?.message || "The flag could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const handleModerate = async () => {
    if (!active) return;
    const value = Number(mark);
    if (Number.isNaN(value) || value < 0 || value > active.maxMarks) {
      toast.error(`Enter a score between 0 and ${active.maxMarks}.`);
      return;
    }
    setBusy(true);
    try {
      await submitModeration(active.id, value, comments || "Moderated in the marker portal.");
      toast.success("Moderation submitted.");
    } catch (err: any) {
      toast.error(err?.message || "The moderation could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const statusTone = (item: MarkingItem) =>
    item.status === "examiner_marked" || item.status === "moderated"
      ? "default"
      : item.status === "unclear_handwriting"
        ? "destructive"
        : "secondary";

  const renderQueue = (items: MarkingItem[], empty: string) =>
    items.length === 0 ? (
      <p className="text-sm text-muted-foreground px-1 py-4">{empty}</p>
    ) : (
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => pick(item)}
              className={`w-full text-left rounded-xl border p-3 transition-colors ${
                active?.id === item.id ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-sm text-foreground truncate">{item.questionTitle}</span>
                <Badge variant={statusTone(item)} className="shrink-0 capitalize">
                  {item.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                <span>Candidate {item.candidateId}</span>
                <span>•</span>
                <span>Out of {item.maxMarks}</span>
                {item.claimedBy && (
                  <>
                    <span>•</span>
                    <Lock className="h-3 w-3" />
                    <span>{myIds.includes(item.claimedBy) ? "Locked by you" : "Locked"}</span>
                  </>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    );

  return (
    <ExaminerLayout
      title="Marker Portal"
      subtitle="Your assigned scripts, locks, scores and moderation — all self-service"
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
              <ClipboardList className="h-4 w-4" /> Assigned to me ({mine.length})
            </h2>
            {renderQueue(mine, "No scripts are assigned to you yet.")}
          </section>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
              <LockOpen className="h-4 w-4" /> Open pool ({openPool.length})
            </h2>
            <p className="text-xs text-muted-foreground mb-3">
              Unassigned scripts you can lock yourself, without waiting for an administrator.
            </p>
            {renderQueue(openPool, "The open pool is empty.")}
          </section>
        </div>

        <section className="rounded-2xl border border-border bg-card p-6">
          {!active ? (
            <p className="text-sm text-muted-foreground">Select a script from your queue to begin marking.</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <header className="space-y-1">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{examName}</p>
                <h2 className="text-xl font-semibold text-foreground">{active.questionTitle}</h2>
                <p className="text-sm text-muted-foreground">
                  Candidate {active.candidateId} · Script {active.scriptId} · Out of {active.maxMarks}
                </p>
              </header>

              {active.studentAnswerImage && (
                <img
                  src={active.studentAnswerImage}
                  alt={`Scanned answer for candidate ${active.candidateId}`}
                  className="w-full rounded-xl border border-border"
                />
              )}
              {active.studentAnswerText && (
                <div className="rounded-xl bg-muted/50 p-4 text-sm whitespace-pre-wrap text-foreground">
                  {active.studentAnswerText}
                </div>
              )}

              {/* Saved Marking Scheme Details Card */}
              {(() => {
                const activeExam = examinations.find((e) => e.id === active.examId);
                const activeScheme = activeExam?.markingSchemes?.find((scheme) => scheme.id === active.questionId);
                const activeQ = activeExam?.questions.find((q) => q.id === active.questionId);
                const desc = activeScheme?.type === "objective"
                  ? [`Correct option: ${activeScheme.correctOption || "Not set"}`, activeScheme.markingDescription].filter(Boolean).join(". ")
                  : activeScheme?.markingDescription || activeQ?.markingDescription || activeQ?.markingScheme || active.markingDescription;
                const inst = activeScheme?.markingInstructions || activeQ?.markingInstructions || active.markingInstructions;

                return (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between font-bold text-amber-950">
                      <span>Saved Marking Scheme Criteria{activeScheme?.type === "objective" ? " (Objective)" : activeScheme?.type === "theory" ? " (Theory)" : ""}</span>
                      <span className="font-mono text-[10px]">Max Marks: {activeScheme?.maxMarks || activeQ?.maxMarks || active.maxMarks}</span>
                    </div>

                    <div>
                      <span className="text-[10px] uppercase font-bold text-amber-800 block">Question:</span>
                      <p className="font-medium text-amber-900">{activeScheme?.title || activeQ?.title || active.questionTitle}</p>
                    </div>

                    {desc && (
                      <div>
                        <span className="text-[10px] uppercase font-bold text-amber-800 block">Assessment Description:</span>
                        <p className="text-amber-900 leading-relaxed font-sans">{desc}</p>
                      </div>
                    )}

                    {inst && (
                      <div className="pt-1 border-t border-amber-200/80">
                        <span className="text-[10px] uppercase font-bold text-amber-800 block">Step Instructions & Mark Allocation:</span>
                        <p className="font-mono text-[10px] text-amber-950 whitespace-pre-line bg-amber-100/50 p-2 rounded-lg mt-0.5">
                          {inst}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}

              {active.dipaSuggestedMark !== undefined && (
                <div className="rounded-xl border border-border p-4 text-sm">
                  <p className="font-medium text-foreground">
                    Dipa suggests {active.dipaSuggestedMark}/{active.maxMarks}
                    {active.dipaConfidence !== undefined && ` · ${active.dipaConfidence}% confidence`}
                  </p>
                  {active.dipaReasoning && <p className="mt-1 text-muted-foreground">{active.dipaReasoning}</p>}
                </div>
              )}

              {!locked ? (
                <div className="flex items-center gap-3 rounded-xl border border-dashed border-border p-4">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground flex-1">
                    Lock this script to yourself before entering a score.
                  </p>
                  <Button type="button" onClick={handleClaim} disabled={busy}>
                    Lock script
                  </Button>
                </div>
              ) : (
                <p className="flex items-center gap-2 text-sm text-foreground">
                  <CheckCircle2 className="h-4 w-4" /> Locked to you — nobody else can score it.
                </p>
              )}

              <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
                <div className="space-y-1">
                  <Label htmlFor="marker-score">Score</Label>
                  <Input
                    id="marker-score"
                    inputMode="numeric"
                    value={mark}
                    onChange={(e) => setMark(e.target.value)}
                    placeholder={`0 - ${active.maxMarks}`}
                    disabled={!locked}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="marker-comments">Comments</Label>
                  <Textarea
                    id="marker-comments"
                    rows={3}
                    value={comments}
                    onChange={(e) => setComments(e.target.value)}
                    placeholder="Notes for moderation and audit"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <Button type="submit" disabled={!locked || busy}>
                  Submit score
                </Button>
                <Button type="button" variant="outline" onClick={handleFlag} disabled={!locked || busy}>
                  <AlertTriangle className="h-4 w-4" /> Flag handwriting
                </Button>
                {isModerator && (
                  <Button type="button" variant="secondary" onClick={handleModerate} disabled={busy}>
                    <Gavel className="h-4 w-4" /> Submit moderation
                  </Button>
                )}
              </div>

              {itemModeration && (
                <div className="rounded-xl border border-border p-4 text-sm">
                  <p className="font-medium text-foreground">
                    Moderation: {itemModeration.moderatedMark}/{active.maxMarks} ({itemModeration.status})
                  </p>
                  <p className="text-muted-foreground">
                    {itemModeration.moderatorName} — {itemModeration.comments}
                  </p>
                </div>
              )}
            </form>
          )}
        </section>
      </div>
    </ExaminerLayout>
  );
}
