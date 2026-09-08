import { useState, useEffect, useMemo, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useApp } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { ArrowLeft, BookOpen, Download, ExternalLink, Maximize } from "lucide-react";
import { EmptyState } from "@/components/States";
import { AskDipa } from "@/components/AskDipa";
import { ReactReader } from "react-reader";

export default function BookReader() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const books = useApp((s) => s.books);

  const book = books.find((b) => b.id === id);

  // Authoritative document URL
  const documentUrl = useMemo(() => {
    if (!book) return null;
    // According to the prompt: The uploaded file is the authoritative source.
    // It's either externalUrl or fileName
    return book.externalUrl || book.fileName || null;
  }, [book]);

  const isEpub = useMemo(() => {
    return documentUrl?.toLowerCase().endsWith(".epub");
  }, [documentUrl]);

  const [location, setLocation] = useState<string | number>(0);
  const [toc, setToc] = useState<any[]>([]);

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

  if (!documentUrl) {
    return (
      <div className="min-h-screen bg-[#FAF6F0] p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
        <div className="mb-6">
          <Button variant="ghost" size="sm" onClick={() => navigate("/library")}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Library
          </Button>
        </div>
        <EmptyState title="Error loading book" description="This book has no uploaded document file." />
      </div>
    );
  }

  const isThirdPartyLiterature = book.kind === "third_party";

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
          {/* Book Cover Banner */}
          {!isFullscreen && (
            book.cover ? (
              <div className="overflow-hidden rounded-xl border bg-slate-100 shadow-xs">
                <img src={book.cover} alt={book.title} className="h-44 w-full object-cover" />
              </div>
            ) : isThirdPartyLiterature && (
              <div className="rounded-xl border border-purple-200 bg-gradient-to-br from-[#5B3E96] to-[#3B2568] p-4 text-white shadow-xs text-center">
                <BookOpen className="h-7 w-7 mx-auto mb-1.5 text-purple-200" />
                <p className="font-serif font-bold text-xs line-clamp-2">{book.title}</p>
                <p className="text-[10px] text-purple-200 mt-0.5">{book.author || "Third-Party Publication"}</p>
              </div>
            )
          )}

          {isEpub && toc.length > 0 && (
            <div>
              <h2 className="font-bold text-sm tracking-wide uppercase text-slate-800 mb-3">Chapters</h2>
              <div className="space-y-1 max-h-[45vh] overflow-y-auto pr-1">
                {toc.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => setLocation(item.href)}
                    className="w-full text-left px-3 py-2.5 rounded-xl text-xs font-medium transition-all text-muted-foreground hover:bg-[#1E3A8A] hover:text-white"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Ask Dipa */}
          <div className="border-t pt-4 space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wide text-muted-foreground">
              Assistant
            </p>
            <AskDipa
              book={book}
              topic={`${book.title} - Book Reading`}
              label="Ask Dipa AI ✨"
              className="w-full justify-start text-xs bg-[#5B3E96] hover:bg-[#473076]"
            />
          </div>
        </aside>

        {/* Reading Pane */}
        <div className={`${isFullscreen ? 'h-full lg:col-span-4' : 'lg:col-span-3'} space-y-4 flex flex-col`}>
          <div className="surface p-4 rounded-2xl border bg-card flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div>
              <h1 className="font-serif text-xl font-bold text-slate-900">{book.title}</h1>
              <p className="text-xs text-muted-foreground mt-0.5">{isThirdPartyLiterature ? "Third-Party Publication" : "Original Author Document"} · {book.category}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={toggleFullscreen} className="text-xs gap-1.5 font-bold">
                <Maximize className="h-3.5 w-3.5" /> Fullscreen
              </Button>
              {(!documentUrl.toLowerCase().endsWith('.docx') && !documentUrl.toLowerCase().endsWith('.doc')) && (
                <a href={documentUrl} target="_blank" rel="noopener noreferrer" download>
                  <Button variant="outline" size="sm" className="text-xs gap-1.5 font-bold">
                    <Download className="h-3.5 w-3.5" /> Download
                  </Button>
                </a>
              )}
            </div>
          </div>

          <div className={`surface rounded-2xl border overflow-hidden bg-slate-900 shadow-md w-full ${isFullscreen ? 'flex-1' : 'h-[78vh]'}`}>
            {isEpub ? (
              <div style={{ height: "100%", width: "100%" }}>
                <ReactReader
                  url={documentUrl}
                  title={book.title}
                  location={location}
                  locationChanged={(epubcifi: string) => setLocation(epubcifi)}
                  tocChanged={t => setToc(t)}
                />
              </div>
            ) : (
              <iframe src={documentUrl} className="w-full h-full border-0" title={book.title} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
