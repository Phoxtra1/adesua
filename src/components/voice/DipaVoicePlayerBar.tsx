import { useDipaVoice } from "@/lib/useDipaVoice";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Play,
  Pause,
  Square,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  Brain,
  BookOpen,
  Feather,
  Briefcase,
} from "lucide-react";

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];

export function DipaVoicePlayerBar() {
  const {
    activeContent,
    chunks,
    currentIndex,
    isPlaying,
    isPaused,
    rate,
    play,
    pause,
    resume,
    stop,
    seekForward,
    seekBackward,
    seekToChunk,
    setRate,
  } = useDipaVoice();

  if (!activeContent || chunks.length === 0) return null;

  const currentChunk = chunks[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / chunks.length) * 100);

  const getModeBadge = () => {
    switch (activeContent.mode) {
      case "educational":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-800 text-[10px] font-bold uppercase tracking-wider">
            <Brain className="h-3 w-3 text-blue-600" /> Educational Mode
          </span>
        );
      case "narrative":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-[10px] font-bold uppercase tracking-wider">
            <BookOpen className="h-3 w-3 text-purple-600" /> Narrative Mode
          </span>
        );
      case "poetry":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-bold uppercase tracking-wider">
            <Feather className="h-3 w-3 text-rose-600" /> Poetry Mode
          </span>
        );
      case "career":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold uppercase tracking-wider">
            <Briefcase className="h-3 w-3 text-amber-600" /> Career Guidance Mode
          </span>
        );
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-3xl bg-white/95 backdrop-blur-md border border-amber-200/90 shadow-2xl rounded-2xl p-3 sm:p-4 text-slate-900 animate-in slide-in-from-bottom-6 duration-300">
      <div className="flex flex-col gap-2">
        {/* Top Info & Close Row */}
        <div className="flex items-center justify-between gap-3 border-b pb-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#E87A24] text-white flex items-center justify-center font-bold shrink-0 shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h4 className="font-bold font-serif text-xs text-slate-900 truncate">
                  {activeContent.title}
                </h4>
                {getModeBadge()}
              </div>
              <p className="text-[11px] text-muted-foreground truncate">
                {activeContent.subtitle || activeContent.category || "Listening Session"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Speed Selector */}
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[10px] font-bold">
              {SPEED_OPTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => setRate(s)}
                  className={`px-1.5 py-0.5 rounded ${
                    rate === s ? "bg-[#5B3E96] text-white" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {s}x
                </button>
              ))}
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-slate-400 hover:text-slate-900"
              onClick={stop}
              title="Close Dipa Voice"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Live Sentence Ticker */}
        {currentChunk && (
          <div className="bg-amber-50/60 border border-amber-100 rounded-lg px-3 py-1.5 text-xs text-slate-800 font-medium leading-normal line-clamp-1 italic">
            "{currentChunk.text}"
          </div>
        )}

        {/* Controls & Progress Row */}
        <div className="flex items-center justify-between gap-4 pt-1">
          {/* Main Transport Buttons */}
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-600 hover:text-slate-900"
              onClick={seekBackward}
              title="Seek Previous Sentence"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>

            {isPlaying ? (
              <Button
                size="icon"
                className="h-9 w-9 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-sm"
                onClick={pause}
                title="Pause"
              >
                <Pause className="h-4 w-4" />
              </Button>
            ) : isPaused ? (
              <Button
                size="icon"
                className="h-9 w-9 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-sm"
                onClick={resume}
                title="Resume"
              >
                <Play className="h-4 w-4 fill-white ml-0.5" />
              </Button>
            ) : (
              <Button
                size="icon"
                className="h-9 w-9 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-sm"
                onClick={play}
                title="Play"
              >
                <Play className="h-4 w-4 fill-white ml-0.5" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-600 hover:text-slate-900"
              onClick={seekForward}
              title="Seek Next Sentence"
            >
              <RotateCw className="h-4 w-4" />
            </Button>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-slate-400 hover:text-rose-600"
              onClick={stop}
              title="Stop Narration"
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </Button>
          </div>

          {/* Progress Bar */}
          <div className="flex-1 flex items-center gap-3">
            <span className="text-[10px] font-mono text-slate-500 min-w-[45px] text-right">
              {currentIndex + 1}/{chunks.length}
            </span>
            <Slider
              value={[currentIndex]}
              max={Math.max(0, chunks.length - 1)}
              step={1}
              onValueChange={([val]) => seekToChunk(val)}
              className="flex-1"
            />
            <span className="text-[10px] font-bold text-[#E87A24] min-w-[32px]">
              {progressPct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
