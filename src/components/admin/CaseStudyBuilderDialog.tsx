import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Sparkles, Plus, Trash2, HelpCircle, FileCheck, BookOpen } from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/lib/store";
import type { Book } from "@/lib/types";

interface CaseStudyBuilderProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBook?: Book | null;
}

export function CaseStudyBuilderDialog({ open, onOpenChange, selectedBook }: CaseStudyBuilderProps) {
  const books = useApp((s) => s.books);
  const saveBook = useApp((s) => s.saveBook);

  const [targetBookId, setTargetBookId] = useState<string>("");
  const [caseIncidentName, setCaseIncidentName] = useState<string>("");
  const [challengeScenario, setChallengeScenario] = useState<string>("");
  const [challengeQuestion, setChallengeQuestion] = useState<string>("");
  const [hintsText, setHintsText] = useState<string>("");

  const [applyInstruction, setApplyInstruction] = useState<string>("");
  const [applyPromptQuestion, setApplyPromptQuestion] = useState<string>("");

  const [samples, setSamples] = useState<{ id: string; label: string; text: string; isTarget: boolean; cluesNote: string }[]>([
    {
      id: "s1",
      label: "Sample A (Target Best Practice)",
      text: "",
      isTarget: true,
      cluesNote: "Correct application of principles and real-world precedents.",
    },
    {
      id: "s2",
      label: "Sample B (High-Risk Shortcut)",
      text: "",
      isTarget: false,
      cluesNote: "",
    },
    {
      id: "s3",
      label: "Sample C (Violation / Red Flag)",
      text: "",
      isTarget: false,
      cluesNote: "",
    },
  ]);

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (selectedBook) {
      setTargetBookId(selectedBook.id);
      if (selectedBook.customCaseStudy) {
        const c = selectedBook.customCaseStudy;
        setCaseIncidentName(c.caseIncidentName || "");
        setChallengeScenario(c.challengeScenario || "");
        setChallengeQuestion(c.challengeQuestion || "");
        setHintsText((c.challengeHints || []).join("\n"));
        setApplyInstruction(c.applyInstruction || "");
        setApplyPromptQuestion(c.applyPromptQuestion || "");
        if (Array.isArray(c.samples) && c.samples.length > 0) {
          setSamples(
            c.samples.map((s, idx) => ({
              id: s.id || `s${idx + 1}`,
              label: s.label || `Sample ${idx + 1}`,
              text: s.text || "",
              isTarget: Boolean(s.isTarget),
              cluesNote: s.cluesNote || "",
            }))
          );
        }
      }
    } else if (books.length > 0) {
      setTargetBookId(books[0].id);
    }
  }, [selectedBook, books, open]);

  const handleAddSample = () => {
    if (samples.length >= 5) {
      toast.error("Maximum 5 diagnostic samples per exercise.");
      return;
    }
    setSamples((prev) => [
      ...prev,
      {
        id: `s_${Date.now()}`,
        label: `Sample ${String.fromCharCode(65 + prev.length)}`,
        text: "",
        isTarget: false,
        cluesNote: "",
      },
    ]);
  };

  const handleRemoveSample = (idx: number) => {
    if (samples.length <= 2) {
      toast.error("Minimum 2 diagnostic samples required for Apply It exercise.");
      return;
    }
    setSamples((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSampleChange = (idx: number, field: string, value: any) => {
    setSamples((prev) =>
      prev.map((s, i) => {
        if (i !== idx) {
          if (field === "isTarget" && value === true) return { ...s, isTarget: false };
          return s;
        }
        return { ...s, [field]: value };
      })
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const bookToUpdate = books.find((b) => b.id === targetBookId) || selectedBook;
    if (!bookToUpdate) {
      toast.error("Please select a target course material.");
      return;
    }

    if (!caseIncidentName.trim() || !challengeScenario.trim() || !challengeQuestion.trim()) {
      toast.error("Case incident title, scenario, and question are required.");
      return;
    }

    const hints = hintsText
      .split("\n")
      .map((h) => h.trim())
      .filter(Boolean);

    const payload: Book = {
      ...bookToUpdate,
      customCaseStudy: {
        caseIncidentName: caseIncidentName.trim(),
        challengeScenario: challengeScenario.trim(),
        challengeQuestion: challengeQuestion.trim(),
        challengeHints: hints,
        applyInstruction: applyInstruction.trim() || "Examine the three case samples below:",
        samples: samples.map((s) => ({
          id: s.id,
          label: s.label.trim(),
          text: s.text.trim(),
          isTarget: s.isTarget,
          cluesNote: s.cluesNote.trim(),
        })),
        applyPromptQuestion: applyPromptQuestion.trim() || "Identify which sample is correct and explain the guiding clues.",
      },
    };

    setSaving(true);
    try {
      await saveBook(payload);
      toast.success(`Real-Life Case Study Activity created for "${bookToUpdate.title}"!`);
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save case study activity.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-serif text-lg font-bold text-[#0F172A] flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#5B3E96]" /> No-Code Case Study & Activity Builder
          </DialogTitle>
          <DialogDescription className="text-xs">
            Build custom real-life case study scenarios, Dipa Challenge decision prompts, and Apply It diagnostic clue exercises for any learning material.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Target Book Selection */}
          <div className="space-y-1">
            <Label htmlFor="cs-book" className="font-bold flex items-center gap-1.5">
              <BookOpen className="h-4 w-4 text-[#5B3E96]" /> Target Learning Material / Course *
            </Label>
            <select
              id="cs-book"
              value={targetBookId}
              onChange={(e) => setTargetBookId(e.target.value)}
              className="w-full h-10 px-3 border rounded-xl bg-background text-xs font-medium"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.category || "General"} — {b.level})
                </option>
              ))}
            </select>
          </div>

          {/* Real Case Incident Title */}
          <div className="space-y-1">
            <Label htmlFor="cs-incident" className="font-bold">Real-Life Case Study Incident Title *</Label>
            <Input
              id="cs-incident"
              value={caseIncidentName}
              onChange={(e) => setCaseIncidentName(e.target.value)}
              placeholder="e.g. Real Case Study: Achimota School Prefectural Election Dispute"
              className="h-10 text-xs"
            />
            <p className="text-[10px] text-muted-foreground">
              Cite a real-life historical incident, court precedent, or startup case to ground the activity.
            </p>
          </div>

          {/* 1. DIPA CHALLENGE BUILDER */}
          <div className="p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-3">
            <div className="flex items-center gap-2 text-amber-900 font-bold uppercase tracking-wider text-xs">
              <HelpCircle className="h-4 w-4 text-amber-600" /> Dipa Challenge (Scenario Decision)
            </div>

            <div className="space-y-1">
              <Label htmlFor="cs-scenario" className="font-bold text-amber-950">Real Incident Scenario Prompt *</Label>
              <Textarea
                id="cs-scenario"
                value={challengeScenario}
                onChange={(e) => setChallengeScenario(e.target.value)}
                placeholder="Describe the real-life incident scenario, role context, and operational dilemma..."
                className="min-h-[70px] bg-white text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="cs-question" className="font-bold text-amber-950">Learner Decision Question *</Label>
              <Input
                id="cs-question"
                value={challengeQuestion}
                onChange={(e) => setChallengeQuestion(e.target.value)}
                placeholder="e.g. As a governance leader, what decision do you make to uphold constitutional integrity?"
                className="h-9 text-xs bg-white"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="cs-hints" className="font-bold text-amber-950">Hints & Precedents (One per line)</Label>
              <Textarea
                id="cs-hints"
                value={hintsText}
                onChange={(e) => setHintsText(e.target.value)}
                placeholder="Apply equal constitutional standards regardless of friendship&#10;Publish transparent electoral rulings"
                className="min-h-[50px] bg-white text-xs"
              />
            </div>
          </div>

          {/* 2. APPLY IT DIAGNOSTIC BUILDER */}
          <div className="p-4 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-900 font-bold uppercase tracking-wider text-xs">
                <FileCheck className="h-4 w-4 text-emerald-600" /> Apply It Exercise (Diagnostic Clue Inspection)
              </div>
              <Button type="button" size="sm" variant="outline" onClick={handleAddSample} className="h-7 text-xs font-bold bg-white text-emerald-800 border-emerald-300">
                <Plus className="h-3.5 w-3.5 mr-1" /> Add Sample Card
              </Button>
            </div>

            <div className="space-y-1">
              <Label htmlFor="cs-instruction" className="font-bold text-emerald-950">Instruction Text</Label>
              <Input
                id="cs-instruction"
                value={applyInstruction}
                onChange={(e) => setApplyInstruction(e.target.value)}
                placeholder="e.g. Examine three real-life electoral governance decisions taken during student disputes:"
                className="h-9 text-xs bg-white"
              />
            </div>

            {/* Diagnostic Sample Cards */}
            <div className="space-y-3">
              {samples.map((s, idx) => (
                <div key={s.id} className="p-3 bg-white border border-emerald-200 rounded-xl space-y-2 relative">
                  <div className="flex items-center justify-between">
                    <Input
                      value={s.label}
                      onChange={(e) => handleSampleChange(idx, "label", e.target.value)}
                      className="h-7 text-xs font-bold w-60 border-slate-300"
                    />
                    <div className="flex items-center gap-2">
                      <label className="flex items-center gap-1.5 text-[10px] font-bold text-emerald-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={s.isTarget}
                          onChange={(e) => handleSampleChange(idx, "isTarget", e.target.checked)}
                          className="rounded text-emerald-600"
                        />
                        Target / Best Practice
                      </label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveSample(idx)}
                        className="h-7 w-7 text-rose-600 hover:text-rose-950"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <Textarea
                    value={s.text}
                    onChange={(e) => handleSampleChange(idx, "text", e.target.value)}
                    placeholder="Enter the case statement, policy response, email, or code snippet text..."
                    className="min-h-[50px] text-xs bg-slate-50"
                  />

                  <Input
                    value={s.cluesNote}
                    onChange={(e) => handleSampleChange(idx, "cluesNote", e.target.value)}
                    placeholder="Clue Explanation: e.g. Demonstrates transparent rule enforcement & integrity."
                    className="h-7 text-[10px] text-slate-600 bg-slate-50"
                  />
                </div>
              ))}
            </div>

            <div className="space-y-1 pt-1">
              <Label htmlFor="cs-prompt" className="font-bold text-emerald-950">Diagnostic Task Question</Label>
              <Input
                id="cs-prompt"
                value={applyPromptQuestion}
                onChange={(e) => setApplyPromptQuestion(e.target.value)}
                placeholder="e.g. Which incident action demonstrates effective governance? Explain the clues."
                className="h-9 text-xs bg-white"
              />
            </div>
          </div>

          <Button type="submit" disabled={saving} className="action-bg w-full font-bold py-2.5 text-xs">
            {saving ? "Saving Activity..." : "Publish Real Case Study Activity to Material"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
