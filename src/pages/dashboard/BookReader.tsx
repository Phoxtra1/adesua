import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { appwrite } from "@/lib/appwrite";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, BookOpen, Download, Maximize, FileText, Globe, ExternalLink, Layers, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/States";
import { AskDipa } from "@/components/AskDipa";

export default function BookReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const books = useApp((s) => s.books);

  const book = books.find((b) => b.id === id);

  // Authoritative document URL resolution
  const documentUrl = useMemo(() => {
    if (!book) return null;
    const rawUrl = book.externalUrl || book.fileName || null;
    if (!rawUrl) return null;

    // Direct absolute HTTP/HTTPS/Blob/Data URL
    if (
      rawUrl.startsWith("http://") ||
      rawUrl.startsWith("https://") ||
      rawUrl.startsWith("blob:") ||
      rawUrl.startsWith("data:")
    ) {
      return rawUrl;
    }

    // Resolve Appwrite storage file ID if stored without host
    if (rawUrl.length > 5 && !rawUrl.includes(" ") && !rawUrl.includes("/")) {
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

  const isEpub = useMemo(() => {
    return documentUrl?.toLowerCase().endsWith(".epub");
  }, [documentUrl]);

  // Viewer modes: native iframe, Google Docs cloud viewer, or Text/Chapter reading mode
  const [viewMode, setViewMode] = useState<"native" | "google" | "text" | "workspace">("native");
  const [coverError, setCoverError] = useState(false);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);

  useEffect(() => {
    if (!isValidHttpUrl && (book?.lessons?.length || book?.raw)) {
      setViewMode("text");
    } else if (!isValidHttpUrl) {
      setViewMode("workspace");
    } else {
      setViewMode("native");
    }
  }, [isValidHttpUrl, book]);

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
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  if (!book) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto flex items-center justify-center">
        <EmptyState title="Book not found" description="The book you requested could not be located." />
      </div>
    );
  }

  const isThirdPartyLiterature = book.kind === "third_party";
  const lessonsList = book.lessons || [];
  const currentLesson = lessonsList[activeChapterIdx];

  return (
    <div ref={containerRef} className={`min-h-screen bg-[#FAF6F0] p-4 sm:p-6 lg:p-8 ${isFullscreen ? 'w-full max-w-none p-0' : 'max-w-7xl mx-auto'}`}>
      {!isFullscreen && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/library")}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Library
          </Button>
        </div>
      )}

      <div className={`grid gap-6 ${isFullscreen ? 'h-screen grid-cols-1 lg:grid-cols-5' : 'lg:grid-cols-4'} items-start`}>
        {/* Table of Contents / Sidebar */}
        <aside className={`surface p-5 rounded-2xl border bg-card ${isFullscreen ? 'h-full overflow-y-auto lg:col-span-1' : 'lg:sticky lg:top-4'} space-y-4`}>
          {/* Book Cover Banner with Error Fallback */}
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

          {/* Chapter / Lessons Navigation */}
          {lessonsList.length > 0 && (
            <div>
              <h2 className="font-bold text-xs tracking-wide uppercase text-slate-500 mb-2 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#5B3E96]" /> Chapters & Modules ({lessonsList.length})
              </h2>
              <div className="space-y-1 max-h-[35vh] overflow-y-auto pr-1">
                {lessonsList.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveChapterIdx(idx);
                      setViewMode("text");
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                      activeChapterIdx === idx && viewMode === "text"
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

          {/* Ask Dipa Assistant */}
          <div className="border-t pt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Literature Assistant
            </p>
            <AskDipa
              book={book}
              topic={`${book.title} — Literary Terms, Stanzas & Analysis`}
              label="Ask Dipa Assistant ✨"
              className="w-full justify-start text-xs bg-[#5B3E96] hover:bg-[#473076]"
            />
          </div>
        </aside>

        {/* Reading Pane */}
        <div className={`${isFullscreen ? 'h-full lg:col-span-4' : 'lg:col-span-3'} space-y-4 flex flex-col`}>
          <div className="surface p-4 rounded-2xl border bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              <h1 className="font-serif text-xl font-bold text-slate-900">{book.title}</h1>
              <p className="text-xs text-muted-foreground mt-0.5">{isThirdPartyLiterature ? "Third-Party Publication" : "Author / Institution Document"} · {book.category}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Viewer Mode Toggles */}
              {isValidHttpUrl && (
                <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs">
                  <button
                    onClick={() => setViewMode("native")}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${viewMode === "native" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    Native Viewer
                  </button>
                  <button
                    onClick={() => setViewMode("google")}
                    className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${viewMode === "google" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"}`}
                  >
                    Google Cloud Viewer
                  </button>
                  {(book.raw || lessonsList.length > 0) && (
                    <button
                      onClick={() => setViewMode("text")}
                      className={`px-2.5 py-1 rounded-lg font-bold text-[11px] transition-all ${viewMode === "text" ? "bg-white shadow-xs text-[#5B3E96]" : "text-slate-600 hover:text-slate-900"}`}
                    >
                      Reader View
                    </button>
                  )}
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

          <div className={`surface rounded-2xl border overflow-hidden bg-slate-900 shadow-md w-full ${isFullscreen ? 'flex-1' : 'h-[78vh]'}`}>
            {/* View Mode 1: Text / Chapter Reader View */}
            {viewMode === "text" || (!isValidHttpUrl && (lessonsList.length > 0 || book.raw)) ? (
              <div className="h-full w-full bg-white p-6 sm:p-10 overflow-y-auto text-left space-y-6">
                {currentLesson ? (
                  <article className="max-w-3xl mx-auto space-y-4">
                    <div className="border-b pb-4">
                      <span className="text-[10px] font-bold text-[#5B3E96] uppercase tracking-wider">
                        Chapter {activeChapterIdx + 1} of {lessonsList.length}
                      </span>
                      <h2 className="font-serif text-2xl font-bold text-slate-900 mt-1">
                        {currentLesson.title}
                      </h2>
                    </div>
                    <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed text-sm whitespace-pre-wrap font-sans">
                      {currentLesson.body}
                    </div>
                  </article>
                ) : (
                  <article className="max-w-3xl mx-auto space-y-4">
                    <h2 className="font-serif text-2xl font-bold text-slate-900 border-b pb-3">
                      {book.title} — Published Material
                    </h2>
                    <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed text-sm whitespace-pre-wrap font-sans">
                      {book.raw || book.description}
                    </div>
                  </article>
                )}
              </div>
            ) : viewMode === "google" && isValidHttpUrl ? (
              /* View Mode 2: Google Docs Embedded Viewer */
              <iframe
                src={`https://docs.google.com/gview?url=${encodeURIComponent(documentUrl)}&embedded=true`}
                className="w-full h-full border-0 bg-white"
                title={book.title}
              />
            ) : viewMode === "native" && isValidHttpUrl ? (
              /* View Mode 3: Native iFrame Browser Viewer */
              <iframe
                src={documentUrl}
                className="w-full h-full border-0 bg-white"
                title={book.title}
              />
            ) : (
              /* View Mode 4: Document Workspace & Download Panel (when file URL is relative/unsupported) */
              <div className="h-full w-full bg-white p-8 overflow-y-auto flex flex-col items-center justify-center text-center space-y-5">
                <div className="h-20 w-20 rounded-3xl bg-purple-50 text-[#5B3E96] flex items-center justify-center border border-purple-100 shadow-sm">
                  <FileText className="h-10 w-10" />
                </div>
                <div className="max-w-md space-y-2">
                  <h3 className="font-serif text-xl font-bold text-slate-900">{book.title}</h3>
                  <p className="text-xs text-slate-600">
                    Published document attached: <strong className="font-mono text-purple-700">{book.fileName || book.title}</strong>
                  </p>
                  <p className="text-xs text-slate-500">
                    Click below to open or download the published file directly, or use Dipa Assistant to study the key chapters and terms.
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
}
