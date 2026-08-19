import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DipaChat } from "@/components/DipaChat";
import { ArrowLeft, ArrowRight, Sparkles, CheckCircle, Brain, BookOpen, Lightbulb, Save } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { LiteratureReflectionSection } from "@/components/interactive/LiteratureReflectionSection";
import { ApplySolveSection } from "@/components/interactive/ApplySolveSection";

export default function BookReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const books = useApp((s) => s.books);
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);

  const book = books.find((b) => b.id === id);
  const [currentChapter, setCurrentChapter] = useState(0);

  // Think Deeper state
  const [thinkDeeperOpen, setThinkDeeperOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"socratic" | "dipa" | "notes">("socratic");
  const [userNote, setUserNote] = useState("");
  const [reflections, setReflections] = useState<Record<string, string>>({});

  useEffect(() => {
    if (book) {
      const savedPage = progress.reading[book.id];
      if (savedPage) {
        const total = book.lessons?.length || 1;
        const targetChapter = Math.min(
          total - 1,
          Math.max(0, Math.floor((savedPage / 100) * total)),
        );
        setCurrentChapter(targetChapter);
      }
    }
  }, [book]);

  if (!book) {
    return (
      <UserLayout activeKey="library">
        <EmptyState title="Book not found" description="The study material you requested could not be located." />
      </UserLayout>
    );
  }

  const isLeadership =
    book.category?.toLowerCase().includes("leadership") ||
    book.category?.toLowerCase() === "l&g";

  const isThirdPartyLiterature =
    book.kind === "third_party" ||
    ["novel", "novels", "poem", "poems", "drama", "storybook", "storybooks", "literature"].some(
      (k) =>
        book.category?.toLowerCase().includes(k) ||
        book.title?.toLowerCase().includes(k)
    );

  const chapters = book.lessons?.length
    ? book.lessons
    : [{ title: "Main Content", body: book.raw ?? book.description }];

  const totalChapters = chapters.length;
  const currentText = chapters[currentChapter];

  const handleNext = () => {
    if (currentChapter < totalChapters - 1) {
      const next = currentChapter + 1;
      setCurrentChapter(next);
      const pct = Math.round((next / totalChapters) * 100);
      setProgress({
        reading: { ...progress.reading, [book.id]: pct },
      });
    } else {
      setProgress({
        reading: { ...progress.reading, [book.id]: 100 },
        completedLessons: progress.completedLessons + 1,
        streak: Math.max(1, progress.streak + 1),
        achievements: Array.from(new Set([...progress.achievements, "First Masterclass Completion"])),
      });
      toast.success("Congratulations! You've successfully completed this course material.");
      navigate("/library");
    }
  };

  const handlePrev = () => {
    if (currentChapter > 0) {
      const prev = currentChapter - 1;
      setCurrentChapter(prev);
      const pct = Math.round((prev / totalChapters) * 100);
      setProgress({
        reading: { ...progress.reading, [book.id]: pct },
      });
    }
  };

  const handleSaveNotes = () => {
    toast.success("Personal notes and reflection answers saved!");
  };

  return (
    <UserLayout activeKey="library">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate("/library")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Library
        </Button>
        <div className="flex items-center gap-3">
          <Button
            onClick={() => setThinkDeeperOpen(true)}
            className="bg-[#5B3E96] hover:bg-[#473076] text-white font-bold text-xs gap-1.5 shadow-sm px-4"
          >
            <Sparkles className="h-4 w-4 text-purple-200 animate-pulse" />
            Think Deeper with Dipa
          </Button>
          <span className="text-xs font-semibold text-muted-foreground">
            Chapter {currentChapter + 1} of {totalChapters}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Table of Contents / Sidebar */}
        <div className="surface p-5 rounded-2xl border bg-card max-h-[70vh] overflow-y-auto">
          <h2 className="font-bold text-sm tracking-wide uppercase text-slate-800 mb-4">Table of Contents</h2>
          <div className="space-y-1">
            {chapters.map((ch, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setCurrentChapter(idx);
                  const pct = Math.round((idx / totalChapters) * 100);
                  setProgress({ reading: { ...progress.reading, [book.id]: pct } });
                }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  idx === currentChapter
                    ? "bg-[#5B3E96]/10 text-[#5B3E96] font-semibold border-l-2 border-[#5B3E96]"
                    : "text-muted-foreground hover:bg-slate-50"
                }`}
              >
                {idx + 1}. {ch.title}
              </button>
            ))}
          </div>

          <div className="mt-6 border-t pt-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5 justify-start text-[#5B3E96] border-[#5B3E96]/30 hover:bg-[#5B3E96]/5"
              onClick={() => setThinkDeeperOpen(true)}
            >
              <Brain className="h-3.5 w-3.5" /> Think Deeper Insights
            </Button>
          </div>
        </div>

        {/* Clean Reading Pane */}
        <div className="lg:col-span-3 surface flex flex-col justify-between p-6 sm:p-8 rounded-2xl border bg-card min-h-[60vh] relative">
          <div>
            <div className="flex flex-wrap items-center justify-between border-b pb-3 mb-6 gap-2">
              <h1 className="font-serif text-2xl font-bold text-slate-900">
                {currentText?.title}
              </h1>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1 text-[#5B3E96] border-[#5B3E96]/40"
                onClick={() => setThinkDeeperOpen(true)}
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" /> Deep Insights
              </Button>
            </div>
            <div className="prose prose-slate max-w-none text-slate-700 text-sm leading-relaxed whitespace-pre-wrap">
              {currentText?.body}
            </div>
          </div>

              {/* Embedded Interactive AI Section */}
              {isThirdPartyLiterature ? (
                <LiteratureReflectionSection book={book} lesson={currentText} />
              ) : (
                <ApplySolveSection book={book} lesson={currentText} />
              )}
            </div>

          {/* Bottom Lesson Navigation */}
          <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between">
            <Button
              variant="outline"
              disabled={currentChapter === 0}
              onClick={handlePrev}
              className="text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Previous Chapter
            </Button>
            <Button onClick={handleNext} className="action-bg text-xs font-semibold">
              {currentChapter === totalChapters - 1 ? (
                <>
                  Complete Course <CheckCircle className="ml-1.5 h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Next Chapter <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>

      {/* Think Deeper Dialog / Drawer */}
      <Dialog open={thinkDeeperOpen} onOpenChange={setThinkDeeperOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-xl font-bold text-[#5B3E96]">
              <Sparkles className="h-5 w-5 text-amber-500" /> Think Deeper: {currentText?.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Deepen your retention with Socratic reflection questions, real-world West African applications, and live AI tutoring.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid grid-cols-3 w-full mb-4">
              <TabsTrigger value="socratic" className="text-xs font-bold gap-1">
                <Brain className="h-3.5 w-3.5" /> Reflection
              </TabsTrigger>
              <TabsTrigger value="dipa" className="text-xs font-bold gap-1">
                <Sparkles className="h-3.5 w-3.5 text-purple-600" /> Ask Dipa AI
              </TabsTrigger>
              <TabsTrigger value="notes" className="text-xs font-bold gap-1">
                <BookOpen className="h-3.5 w-3.5" /> My Notes
              </TabsTrigger>
            </TabsList>

            {/* Socratic Reflection Tab */}
            <TabsContent value="socratic" className="space-y-4">
              <div className="rounded-xl border bg-purple-50/50 p-4 text-xs space-y-2">
                <h4 className="font-bold text-[#5B3E96] flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4 text-amber-500" /> Socratic Critical Thinking Prompts
                </h4>
                <p className="text-slate-600 leading-relaxed">
                  Reflect on the concepts from <strong>"{currentText?.title}"</strong> below to master real-world problem solving:
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-800">
                    1. Real-World Application
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    How can the principles in this lesson be applied to solve an operational or academic challenge in your community?
                  </p>
                  <Textarea
                    placeholder="Type your reflection here..."
                    rows={3}
                    className="text-xs"
                    value={reflections["q1"] || ""}
                    onChange={(e) => setReflections({ ...reflections, q1: e.target.value })}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-slate-800">
                    2. Core Assumption & Edge Cases
                  </Label>
                  <p className="text-[11px] text-muted-foreground">
                    What assumptions does this chapter make, and what potential bottlenecks or edge cases could happen in practice?
                  </p>
                  <Textarea
                    placeholder="Type your reflection here..."
                    rows={3}
                    className="text-xs"
                    value={reflections["q2"] || ""}
                    onChange={(e) => setReflections({ ...reflections, q2: e.target.value })}
                  />
                </div>
              </div>

              <Button className="action-bg w-full gap-1.5 font-bold text-xs" onClick={handleSaveNotes}>
                <Save className="h-3.5 w-3.5" /> Save Reflection Notes
              </Button>
            </TabsContent>

            {/* Ask Dipa AI Tutor Tab */}
            <TabsContent value="dipa">
              <DipaChat
                bookId={book.id}
                initialPrompt={`Hi! I am Dipa. We are looking at Chapter ${currentChapter + 1}: "${currentText?.title}". What concept would you like me to explain further?`}
              />
            </TabsContent>

            {/* My Chapter Notes Tab */}
            <TabsContent value="notes" className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Personal Chapter Takeaways</Label>
                <Textarea
                  placeholder="Record your key takeaways, formulas, or study notes for this section..."
                  rows={8}
                  className="text-xs leading-relaxed"
                  value={userNote}
                  onChange={(e) => setUserNote(e.target.value)}
                />
              </div>
              <Button className="action-bg w-full gap-1.5 font-bold text-xs" onClick={handleSaveNotes}>
                <Save className="h-3.5 w-3.5" /> Save Personal Takeaways
              </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}
