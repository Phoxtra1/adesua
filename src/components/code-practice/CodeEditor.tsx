import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RotateCcw, Copy, Check, Sparkles, Undo, Redo, Type } from "lucide-react";
import { toast } from "sonner";

interface CodeEditorProps {
  code: string;
  onChange: (newCode: string) => void;
  onReset: () => void;
  language: string;
  readOnly?: boolean;
  embedded?: boolean;
}

export function CodeEditor({ code, onChange, onReset, language, readOnly = false, embedded = false }: CodeEditorProps) {
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<string[]>([code]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("sm");

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Synchronize history stack on major external resets
  useEffect(() => {
    if (code !== history[historyIdx]) {
      const nextHistory = history.slice(0, historyIdx + 1);
      nextHistory.push(code);
      setHistory(nextHistory);
      setHistoryIdx(nextHistory.length - 1);
    }
  }, [code]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    onChange(val);
  };

  // Keyboard Tab Key Indentation handling
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;

      const indent = "  "; // 2 spaces standard
      const newValue = code.substring(0, start) + indent + code.substring(end);
      onChange(newValue);

      // Reset selection position after state update
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + indent.length;
      }, 0);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast.success("Code copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleUndo = () => {
    if (historyIdx > 0) {
      const prevIdx = historyIdx - 1;
      setHistoryIdx(prevIdx);
      onChange(history[prevIdx]);
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      onChange(history[nextIdx]);
    }
  };

  const lines = code.split("\n");
  const lineCount = lines.length;

  const fontClass =
    fontSize === "sm" ? "text-xs leading-5" : fontSize === "base" ? "text-sm leading-6" : "text-base leading-7";

  return (
    <div className={`flex h-full flex-col overflow-hidden bg-[#0F172A] ${embedded ? "" : "rounded-2xl border border-slate-800 shadow-xl"}`}>
      {/* Editor Header Bar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-[#1E293B]/80 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5 mr-2">
            <div className="h-3 w-3 rounded-full bg-rose-500/80" />
            <div className="h-3 w-3 rounded-full bg-amber-500/80" />
            <div className="h-3 w-3 rounded-full bg-emerald-500/80" />
          </div>
          <span className="font-mono text-xs font-semibold text-slate-300 uppercase tracking-wider">
            {language} editor
          </span>
          <span className="rounded bg-purple-950/80 border border-purple-800/50 px-2 py-0.5 text-[10px] font-bold text-purple-300">
            Adesua Environment
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            disabled={historyIdx <= 0}
            title="Undo"
            className="h-7 w-7 p-0 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
          >
            <Undo className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleRedo}
            disabled={historyIdx >= history.length - 1}
            title="Redo"
            className="h-7 w-7 p-0 text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-30"
          >
            <Redo className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFontSize((prev) => (prev === "sm" ? "base" : prev === "base" ? "lg" : "sm"))
            }
            title="Toggle Font Size"
            className="h-7 px-2 text-[11px] font-medium text-slate-400 hover:text-white hover:bg-slate-800"
          >
            <Type className="h-3.5 w-3.5 mr-1" />
            {fontSize.toUpperCase()}
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={onReset}
            title="Reset to Starter Code"
            className="h-7 px-2 text-[11px] font-medium text-amber-400 hover:text-amber-300 hover:bg-amber-950/40 border border-amber-900/40"
          >
            <RotateCcw className="h-3 w-3 mr-1" />
            Reset
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            title="Copy Code"
            className="h-7 px-2 text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-800"
          >
            {copied ? <Check className="h-3 w-3 mr-1 text-emerald-400" /> : <Copy className="h-3 w-3 mr-1" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </div>
      </div>

      {/* Editor Body */}
      <div className="relative flex-1 flex overflow-hidden font-mono">
        {/* Line Numbers Sidebar */}
        <div className={`select-none border-r border-slate-800/80 bg-[#0B1120] py-3 text-right text-slate-600 px-3 ${fontClass}`}>
          {Array.from({ length: Math.max(lineCount, 1) }, (_, i) => (
            <div key={i + 1} className="h-[20px] font-mono text-[11px]">
              {i + 1}
            </div>
          ))}
        </div>

        {/* Text Area Code Editing Input */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          readOnly={readOnly}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          className={`flex-1 resize-none bg-transparent p-3 text-slate-100 placeholder-slate-600 focus:outline-none custom-scrollbar font-mono ${fontClass}`}
          placeholder={`Write or paste your ${language} code here...`}
        />
      </div>

      {/* Editor Footer Status Bar */}
      <div className="flex items-center justify-between border-t border-slate-800/80 bg-[#0B1120] px-4 py-1.5 text-[10px] text-slate-500 font-mono">
        <div className="flex items-center gap-3">
          <span>{lineCount} lines</span>
          <span>{code.length} characters</span>
          <span className="text-purple-400 font-semibold">UTF-8</span>
        </div>
        <div className="flex items-center gap-1 text-slate-400">
          <Sparkles className="h-3 w-3 text-purple-400" />
          <span>Amineva Execution Ready</span>
        </div>
      </div>
    </div>
  );
}
