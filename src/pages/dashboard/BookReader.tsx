import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ReactReader } from "react-reader";
import pdfWorkerUrl from "pdfjs-dist/legacy/build/pdf.worker.min.mjs?url";
import { useApp } from "@/lib/store";
import { appwrite } from "@/lib/appwrite";
import UserLayout from "@/pages/dashboard/UserLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  BookOpen,
  Download,
  Maximize,
  FileText,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  Sun,
  Moon,
  Type,
} from "lucide-react";
import { EmptyState } from "@/components/States";
import { AskDipa } from "@/components/AskDipa";
import { ListenButton } from "@/components/voice/ListenButton";
import { useDipaVoice } from "@/lib/useDipaVoice";

export default function BookReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const books = useApp((s) => s.books);
  const recordReadingProgress = useApp((s) => (s as any).recordReadingProgress);

  const book = books.find((b) => b.id === id);

  // Authoritative document URL resolution
  const documentUrl = useMemo(() => {
    if (!book) return null;
    const rawUrl = book.externalUrl || book.fileName || null;
    if (!rawUrl) return null;

    if (
      rawUrl.startsWith("http://") ||
      rawUrl.startsWith("https://") ||
      rawUrl.startsWith("blob:") ||
      rawUrl.startsWith("data:")
    ) {
      return rawUrl;
    }

    if (rawUrl.length > 3 && !rawUrl.includes("/")) {
      const appwriteUrl = appwrite.getFileViewUrl("materials", rawUrl);
      if (appwriteUrl) return appwriteUrl;
    }

    return rawUrl;
  }, [book]);

  const isValidHttpUrl = useMemo(() => {
    if (!documentUrl) return false;
    return (
      documentUrl.startsWith("http://") ||
      documentUrl.startsWith("https://") ||
      documentUrl.startsWith("blob:") ||
      documentUrl.startsWith("data:")
    );
  }, [documentUrl]);

  /**
   * Format is derived from the ORIGINAL uploaded file name first (e.g.
   * "The African Brain.epub"). Storage links carry no extension, so relying on
   * the URL alone made every EPUB fall back to the download card.
   */
  const [sniffedKind, setSniffedKind] = useState("");

  const namedKind = useMemo(() => {
    const candidates = [book?.fileName, book?.externalUrl, documentUrl].filter(Boolean) as string[];
    for (const c of candidates) {
      const decoded = decodeURIComponent(c).toLowerCase();
      const m = decoded.match(/\.(epub|pdf|docx?|txt|pptx?|xlsx?)(?:$|[?#&])/);
      if (m) return m[1];
    }
    return "";
  }, [book, documentUrl]);

  const fileKind = namedKind || sniffedKind;

  const isEpub = fileKind === "epub";
  const isPdf = fileKind === "pdf";
  const isOfficeDoc = ["doc", "docx", "ppt", "pptx", "xls", "xlsx"].includes(fileKind);


  // EPUB Reader State
  const [location, setLocation] = useState<string | number>(0);
  const [toc, setToc] = useState<any[]>([]);
  const [readerProgressPct, setReaderProgressPct] = useState(0);
  const renditionRef = useRef<any>(null);
  const [epubData, setEpubData] = useState<ArrayBuffer | null>(null);
  const [epubError, setEpubError] = useState<string | null>(null);
  const [epubLoading, setEpubLoading] = useState(false);
  // Text rendered by the EPUB reader, used by the audio player so uploaded
  // books can be listened to even when their content is not stored in book.raw.
  const [readerText, setReaderText] = useState("");
  const [readerTextLoading, setReaderTextLoading] = useState(false);

  // Typography & Theme Controls
  const [fontSize, setFontSize] = useState(100); // 100%
  const [themeMode, setThemeMode] = useState<"light" | "sepia" | "dark">("light");

  // Viewer modes: epub, native iframe, google cloud viewer, text reader, or workspace
  const [viewMode, setViewMode] = useState<"epub" | "native" | "google" | "text" | "workspace">("native");
  const [coverError, setCoverError] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  /**
   * Older uploads were stored without their file name, so the format is asked
   * of the server itself before deciding how to display the file.
   */
  useEffect(() => {
    let cancelled = false;
    setSniffedKind("");
    if (namedKind || !isValidHttpUrl || !documentUrl) return;
    void (async () => {
      try {
        const res = await fetch(documentUrl, { method: "HEAD", mode: "cors" });
        const type = (res.headers.get("content-type") || "").toLowerCase();
        const map: Array<[string, string]> = [
          ["epub", "epub"],
          ["pdf", "pdf"],
          ["wordprocessingml", "docx"],
          ["msword", "doc"],
          ["presentationml", "pptx"],
          ["spreadsheetml", "xlsx"],
          ["text/plain", "txt"],
        ];
        const hit = map.find(([needle]) => type.includes(needle));
        if (!cancelled && hit) setSniffedKind(hit[1]);
      } catch {
        /* keep the default viewer */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [namedKind, isValidHttpUrl, documentUrl]);


  useEffect(() => {
    if (isEpub && isValidHttpUrl) {
      setViewMode("epub");
    } else if (isOfficeDoc && isValidHttpUrl) {
      setViewMode("google");
    } else if (!isValidHttpUrl && (book?.lessons?.length || book?.raw)) {
      setViewMode("text");
    } else if (!isValidHttpUrl) {
      setViewMode("workspace");
    } else {
      setViewMode("native");
    }
  }, [isEpub, isOfficeDoc, isValidHttpUrl, book]);

  /**
   * Extract selectable text from uploaded PDFs so Dipa Voice reads the document
   * itself rather than only its description. Scanned image-only PDFs naturally
   * have no text layer and fall back to the book metadata below.
   */
  useEffect(() => {
    let cancelled = false;
    if (!isPdf || !isValidHttpUrl || !documentUrl) {
      if (!isPdf) setReaderTextLoading(false);
      return;
    }

    setReaderText("");
    setReaderTextLoading(true);
    let pdfDocument: any = null;
    void (async () => {
      try {
        const response = await fetch(documentUrl, { mode: "cors" });
        if (!response.ok) throw new Error(`Server responded ${response.status}`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
        const loadingTask = pdfjs.getDocument({ data: bytes });
        pdfDocument = await loadingTask.promise;
        const pages: string[] = [];

        for (let pageNumber = 1; pageNumber <= pdfDocument.numPages; pageNumber += 1) {
          if (cancelled) return;
          const page = await pdfDocument.getPage(pageNumber);
          const pageContent = await page.getTextContent();
          const pageText = pageContent.items
            .map((item: any) => typeof item?.str === "string" ? item.str : "")
            .filter(Boolean)
            .join(" ")
            .trim();
          if (pageText) pages.push(pageText);
          page.cleanup?.();
        }

        if (!cancelled) setReaderText(pages.join("\n\n").trim());
      } catch (err: any) {
        if (!cancelled) {
          console.warn("Could not extract PDF text for Dipa Voice:", err?.message || err);
          setReaderText("");
        }
      } finally {
        if (pdfDocument) {
          try { await pdfDocument.destroy(); } catch { /* ignore cleanup errors */ }
        }
        if (!cancelled) setReaderTextLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      if (pdfDocument) void pdfDocument.destroy().catch(() => {});
    };
  }, [isPdf, isValidHttpUrl, documentUrl]);

  /**
   * EPUB files are fetched as raw data. Passing the storage link straight to
   * epub.js fails whenever the file is served without an .epub extension, so we
   * download it once and hand the reader the bytes.
   */
  useEffect(() => {
    let cancelled = false;
    if (!isEpub || !isValidHttpUrl || !documentUrl) {
      setEpubData(null);
      setEpubError(null);
      return;
    }
    setEpubLoading(true);
    setEpubError(null);
    fetch(documentUrl, { mode: "cors" })
      .then((res) => {
        if (!res.ok) throw new Error(`Server responded ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (cancelled) return;
        setEpubData(buf);
        setEpubLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setEpubData(null);
        setEpubLoading(false);
        setEpubError(err?.message || "Could not download this book file.");
      });
    return () => {
      cancelled = true;
    };
  }, [isEpub, isValidHttpUrl, documentUrl]);


  // Fullscreen support
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch((err) => {
        console.error(`Error enabling fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  // EPUB Location Changed & Progress Tracker
  const handleLocationChanged = (epubLocation: string | number) => {
    setLocation(epubLocation);
    if (renditionRef.current && renditionRef.current.location) {
      const loc = renditionRef.current.location;
      if (loc.start && loc.start.percentage) {
        const pct = Math.round(loc.start.percentage * 100);
        setReaderProgressPct(pct);
        if (recordReadingProgress && book) {
          recordReadingProgress(book.id, pct);
        }
      }
    }
  };

  // Font Size Handler for EPUB
  const changeFontSize = (delta: number) => {
    const newSize = Math.max(80, Math.min(160, fontSize + delta));
    setFontSize(newSize);
    if (renditionRef.current) {
      renditionRef.current.themes.fontSize(`${newSize}%`);
    }
  };

  // Theme Handler for EPUB
  const applyTheme = (mode: "light" | "sepia" | "dark") => {
    setThemeMode(mode);
    if (!renditionRef.current) return;
    const rendition = renditionRef.current;
    if (mode === "dark") {
      rendition.themes.register("dark", {
        body: { background: "#0F172A !important", color: "#F1F5F9 !important" },
        p: { color: "#F1F5F9 !important" },
      });
      rendition.themes.select("dark");
    } else if (mode === "sepia") {
      rendition.themes.register("sepia", {
        body: { background: "#FBF0D9 !important", color: "#4A3B32 !important" },
        p: { color: "#4A3B32 !important" },
      });
      rendition.themes.select("sepia");
    } else {
      rendition.themes.select("default");
    }
  };

  if (!book) {
    return (
      <UserLayout activeKey="library">
        <div className="min-h-[60vh] flex items-center justify-center">
          <EmptyState title="Book not found" description="The requested book could not be located in the library catalog." />
        </div>
      </UserLayout>
    );
  }

  const isThirdPartyLiterature = book.kind === "third_party";
  const lessonsList = book.lessons || [];
  const currentLesson = lessonsList[activeChapterIdx];

  const goToChapter = (idx: number) => {
    const target = Math.min(Math.max(idx, 0), Math.max(lessonsList.length - 1, 0));
    setActiveChapterIdx(target);

    const voiceState = useDipaVoice.getState();
    if (voiceState.activeContent) {
      const nextLesson = lessonsList[target];
      if (nextLesson) {
        voiceState.startListening({
          id: `book_${book.id}_ch${target}`,
          title: nextLesson.title || book.title,
          subtitle: `Chapter ${target + 1} of ${lessonsList.length} · ${book.title}`,
          category: book.category,
          text: nextLesson.body || nextLesson.title,
        });
      }
    }
  };

  // Render Reader Content
  const readerContent = (
    <div ref={containerRef} className={`space-y-4 ${isFullscreen ? 'fixed inset-0 z-50 bg-[#FAF6F0] p-6 overflow-y-auto' : ''}`}>
      {/* Top Header Controls Bar */}
      <div className="surface p-4 rounded-2xl border bg-card flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-xs">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/library")} className="h-8 px-2 text-xs">
            <ArrowLeft className="h-4 w-4 mr-1.5" /> Back to Library
          </Button>
          <div>
            <h1 className="font-serif text-lg font-bold text-slate-900 line-clamp-1">{book.title}</h1>
            <p className="text-[11px] text-muted-foreground">
              {book.author || "Institution Publication"} · <span className="capitalize">{book.category}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Format / Viewer Selector Controls */}
          {isValidHttpUrl && (
            <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs">
              {isEpub && (
                <button
                  onClick={() => setViewMode("epub")}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    viewMode === "epub" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  EPUB Reader 📖
                </button>
              )}
              <button
                onClick={() => setViewMode("native")}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  viewMode === "native" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Native Document
              </button>
              <button
                onClick={() => setViewMode("google")}
                className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                  viewMode === "google" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Cloud Viewer
              </button>
              {(book.raw || lessonsList.length > 0) && (
                <button
                  onClick={() => setViewMode("text")}
                  className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${
                    viewMode === "text" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Reader View
                </button>
              )}
            </div>
          )}

          {/* Typography Controls for EPUB & Text Reader */}
          {(viewMode === "epub" || viewMode === "text") && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => changeFontSize(-10)}
                className="px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded"
                title="Decrease font size"
              >
                A-
              </button>
              <span className="text-[10px] font-mono text-slate-500">{fontSize}%</span>
              <button
                onClick={() => changeFontSize(10)}
                className="px-2 py-0.5 text-xs font-bold text-slate-700 hover:bg-white rounded"
                title="Increase font size"
              >
                A+
              </button>

              <div className="h-4 w-[1px] bg-slate-300 mx-1" />

              <button
                onClick={() => applyTheme("light")}
                className={`p-1 rounded ${themeMode === "light" ? "bg-white text-amber-600 shadow-xs" : "text-slate-600"}`}
                title="Light mode"
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => applyTheme("dark")}
                className={`p-1 rounded ${themeMode === "dark" ? "bg-slate-900 text-white shadow-xs" : "text-slate-600"}`}
                title="Dark mode"
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <Button variant="outline" size="sm" onClick={toggleFullscreen} className="text-xs gap-1.5 font-bold">
            <Maximize className="h-3.5 w-3.5" /> Fullscreen
          </Button>

          {documentUrl && (
            <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
              <Button variant="outline" size="sm" className="text-xs gap-1.5 font-bold">
                <Download className="h-3.5 w-3.5" /> Download
              </Button>
            </a>
          )}
        </div>
      </div>

      {/* Main Reader Grid */}
      <div className={`grid gap-6 ${isFullscreen ? 'h-[calc(100vh-90px)] grid-cols-1 lg:grid-cols-5' : 'lg:grid-cols-4'} items-start`}>
        {/* Left Sidebar: Book Cover, TOC & Dipa Assistant */}
        <aside className={`surface p-5 rounded-2xl border bg-card ${isFullscreen ? 'h-full overflow-y-auto lg:col-span-1' : 'lg:sticky lg:top-4'} space-y-4`}>
          {/* Cover Image Banner */}
          {!isFullscreen && (
            book.cover && !coverError ? (
              <div className="overflow-hidden rounded-xl border bg-slate-100 shadow-xs">
                <img
                  src={book.cover}
                  alt={book.title}
                  onError={() => setCoverError(true)}
                  className="h-44 w-full object-cover"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-purple-200 bg-gradient-to-br from-[#5B3E96] to-[#3B2568] p-5 text-white shadow-xs text-center space-y-2">
                <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center mx-auto">
                  <BookOpen className="h-5 w-5 text-purple-200" />
                </div>
                <p className="font-serif font-bold text-sm line-clamp-2">{book.title}</p>
                <p className="text-[10px] text-purple-200">{book.author || "Institution Publication"}</p>
                <Badge className="bg-purple-400/20 text-purple-200 border-purple-300/30 text-[9px] font-semibold uppercase">
                  {book.category}
                </Badge>
              </div>
            )
          )}

          {/* Reading Progress Indicator */}
          {readerProgressPct > 0 && (
            <div className="space-y-1 border-t pt-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
                <span>Reading Progress</span>
                <span className="font-mono text-[#5B3E96] font-bold">{readerProgressPct}%</span>
              </div>
              <Progress value={readerProgressPct} className="h-1.5 bg-slate-100" />
            </div>
          )}

          {/* EPUB Table of Contents (TOC) */}
          {viewMode === "epub" && toc.length > 0 && (
            <div>
              <h2 className="font-bold text-xs tracking-wide uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#5B3E96]" /> Table of Contents ({toc.length})
              </h2>
              <div className="space-y-1 max-h-[35vh] overflow-y-auto pr-1">
                {toc.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => setLocation(item.href)}
                    className="w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all text-slate-700 hover:bg-purple-50 hover:text-[#5B3E96] truncate"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Chapter / Lessons Navigation for Text Mode */}
          {viewMode === "text" && lessonsList.length > 0 && (
            <div>
              <h2 className="font-bold text-xs tracking-wide uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#5B3E96]" /> Chapters & Modules ({lessonsList.length})
              </h2>
              <div className="space-y-1 max-h-[35vh] overflow-y-auto pr-1">
                {lessonsList.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => goToChapter(idx)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      activeChapterIdx === idx
                        ? "bg-[#5B3E96] text-white font-bold shadow-xs"
                        : "text-slate-700 hover:bg-purple-50 hover:text-[#5B3E96]"
                    }`}
                  >
                    <span className="line-clamp-1">{idx + 1}. {item.title}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Audio Listening & Literature Assistant */}
          <div className="border-t pt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Audiobook & Assistant
            </p>
            <ListenButton
              contentId={currentLesson ? `book_${book.id}_ch${activeChapterIdx}` : (readerText ? `book_${book.id}_document_${viewMode}_${readerText.length}_${readerText.slice(0, 48)}` : `book_${book.id}`)}
              title={currentLesson ? `${currentLesson.title}` : book.title}
              subtitle={currentLesson ? `Chapter ${activeChapterIdx + 1} · ${book.title}` : book.author || "Audiobook"}
              category={book.category}
              text={currentLesson?.body || ((isEpub || isPdf) ? readerText : "") || book.raw || book.description || book.title}
              variant="amber"
              size="sm"
              className="w-full justify-start text-xs"
            />
            <AskDipa
              book={book}
              topic={`${book.title} — Literary Terms, Stanzas & Analysis`}
              label="Ask Dipa Assistant ✨"
              className="w-full justify-start text-xs bg-[#5B3E96] hover:bg-[#473076]"
            />
          </div>
        </aside>

        {/* Reading Canvas Container */}
        <div className={`${isFullscreen ? 'h-full lg:col-span-4' : 'lg:col-span-3'} space-y-4 flex flex-col`}>
          <div className={`surface rounded-2xl border overflow-hidden shadow-md w-full relative ${
            themeMode === "dark" ? "bg-slate-900 text-white" : themeMode === "sepia" ? "bg-[#FBF0D9] text-[#4A3B32]" : "bg-white text-slate-900"
          } ${isFullscreen ? 'flex-1' : 'h-[78vh]'}`}>

            {/* Mode A: EPUB Reflowable Reader (react-reader + epubjs) */}
            {viewMode === "epub" && isValidHttpUrl ? (
              <div className="h-full w-full relative">
                {epubLoading && !epubData ? (
                  <div className="h-full w-full flex items-center justify-center text-xs text-slate-500">
                    Opening book…
                  </div>
                ) : epubError && !epubData ? (
                  <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-8 text-center">
                    <p className="text-sm font-semibold text-slate-800">This book file could not be opened</p>
                    <p className="text-xs text-slate-500 max-w-sm">{epubError}</p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {(book.raw || lessonsList.length > 0) && (
                        <Button size="sm" className="text-xs bg-[#5B3E96] hover:bg-[#432A74]" onClick={() => setViewMode("text")}>
                          Read the text version
                        </Button>
                      )}
                      {documentUrl && (
                        <a href={documentUrl} target="_blank" rel="noopener noreferrer">
                          <Button size="sm" variant="outline" className="text-xs">Open file directly</Button>
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <ReactReader
                    url={(epubData as any) ?? documentUrl!}
                    location={location}
                    locationChanged={handleLocationChanged}
                    tocChanged={(tocItems) => setToc(tocItems)}
                    getRendition={(rendition) => {
                      renditionRef.current = rendition;
                      rendition.themes.fontSize(`${fontSize}%`);
                      const captureRenderedText = () => {
                        try {
                          const contents = rendition.getContents?.() || [];
                          const text = contents
                            .map((content: any) => content?.document?.body?.innerText || "")
                            .filter(Boolean)
                            .join("\n\n")
                            .trim();
                          if (text) setReaderText(text);
                        } catch {
                          // The EPUB may still be rendering; the next render event retries.
                        }
                      };
                      rendition.on("rendered", captureRenderedText);
                      rendition.on("relocated", captureRenderedText);
                      // Capture the current spread too; it may have rendered before listeners attached.
                      captureRenderedText();
                    }}
                  />
                )}
              </div>

            ) : viewMode === "text" || (!isValidHttpUrl && (lessonsList.length > 0 || book.raw)) ? (
              /* Mode B: Reflowable Text / Chapter Reader View */
              <div className="h-full w-full p-6 sm:p-10 overflow-y-auto text-left space-y-6">
                {currentLesson ? (
                  <article className="max-w-3xl mx-auto space-y-4">
                    <div className="border-b pb-4 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider">
                        Chapter {activeChapterIdx + 1} of {lessonsList.length}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          disabled={activeChapterIdx === 0}
                          onClick={() => goToChapter(activeChapterIdx - 1)}
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1"
                        >
                          <ChevronLeft className="h-3 w-3" /> Prev
                        </Button>
                        <Button
                          disabled={activeChapterIdx === lessonsList.length - 1}
                          onClick={() => goToChapter(activeChapterIdx + 1)}
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1"
                        >
                          Next <ChevronRight className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                    <h2 className="font-serif text-2xl font-bold mt-1" style={{ fontSize: `${fontSize * 0.25}px` }}>
                      {currentLesson.title}
                    </h2>
                    <div
                      className="prose prose-slate max-w-none leading-relaxed whitespace-pre-wrap font-sans"
                      style={{ fontSize: `${fontSize * 0.15}px` }}
                    >
                      {currentLesson.body}
                    </div>
                  </article>
                ) : (
                  <article className="max-w-3xl mx-auto space-y-4">
                    <h2 className="font-serif text-2xl font-bold border-b pb-3" style={{ fontSize: `${fontSize * 0.25}px` }}>
                      {book.title} — Published Content
                    </h2>
                    <div
                      className="prose prose-slate max-w-none leading-relaxed whitespace-pre-wrap font-sans"
                      style={{ fontSize: `${fontSize * 0.15}px` }}
                    >
                      {book.raw || book.description}
                    </div>
                  </article>
                )}
              </div>
            ) : viewMode === "google" && isValidHttpUrl ? (
              /* Mode C: Google Docs Cloud Embedded Viewer */
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(documentUrl)}&embedded=true`}
                className="w-full h-full border-0 bg-white"
                title={book.title}
              />
            ) : viewMode === "native" && isValidHttpUrl ? (
              /* Mode D: Native iFrame Browser Viewer (PDF/DOC) */
              <iframe
                src={documentUrl}
                className="w-full h-full border-0 bg-white"
                title={book.title}
              />
            ) : (
              /* Mode E: Interactive Document Workspace Fallback */
              <div className="h-full w-full bg-white p-8 overflow-y-auto flex flex-col items-center justify-center text-center space-y-5">
                <div className="h-20 w-20 rounded-3xl bg-purple-50 text-[#5B3E96] flex items-center justify-center border border-purple-100 shadow-sm">
                  <FileText className="h-10 w-10" />
                </div>
                <div className="max-w-md space-y-2">
                  <h3 className="font-serif text-xl font-bold text-slate-900">{book.title}</h3>
                  <p className="text-xs text-slate-600">
                    Published document: <strong className="font-mono text-purple-700">{book.fileName || book.title}</strong>
                  </p>
                  <p className="text-xs text-slate-500">
                    Click below to open or download the published file, or use Dipa Assistant to analyze key chapters and terms.
                  </p>
                </div>
                {documentUrl && (
                  <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
                    <Button className="bg-[#5B3E96] hover:bg-[#432A74] text-white font-bold text-xs py-3 px-6 rounded-xl shadow-md flex items-center gap-2">
                      <Download className="h-4 w-4" /> Download / Open Document
                    </Button>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  return <UserLayout activeKey="library">{readerContent}</UserLayout>;
}
