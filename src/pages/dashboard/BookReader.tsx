import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp, useProgress } from "@/lib/store";
import { UserLayout } from "./UserLayout";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, ArrowRight, Bookmark, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { LoadingState, EmptyState } from "@/components/States";
import { ApplySolveSection } from "@/components/interactive/ApplySolveSection";
import { LeadershipExperience } from "@/components/interactive/LeadershipExperience";
import { LiteratureReflectionSection } from "@/components/interactive/LiteratureReflectionSection";
import { AskDipa } from "@/components/AskDipa";

export default function BookReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const books = useApp((s) => s.books);
  const progress = useProgress();
  const setProgress = useApp((s) => s.setProgress);

  const book = books.find((b) => b.id === id);
  const [currentChapter, setCurrentChapter] = useState(0);

  useEffect(() => {
    if (book) {
      const savedPage = progress.reading[book.id];
      if (savedPage) {
        // approximate chapter index based on saved progress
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
      // Update reading progress percentages
      const pct = Math.round((next / totalChapters) * 100);
      setProgress({
        reading: { ...progress.reading, [book.id]: pct },
      });
    } else {
      // Completed last chapter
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

  return (
    <UserLayout activeKey="library">
      <div className="mb-6 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate("/library")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back to Library
        </Button>
        <div className="flex items-center gap-3">
          <AskDipa book={book} lesson={book.lessons?.[currentChapter]} variant="outline" />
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
                className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  idx === currentChapter
                    ? "bg-[#5B3E96]/10 text-[#5B3E96] font-semibold"
                    : "text-muted-foreground hover:bg-slate-50"
                }`}
              >
                {idx + 1}. {ch.title}
              </button>
            ))}
          </div>
        </div>

        {/* Main Content Area: L&G Interactive Experience or Standard Lesson + Interactive AI Component */}
        <div className="lg:col-span-3 space-y-6">
          {isLeadership ? (
            <LeadershipExperience book={book} lessonIndex={currentChapter} />
          ) : (
            <div className="surface flex flex-col justify-between p-6 sm:p-8 rounded-2xl border bg-card min-h-[50vh] relative">
              <div>
                <h1 className="font-serif text-2xl font-bold text-slate-900 border-b pb-3 mb-6">
                  {currentText?.title}
                </h1>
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
          )}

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
      </div>
    </UserLayout>
  );
}
