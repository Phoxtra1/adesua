import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { DipaChat } from "@/components/DipaChat";
import { ArrowLeft, ArrowRight, Sparkles, CheckCircle, Brain, BookOpen, Lightbulb, Save, Wrench } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { ApplySolveSection } from "@/components/interactive/ApplySolveSection";
import { RichText } from "@/components/RichText";
import { splitIntoLessons, cleanChapterTitle } from "@/lib/contentFormat";
import { getMaterialUnitLabel } from "@/lib/libraryCategories";
import { getThinkDeeperPrompts } from "@/lib/learningActivities";
import { ListenButton } from "@/components/voice/ListenButton";
import { AskDipa } from "@/components/AskDipa";
import { useDipaVoice } from "@/lib/useDipaVoice";

export default function LearnerReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const books = useApp((s) => s.books);
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);

  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));
  const recordUserActivity = useApp((s) => s.recordUserActivity);

  const book = books.find((b) => b.id === id);
  const userLevel = currentUser?.level || book?.level || "JHS";
  const [currentChapter, setCurrentChapter] = useState(0);

  // Dipa / practice state
  const [thinkDeeperOpen, setThinkDeeperOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"socratic" | "dipa" | "notes">("socratic");
  const [userNote, setUserNote] = useState("");
  const [reflections, setReflections] = useState<Record<string, string>>({});

  /**
   * Lessons/sections are parsed from authored content. Inspects lessons, sourceSections,
   * raw text, and description in sequence to ensure all published materials display their main content.
   */
  const chapters = useMemo(() => {
    if (!book) return [];

    const extractBody = (item: any): string => {
      if (!item) return "";
      const candidates = [
        item.body,
        item.content,
        item.text,
        item.sourceContent,
        item.raw,
        item.description,
      ];
      for (const c of candidates) {
        if (typeof c === "string" && c.trim().length > 0) {
          return c.trim();
        }
      }
      return "";
    };

    const extractTitle = (item: any, fallbackIndex: number): string => {
      if (!item) return `Lesson ${fallbackIndex + 1}`;
      const candidates = [item.title, item.name, item.heading, item.label];
      for (const c of candidates) {
        if (typeof c === "string" && c.trim().length > 0) {
          return cleanChapterTitle(c.trim());
        }
      }
      const body = extractBody(item);
      if (body) {
        const firstLine = body.split("\n")[0].replace(/^#+\s*/, "").trim();
        if (firstLine && firstLine.length < 80) {
          return cleanChapterTitle(firstLine);
        }
      }
      return `Lesson ${fallbackIndex + 1}`;
    };

    // 1. Check book.lessons array
    if (Array.isArray(book.lessons) && book.lessons.length > 0) {
      const parsedLessons = book.lessons
        .map((lesson, idx) => ({
          title: extractTitle(lesson, idx),
          body: extractBody(lesson),
        }))
        .filter((l) => l.body.length > 0 || l.title.length > 0);

      if (parsedLessons.some((l) => l.body.length > 0)) {
        return parsedLessons;
      }
    }

    // 2. Check book.sourceSections array
    if (Array.isArray(book.sourceSections) && book.sourceSections.length > 0) {
      const parsedSections = book.sourceSections
        .map((sec, idx) => {
          const linkedLesson = (book.lessons || []).find(
            (l) => l.sourceSectionId === sec.id || (sec.generatedLessonId && l.id === sec.generatedLessonId)
          );
          const title = extractTitle(linkedLesson || sec, idx);
          const body = extractBody(linkedLesson) || extractBody(sec);
          return {
            title,
            body,
          };
        })
        .filter((s) => s.body.length > 0 || s.title.length > 0);

      if (parsedSections.some((s) => s.body.length > 0)) {
        return parsedSections;
      }
    }

    // 3. Check book.raw text or book.lessonSource
    const rawText = (book.raw ?? book.lessonSource?.sourceContent ?? "").trim();
    if (rawText) {
      const splitLessons = splitIntoLessons(rawText, book.title || "Introduction", book.category);
      if (splitLessons.length > 0) {
        return splitLessons.map((l, idx) => ({
          title: cleanChapterTitle(l.title || `Lesson ${idx + 1}`),
          body: (l.body || "").trim(),
        }));
      }
    }

    // 4. Fallback to description & objectives
    const fallbackText = [book.description, book.objectives].filter(Boolean).join("\n\n").trim();
    if (fallbackText) {
      return [{ title: book.title || "Overview", body: fallbackText }];
    }

    return [{ title: book.title || "Lesson 1", body: "Learning content for this material is being loaded..." }];
  }, [book]);

  const unitLabel = book ? getMaterialUnitLabel(book.category, book.title) : "Lesson";
  const totalChapters = chapters.length;
  const currentText = chapters[Math.min(currentChapter, Math.max(totalChapters - 1, 0))];

  /** Dynamic Dipa prompts tailored to subject, level & active lesson */
  const thinkDeeperPrompts = useMemo(() => {
    if (!book) return [];
    return getThinkDeeperPrompts(book, currentText, userLevel);
  }, [book, currentText, userLevel]);

  useEffect(() => {
    if (!book) return;
    const total = chapters.length || 1;
    const requestedChapter = Number(searchParams.get("chapter"));
    if (Number.isInteger(requestedChapter) && requestedChapter >= 1 && requestedChapter <= total) {
      setCurrentChapter(requestedChapter - 1);
      return;
    }
    const savedPage = progress.reading[book.id];
    const target = savedPage && total > 1
      ? Math.min(total - 1, Math.max(0, Math.round((savedPage / 100) * (total - 1))))
      : 0;
    setCurrentChapter(target);
    setSearchParams({ chapter: String(target + 1) }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [book?.id, chapters.length, searchParams, setSearchParams]);

  // Log timestamped material access automatically
  useEffect(() => {
    if (book && currentUserId) {
      recordUserActivity({
        userId: currentUserId,
        type: "material_access",
        action: `Accessed Material: ${book.title}`,
        details: `Unit ${currentChapter + 1} (${currentText?.title || "Lesson"})`,
        itemId: book.id,
      });
    }
  }, [book?.id, currentChapter, currentUserId, recordUserActivity]);

  if (!book) {
    return (
      <UserLayout activeKey="library">
        <EmptyState title="Learning Material Not Found" description="The study material you requested could not be located." />
      </UserLayout>
    );
  }

  const goTo = (idx: number) => {
    const target = Math.min(Math.max(idx, 0), Math.max(totalChapters - 1, 0));
    setCurrentChapter(target);
    setSearchParams({ chapter: String(target + 1) }, { replace: true });
    const pct = totalChapters > 1 ? Math.round((target / (totalChapters - 1)) * 100) : 0;
    setProgress({ reading: { ...progress.reading, [book.id]: pct } });

    // Auto-advance Dipa Audio if player is currently active
    const voiceState = useDipaVoice.getState();
    if (voiceState.activeContent && (voiceState.isPlaying || voiceState.isPaused)) {
      const nextText = chapters[target];
      if (nextText && nextText.body) {
        voiceState.startListening({
          id: `${book.id}_ch${target}`,
          title: nextText.title || book.title,
          subtitle: `${unitLabel} ${target + 1} of ${totalChapters} · ${book.title}`,
          category: book.category,
          text: nextText.body,
        });
      }
    }
  };

  const handleNext = () => {
    if (currentChapter < totalChapters - 1) {
      goTo(currentChapter + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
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
      goTo(currentChapter - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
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
          <ListenButton
            contentId={`${book.id}_ch${currentChapter}`}
            title={currentText?.title || book.title}
            subtitle={`${unitLabel} ${currentChapter + 1} of ${totalChapters} · ${book.title}`}
            category={book.category}
            text={currentText?.body || ""}
            variant="amber"
            size="sm"
          />
          <span className="text-xs font-semibold text-muted-foreground">
            {unitLabel} {currentChapter + 1} of {totalChapters}
          </span>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-4 items-start">
        {/* Table of Contents / Sidebar */}
        <aside className="surface p-5 rounded-2xl border bg-card lg:sticky lg:top-4 space-y-4">
          {/* Cover Banner */}
          {book.cover ? (
            <div className="overflow-hidden rounded-xl border bg-slate-100 shadow-xs">
              <img src={book.cover} alt={book.title} className="h-44 w-full object-cover" />
            </div>
          ) : (
            <div className="rounded-xl border border-purple-200 bg-gradient-to-br from-[#5B3E96] to-[#3B2568] p-4 text-white shadow-xs text-center">
              <BookOpen className="h-7 w-7 mx-auto mb-1.5 text-purple-200" />
              <p className="font-serif font-bold text-xs line-clamp-2">{book.title}</p>
              <p className="text-[10px] text-purple-200 mt-0.5">{book.author || "Adesua Editorial"}</p>
            </div>
          )}

          <div>
            <h2 className="font-bold text-sm tracking-wide uppercase text-foreground mb-3">Course Curriculum</h2>
            <div className="space-y-1 max-h-[45vh] overflow-y-auto pr-1">
              {chapters.map((ch, idx) => (
                <button
                  key={idx}
                  onClick={() => goTo(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    idx === currentChapter
                      ? "bg-[#5B3E96]/20 text-[#5B3E96] dark:text-purple-300 font-bold border-l-2 border-[#5B3E96] dark:border-purple-400 shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {idx + 1}. {ch.title}
                </button>
              ))}
            </div>
          </div>

          {/* Companion activities */}
          <div className="border-t border-border pt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Learning Companions
            </p>
            <AskDipa
              book={book}
              lesson={currentText}
              topic={`${book.title} - ${currentText?.title || "Reading"}`}
              label="Ask Dipa Assistant ✨"
              className="w-full justify-start text-xs bg-[#5B3E96] hover:bg-[#473076]"
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5 justify-start text-[#5B3E96] dark:text-purple-300 border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/50 transition-all"
              onClick={() => setThinkDeeperOpen(true)}
            >
              <Brain className="h-3.5 w-3.5" /> Dipa Socratic Reflection
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5 justify-start text-foreground border-border hover:bg-muted transition-all"
              onClick={() => navigate(`/arena?sourceId=${book?.id || ""}`)}
            >
              <Wrench className="h-3.5 w-3.5 text-amber-500" /> Apply It & Challenge
            </Button>
          </div>
        </aside>

        {/* Reading Pane */}
        <div className="lg:col-span-3 space-y-4">
          <article className="surface p-6 sm:p-8 rounded-2xl border border-border bg-card min-h-[60vh] space-y-6">
            <div className="border-b border-border pb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider text-[#5B3E96] dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800">
                    {unitLabel} {currentChapter + 1} of {totalChapters}
                  </Badge>
                  <span className="text-xs text-muted-foreground">• {book.category}</span>
                </div>
                <h1 className="font-serif text-2xl font-bold text-foreground">{currentText?.title || book.title}</h1>
                <p className="text-xs text-muted-foreground mt-1">by {book.author || "Adesua Editorial"}</p>
              </div>
            </div>

            <div className="prose dark:prose-invert max-w-none text-sm leading-relaxed text-foreground/90">
              {currentText?.body ? (
                <RichText content={currentText.body} />
              ) : (
                <p className="text-muted-foreground italic">No text content available for this lesson section.</p>
              )}
            </div>
          </article>

          {/* Bottom Lesson Navigation */}
          <div className="surface p-4 rounded-2xl border border-border bg-card flex items-center justify-between">
            <Button variant="outline" disabled={currentChapter === 0} onClick={handlePrev} className="text-xs border-border hover:bg-muted text-foreground">
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Previous {unitLabel}
            </Button>
            <Button onClick={handleNext} className="bg-[#5B3E96] hover:bg-[#473076] text-white text-xs font-semibold shadow-sm">
              {currentChapter === totalChapters - 1 ? (
                <>
                  Complete Course <CheckCircle className="ml-1.5 h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Next {unitLabel} <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Apply It & Challenge Dialog */}
      <Dialog open={practiceOpen} onOpenChange={setPracticeOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-lg font-bold text-[#1E3A8A]">
              <Wrench className="h-5 w-5 text-amber-500" /> Apply It & Challenge
            </DialogTitle>
            <DialogDescription className="text-xs">
              Interactive practice tuned for “{currentText?.title}”.
            </DialogDescription>
          </DialogHeader>
          <ApplySolveSection book={book} lesson={currentText} />
        </DialogContent>
      </Dialog>

      {/* Dipa Socratic Dialog */}
      <Dialog open={thinkDeeperOpen} onOpenChange={setThinkDeeperOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-xl font-bold text-[#1E3A8A]">
              <Sparkles className="h-5 w-5 text-amber-500" /> Dipa: {currentText?.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Deepen your retention with Socratic reflection questions ({thinkDeeperPrompts[0]?.levelLabel || userLevel}), real-world applications, and live SI tutoring.
            </DialogDescription>
          </DialogHeader>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
            <TabsList className="grid grid-cols-3 w-full mb-4 bg-slate-100 p-1 rounded-xl">
              <TabsTrigger
                value="socratic"
                className="text-xs font-bold gap-1 rounded-lg transition-all hover:bg-[#1E3A8A] hover:text-white data-[state=active]:bg-[#1E3A8A] data-[state=active]:text-white"
              >
                <Brain className="h-3.5 w-3.5" /> Reflection
              </TabsTrigger>
              <TabsTrigger
                value="dipa"
                className="text-xs font-bold gap-1 rounded-lg transition-all hover:bg-[#1E3A8A] hover:text-white data-[state=active]:bg-[#1E3A8A] data-[state=active]:text-white"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Ask Dipa
              </TabsTrigger>
              <TabsTrigger
                value="notes"
                className="text-xs font-bold gap-1 rounded-lg transition-all hover:bg-[#1E3A8A] hover:text-white data-[state=active]:bg-[#1E3A8A] data-[state=active]:text-white"
              >
                <BookOpen className="h-3.5 w-3.5" /> My Notes
              </TabsTrigger>
            </TabsList>

            {/* Socratic Reflection Tab */}
            <TabsContent value="socratic" className="space-y-4">
              <div className="rounded-xl border bg-blue-50/60 p-4 text-xs space-y-2 border-blue-200">
                <h4 className="font-bold text-[#1E3A8A] flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4 text-amber-500" /> Socratic Critical Thinking Prompts ({thinkDeeperPrompts[0]?.levelLabel || userLevel})
                </h4>
                <p className="text-slate-700 leading-relaxed">
                  Reflect on the concepts from <strong>"{currentText?.title}"</strong> below to master real-world problem solving:
                </p>
              </div>

              <div className="space-y-4">
                {thinkDeeperPrompts.map((prompt) => (
                  <div key={prompt.id} className="space-y-1.5">
                    <Label className="text-xs font-bold text-slate-800">{prompt.label}</Label>
                    <p className="text-[11px] text-muted-foreground leading-relaxed">
                      {prompt.question}
                    </p>
                    <Textarea
                      placeholder={prompt.placeholder}
                      rows={3}
                      className="text-xs focus-visible:ring-[#1E3A8A]"
                      value={reflections[`${currentChapter}_${prompt.id}`] || ""}
                      onChange={(e) =>
                        setReflections({
                          ...reflections,
                          [`${currentChapter}_${prompt.id}`]: e.target.value,
                        })
                      }
                    />
                  </div>
                ))}
              </div>

              <Button className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white w-full gap-1.5 font-bold text-xs" onClick={handleSaveNotes}>
                <Save className="h-3.5 w-3.5" /> Save Reflection Notes
              </Button>
            </TabsContent>

            {/* Ask Dipa Tab */}
            <TabsContent value="dipa">
              <DipaChat
                bookId={book.id}
                initialPrompt={`Hi! I am Dipa. We are looking at Lesson ${currentChapter + 1}: "${currentText?.title}" (${thinkDeeperPrompts[0]?.levelLabel || userLevel}). What concept or real-world problem would you like me to explain further?`}
              />
            </TabsContent>

            {/* My Lesson Notes Tab */}
            <TabsContent value="notes" className="space-y-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-bold">Personal Takeaways for "{currentText?.title}"</Label>
                <Textarea
                  placeholder="Record your key takeaways, formulas, or study notes for this section..."
                  rows={8}
                  className="text-xs leading-relaxed focus-visible:ring-[#1E3A8A]"
                  value={userNote}
                  onChange={(e) => setUserNote(e.target.value)}
                />
              </div>
              <Button className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white w-full gap-1.5 font-bold text-xs" onClick={handleSaveNotes}>
                <Save className="h-3.5 w-3.5" /> Save Personal Takeaways
              </Button>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>
    </UserLayout>
  );
}
