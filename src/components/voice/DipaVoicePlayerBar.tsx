import React, { useState, useRef } from "react";
import { useDipaVoice } from "@/lib/useDipaVoice";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  GripVertical,
} from "lucide-react";

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];
const STORAGE_POS_KEY = "dipa_voice_player_pos";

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
    setRate,
  } = useDipaVoice();

  // Draggable position state
  const [pos, setPos] = useState<{ x: number; y: number } | null>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_POS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          return parsed;
        }
      }
    } catch {}
    return null;
  });

  const [isDragging, setIsDragging] = useState(false);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const barRef = useRef<HTMLDivElement>(null);

  // Pointer down handler to start dragging widget anywhere
  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button") || (e.target as HTMLElement).closest("a")) {
      return;
    }
    e.preventDefault();
    const rect = barRef.current?.getBoundingClientRect();
    const currentX = rect ? rect.left : window.innerWidth / 2 - 160;
    const currentY = rect ? rect.top : window.innerHeight - 80;

    dragOffsetRef.current = {
      x: e.clientX - currentX,
      y: e.clientY - currentY,
    };
    setIsDragging(true);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    e.preventDefault();
    const newX = Math.max(10, Math.min(window.innerWidth - 200, e.clientX - dragOffsetRef.current.x));
    const newY = Math.max(10, Math.min(window.innerHeight - 60, e.clientY - dragOffsetRef.current.y));
    const newPos = { x: newX, y: newY };
    setPos(newPos);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      if (pos) {
        localStorage.setItem(STORAGE_POS_KEY, JSON.stringify(pos));
      }
    } catch {}
  };

  if (!activeContent || chunks.length === 0) return null;

  const currentChunk = chunks[currentIndex];
  const progressPct = Math.round(((currentIndex + 1) / chunks.length) * 100);

  const cycleSpeed = () => {
    const idx = SPEED_OPTIONS.indexOf(rate);
    const nextRate = SPEED_OPTIONS[(idx + 1) % SPEED_OPTIONS.length];
    setRate(nextRate);
  };

  const handlePlayPause = () => {
    if (isPlaying) pause();
    else if (isPaused) resume();
    else play();
  };

  // Position styles when dragged
  const positionStyle: React.CSSProperties = pos
    ? {
        position: "fixed",
        left: `${pos.x}px`,
        top: `${pos.y}px`,
        transform: "none",
        zIndex: 50,
        touchAction: "none",
      }
    : {};

  const wrapperClass = pos
    ? "fixed z-50 transition-none"
    : "fixed bottom-5 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 duration-300";

  return (
    <div
      ref={barRef}
      className={wrapperClass}
      style={positionStyle}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <div
        className={`relative flex items-center gap-2 bg-slate-900/95 backdrop-blur-md text-white border border-slate-700/80 shadow-2xl rounded-full px-3 py-2 min-w-[290px] max-w-[92vw] sm:max-w-lg select-none ${
          isDragging ? "cursor-grabbing ring-2 ring-[#E87A24] shadow-purple-500/20" : "cursor-grab"
        }`}
      >
        {/* Drag Handle Icon */}
        <div
          className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing p-0.5 shrink-0"
          title="Click and drag to move Dipa Voice Player"
        >
          <GripVertical className="h-4 w-4" />
        </div>

        {/* Progress Line Bar at Bottom of Pill */}
        <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E87A24] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Icon & Title */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-full bg-[#E87A24] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate max-w-[120px] sm:max-w-[180px]">
              {activeContent.title}
            </p>
            <p className="text-[10px] text-slate-400 truncate max-w-[140px] sm:max-w-[200px] italic">
              {currentChunk?.text || activeContent.subtitle || "Dipa Voice"}
            </p>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-1 shrink-0 border-l border-slate-700/70 pl-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
            onClick={seekBackward}
            title="Previous sentence"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <Button
            size="icon"
            className="h-8 w-8 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-xs shrink-0"
            onClick={handlePlayPause}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 fill-white ml-0.5" />
            )}
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
            onClick={seekForward}
            title="Next sentence"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </Button>

          {/* Speed Toggle Pill */}
          <button
            onClick={cycleSpeed}
            className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-slate-800 hover:bg-slate-700 text-amber-400 transition-colors"
            title="Click to cycle playback speed"
          >
            {rate}x
          </button>

          {/* Counter / Progress % */}
          <span className="text-[10px] font-mono text-slate-400 min-w-[28px] text-center hidden sm:inline-block">
            {progressPct}%
          </span>

          {/* Close Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full ml-1"
            onClick={stop}
            title="Close audio player"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
