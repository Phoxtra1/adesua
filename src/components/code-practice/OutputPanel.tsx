import { useState, useEffect } from "react";
import { type ExecutionResult, generateWebPreviewDocument } from "@/lib/codeExecutionEngine";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Terminal, Eye, Trash2, CheckCircle2, AlertTriangle, Lightbulb, Clock } from "lucide-react";

interface OutputPanelProps {
  technologyId: string;
  result: ExecutionResult | null;
  isRunning: boolean;
  onClear: () => void;
  code: string;
  previewHtml?: string;
  embedded?: boolean;
}

export function OutputPanel({ technologyId, result, isRunning, onClear, code, previewHtml, embedded = false }: OutputPanelProps) {
  const isVisualLanguage = technologyId === "html" || technologyId === "css" || technologyId === "javascript";
  const phpMarkup = technologyId === "php" && Boolean(result?.stdout && /<\\/?[a-z][^>]*>/i.test(result.stdout));
  const showVisualPreview = isVisualLanguage || phpMarkup;
  const [tab, setTab] = useState<"preview" | "console">(isVisualLanguage ? "preview" : "console");
  const [iframeKey, setIframeKey] = useState(0);

  // Re-render live preview iframe when code changes
  useEffect(() => {
    if (isVisualLanguage || phpMarkup) {
      setIframeKey((prev) => prev + 1);
    }
    if (phpMarkup) setTab("preview");
  }, [code, isVisualLanguage, phpMarkup]);

  const webDoc = showVisualPreview
    ? generateWebPreviewDocument(
        technologyId === "html" ? code :
          technologyId === "css" ? previewHtml || "<main><h1>Your CSS design</h1></main>" :
          technologyId === "javascript" ? (/<(?:!doctype|html|body|main|div|canvas)\\b/i.test(code) ? code : '<main id="app"></main>') :
          result?.stdout || "",
        technologyId === "css" ? code : undefined,
        technologyId === "javascript" && !/<(?:!doctype|html|body|main|div|canvas)\\b/i.test(code) ? code : undefined
      )
    : "";

  return (
    <div className={`flex h-full min-h-[380px] flex-col overflow-hidden bg-card ${embedded ? "" : "rounded-2xl border border-slate-200 shadow-sm"}`}>
      {/* Panel Header */}
      <div className="flex items-center justify-between border-b bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          {showVisualPreview ? (
            <div className="flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-semibold">
              <button
                onClick={() => setTab("preview")}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                  tab === "preview" ? "bg-white text-[#5B3E96] shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Live Preview
              </button>
              <button
                onClick={() => setTab("console")}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-all ${
                  tab === "console" ? "bg-white text-[#5B3E96] shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                Console
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Terminal className="h-4 w-4 text-[#5B3E96]" />
              <span>Execution Result & Output</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {result && (
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                <Clock className="h-3 w-3" />
                {result.executionTimeMs}ms
              </span>

              {result.success ? (
                <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-bold gap-1">
                  <CheckCircle2 className="h-3 w-3" /> Success
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-[10px] font-bold gap-1">
                  <AlertTriangle className="h-3 w-3" /> Error
                </Badge>
              )}
            </div>
          )}

          <Button
            variant="ghost"
            size="sm"
            onClick={onClear}
            title="Clear Console Output"
            className="h-7 px-2 text-[11px] text-slate-500 hover:text-slate-900"
          >
            <Trash2 className="h-3.5 w-3.5 mr-1" />
            Clear
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 relative bg-slate-950 text-slate-100 p-4 font-mono text-xs overflow-y-auto custom-scrollbar">
        {isRunning ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-purple-400 gap-3 z-10">
            <div className="h-8 w-8 animate-spin rounded-full border-3 border-purple-500 border-t-transparent" />
            <p className="text-xs font-semibold font-sans tracking-wide">Executing safely in Adesua sandbox...</p>
          </div>
        ) : null}

        {showVisualPreview && tab === "preview" && result?.success ? (
          <iframe
            key={iframeKey}
            srcDoc={webDoc}
            title="Adesua Live Preview Sandbox"
            sandbox="allow-scripts"
            className="w-full h-full bg-white rounded-lg border border-slate-800"
          />
        ) : !result && !isRunning ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 text-center p-6 font-sans">
            <div className="h-12 w-12 rounded-2xl bg-slate-900 flex items-center justify-center mb-3 border border-slate-800 text-slate-400">
              <Terminal className="h-6 w-6" />
            </div>
            <p className="font-semibold text-sm text-slate-300">Ready to execute code</p>
            <p className="text-xs max-w-xs mt-1">Run code to see the result here.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Standard Output (stdout) */}
            {result?.stdout && (
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block mb-1">Standard Output</span>
                <pre className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-emerald-400 whitespace-pre-wrap font-mono leading-relaxed">
                  {result.stdout}
                </pre>
              </div>
            )}

            {/* Technical Errors (stderr) */}
            {result?.stderr && (
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-rose-400 block mb-1">Technical Compiler/Runtime Error</span>
                <pre className="p-3 rounded-lg bg-rose-950/40 border border-rose-900/60 text-rose-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {result.stderr}
                </pre>
              </div>
            )}

            {/* Beginner Error Hint Explanation */}
            {result?.errorHint && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 p-4 font-sans text-amber-200 space-y-1">
                <div className="flex items-center gap-2 font-bold text-xs text-amber-300">
                  <Lightbulb className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>Beginner Error Explanation</span>
                </div>
                <p className="text-xs leading-relaxed text-amber-200/90">{result.errorHint}</p>
              </div>
            )}
          </div>
        )}
      </div>

    </div>
  );
}
