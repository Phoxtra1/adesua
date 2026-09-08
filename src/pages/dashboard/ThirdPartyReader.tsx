import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { DipaChat } from "@/components/DipaChat";
import { ArrowLeft, ArrowRight, Sparkles, CheckCircle, Brain, BookOpen, Lightbulb, Save, Wrench, FileText, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/States";
import { LiteratureReflectionSection } from "@/components/interactive/LiteratureReflectionSection";
import { ApplySolveSection } from "@/components/interactive/ApplySolveSection";
import { RichText } from "@/components/RichText";
import { splitIntoLessons, cleanChapterTitle } from "@/lib/contentFormat";
import { getMaterialUnitLabel } from "@/lib/libraryCategories";
import { getThinkDeeperPrompts } from "@/lib/learningActivities";
import { ListenButton } from "@/components/voice/ListenButton";
import { AskDipa } from "@/components/AskDipa";
// Safe Reader Fallback for EPUB files
function SafeEpubReader({ url, title }: { url: string; title: string }) {
  return (
    <iframe
      src={url}
      className="w-full h-full border-0 bg-white"
      title={title}
    />
  );
}


export default function ThirdPartyReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const books = useApp((s) => s.books);
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);

  const currentUserId = useApp((s) => s.currentUserId);
  const currentUser = useApp((s) => s.users.find((u) => u.id === currentUserId));

  const book = books.find((b) => b.id === id);
  const userLevel = currentUser?.level || book?.level || "JHS";
  const [currentChapter, setCurrentChapter] = useState(0);

  const documentUrl = useMemo(() => {
    if (!book) return null;
    const candidate = book.externalUrl || book.fileName;
    if (!candidate) return null;
    if (candidate) {
      return candidate;
    }
    return null;
  }, [book]);

  const isEpub = useMemo(() => {
    return documentUrl?.toLowerCase().includes(".epub");
  }, [documentUrl]);

  const [viewMode, setViewMode] = useState<"pdf" | "text">("text");
  const [location, setLocation] = useState<string | number>(0);

  // Dipa / practice state
  const [thinkDeeperOpen, setThinkDeeperOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"socratic" | "dipa" | "notes">("socratic");
  const [userNote, setUserNote] = useState("");
  const [reflections, setReflections] = useState<Record<string, string>>({});

  /**
   * Chapters/sections always come from the full authored material. Structured lessons
   * are used when present; otherwise the raw content is split (never trimmed).
   */
  const chapters = useMemo(() => {
    if (!book) return [];
    const structured = (book.lessons ?? [])
      .map((lesson, index) => {
        const legacy = lesson as typeof lesson & {
          content?: string;
          text?: string;
          name?: string;
          heading?: string;
        };
        const rawTitle = String(legacy.title ?? legacy.name ?? legacy.heading ?? `Chapter ${index + 1}`).trim();
        return {
          title: cleanChapterTitle(rawTitle),
          body: String(legacy.body ?? legacy.content ?? legacy.text ?? "").trim(),
        };
      })
      .filter((lesson) => lesson.body.length || lesson.title.length);
    const rawText = (book.raw ?? "").trim();

    const withBody = structured.filter((l) => (l.body ?? "").trim().length > 40);
    const structuredLength = structured.reduce((n, l) => n + (l.body?.length ?? 0), 0);

    const coversLessons = structured.length > 0 && withBody.length >= Math.max(1, Math.ceil(structured.length * 0.7));
    const coversText = !rawText || structuredLength >= rawText.length * 0.6;

    if (coversLessons && coversText) return structured;
    if (rawText) return splitIntoLessons(rawText, book.title || "Introduction", book.category);
    if (structured.length) return structured;
    return [{ title: "Main Content", body: book.description ?? "" }];
  }, [book]);

  const unitLabel = book ? getMaterialUnitLabel(book.category, book.title) : "Section";
  const totalChapters = chapters.length;
  const currentText = chapters[Math.min(currentChapter, Math.max(totalChapters - 1, 0))];

  /** Dynamic Dipa prompts tailored to subject, level & active chapter */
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

  if (!book) {
    return (
      <UserLayout activeKey="library">
        <EmptyState title="Book not found" description="The study material you requested could not be located." />
      </UserLayout>
    );
  }

  const isThirdPartyLiterature =
    book.kind === "third_party" ||
    ["novel", "novels", "poem", "poems", "drama", "storybook", "storybooks", "literature"].some(
      (k) =>
        book.category?.toLowerCase().includes(k) ||
        book.title?.toLowerCase().includes(k)
    );

  const goTo = (idx: number) => {
    const target = Math.min(Math.max(idx, 0), Math.max(totalChapters - 1, 0));
    setCurrentChapter(target);
    setSearchParams({ chapter: String(target + 1) }, { replace: true });
    const pct = totalChapters > 1 ? Math.round((target / (totalChapters - 1)) * 100) : 0;
    setProgress({ reading: { ...progress.reading, [book.id]: pct } });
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
          {documentUrl && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border">
              <Button
                variant={viewMode === "text" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("text")}
                className={`text-xs h-7 px-2.5 font-bold rounded-lg ${
                  viewMode === "text" ? "bg-[#1E3A8A] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 mr-1" /> Text Reader
              </Button>
              <Button
                variant={viewMode === "pdf" ? "default" : "ghost"}
                size="sm"
                onClick={() => setViewMode("pdf")}
                className={`text-xs h-7 px-2.5 font-bold rounded-lg ${
                  viewMode === "pdf" ? "bg-[#1E3A8A] text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="h-3.5 w-3.5 mr-1" /> PDF Document
              </Button>
            </div>
          )}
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
          {/* Book Cover Banner */}
          {book.cover ? (
            <div className="overflow-hidden rounded-xl border bg-slate-100 shadow-xs">
              <img src={book.cover} alt={book.title} className="h-44 w-full object-cover" />
            </div>
          ) : isThirdPartyLiterature && (
            <div className="rounded-xl border border-purple-200 bg-gradient-to-br from-[#5B3E96] to-[#3B2568] p-4 text-white shadow-xs text-center">
              <BookOpen className="h-7 w-7 mx-auto mb-1.5 text-purple-200" />
              <p className="font-serif font-bold text-xs line-clamp-2">{book.title}</p>
              <p className="text-[10px] text-purple-200 mt-0.5">{book.author || "Third-Party Publication"}</p>
            </div>
          )}

          <div>
            <h2 className="font-bold text-sm tracking-wide uppercase text-slate-800 mb-3">Table of Contents</h2>
            <div className="space-y-1 max-h-[45vh] overflow-y-auto pr-1">
              {chapters.map((ch, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    goTo(idx);

                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                    idx === currentChapter
                      ? "bg-[#1E3A8A]/10 text-[#1E3A8A] font-bold border-l-2 border-[#1E3A8A]"
                      : "text-muted-foreground hover:bg-[#1E3A8A] hover:text-white"
                  }`}
                >
                  {idx + 1}. {ch.title}
                </button>
              ))}
            </div>
          </div>

          {/* Companion activities */}
          <div className="border-t pt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Interactive Companions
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
              className="w-full text-xs gap-1.5 justify-start text-[#1E3A8A] border-[#1E3A8A]/30 hover:bg-[#1E3A8A] hover:text-white hover:border-[#1E3A8A] transition-all"
              onClick={() => setThinkDeeperOpen(true)}
            >
              <Brain className="h-3.5 w-3.5" /> Dipa
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-1.5 justify-start text-slate-700 hover:bg-[#1E3A8A] hover:text-white hover:border-[#1E3A8A] transition-all"
              onClick={() => setPracticeOpen(true)}
            >
              <Wrench className="h-3.5 w-3.5 text-amber-500" />
              {isThirdPartyLiterature ? "Reflection & Discussion" : "Apply It & Challenge"}
            </Button>
          </div>
        </aside>

        {/* Reading Pane */}
        <div className="lg:col-span-3 space-y-4">
          {viewMode === "pdf" && documentUrl ? (
            <div className="space-y-4">
              <div className="surface p-4 rounded-2xl border bg-card flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-serif text-xl font-bold text-slate-900">{book.title}</h1>
                  <p className="text-xs text-muted-foreground mt-0.5">{isThirdPartyLiterature ? "Third-Party Publication" : "Original Author PDF Document"} · {book.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                    <Button variant="outline" size="sm" className="text-xs gap-1.5 font-bold">
                      <ExternalLink className="h-3.5 w-3.5" /> Fullscreen / Download
                    </Button>
                  </a>
                </div>
              </div>
              <div className="surface rounded-2xl border overflow-hidden bg-slate-900 shadow-md h-[78vh] w-full">
                {isEpub ? (
                  <div style={{ height: "100%", width: "100%" }}>
                    <SafeEpubReader
                      url={documentUrl}
                      title={book.title}
                    />
                  </div>
                ) : (
                  <iframe src={documentUrl} className="w-full h-full border-0 bg-white" title={book.title} />
                )}
              </div>
            </div>
          ) : (
            <article className="surface p-6 sm:p-8 rounded-2xl border bg-card min-h-[60vh] space-y-6">
              <div className="border-b pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1E3A8A] bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                      {unitLabel} {currentChapter + 1} of {totalChapters}
                    </span>
                    <span className="text-xs text-muted-foreground">• {book.category}</span>
                  </div>
                  <h1 className="font-serif text-2xl font-bold text-slate-900">{currentText?.title || book.title}</h1>
                  <p className="text-xs text-muted-foreground mt-1">by {book.author || "Adesua Editorial"}</p>
                </div>
              </div>

              <div className="prose prose-slate max-w-none text-sm leading-relaxed text-slate-800">
                {currentText?.body ? (
                  <RichText content={currentText.body} />
                ) : (
                  <p className="text-slate-500 italic">No text content available for this section.</p>
                )}
              </div>
            </article>
          )}

          {/* Bottom Lesson Navigation */}
          <div className="surface p-4 rounded-2xl border bg-card flex items-center justify-between">
            <Button variant="outline" disabled={currentChapter === 0} onClick={handlePrev} className="text-xs hover:bg-[#1E3A8A] hover:text-white">
              <ArrowLeft className="h-3.5 w-3.5 mr-1.5" /> Previous {unitLabel}
            </Button>
            <Button onClick={handleNext} className="bg-[#1E3A8A] hover:bg-[#1E293B] text-white text-xs font-semibold">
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

      {/* Apply It / Challenge / Reflection dialog */}
      <Dialog open={practiceOpen} onOpenChange={setPracticeOpen}>
        <DialogContent className="sm:max-w-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-lg font-bold text-[#1E3A8A]">
              <Wrench className="h-5 w-5 text-amber-500" />
              {isThirdPartyLiterature ? "Reflection & Discussion" : "Apply It & Challenge"}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Interactive practice tuned for “{currentText?.title}”.
            </DialogDescription>
          </DialogHeader>
          {isThirdPartyLiterature ? (
            <LiteratureReflectionSection book={book} lesson={currentText} />
          ) : (
            <ApplySolveSection book={book} lesson={currentText} />
          )}
        </DialogContent>
      </Dialog>

      {/* Dipa Dialog */}
      <Dialog open={thinkDeeperOpen} onOpenChange={setThinkDeeperOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="display flex items-center gap-2 text-xl font-bold text-[#1E3A8A]">
              <Sparkles className="h-5 w-5 text-amber-500" /> Dipa: {currentText?.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Deepen your retention with Socratic reflection questions ({thinkDeeperPrompts[0]?.levelLabel || userLevel}), real-world applications, and live AI tutoring.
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
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Ask Dipa AI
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

            {/* Ask Dipa AI Tutor Tab */}
            <TabsContent value="dipa">
              <DipaChat
                bookId={book.id}
                initialPrompt={`Hi! I am Dipa. We are looking at Chapter ${currentChapter + 1}: "${currentText?.title}" (${thinkDeeperPrompts[0]?.levelLabel || userLevel}). What concept or real-world problem would you like me to explain further?`}
              />
            </TabsContent>

            {/* My Chapter Notes Tab */}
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
