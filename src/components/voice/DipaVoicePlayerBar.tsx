import React, { useRef } from "react";
import { useDipaVoice } from "@/lib/useDipaVoice";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Sparkles,
  X,
  Music,
  FolderAudio,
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
    audioCurrentTime,
    audioDuration,
    play,
    pause,
    resume,
    stop,
    seekForward,
    seekBackward,
    setRate,
    playLocalAudioFile,
  } = useDipaVoice();

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!activeContent) return null;
  if (activeContent.sourceType === "tts" && chunks.length === 0) return null;

  const isAudioFile = activeContent.sourceType === "audio_file";
  const currentChunk = chunks[currentIndex];

  const progressPct = isAudioFile
    ? audioDuration > 0
      ? Math.min(100, Math.round((audioCurrentTime / audioDuration) * 100))
      : 0
    : chunks.length > 0
    ? Math.round(((currentIndex + 1) / chunks.length) * 100)
    : 0;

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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      playLocalAudioFile(file);
    }
    if (e.target) {
      e.target.value = "";
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-3 duration-200">
      <div className="relative flex items-center gap-1.5 bg-slate-950/90 backdrop-blur-md text-white border border-slate-800 shadow-xl rounded-2xl px-3 py-2 max-w-xs sm:max-w-sm select-none">
        {/* Hidden File Input for Fetching Music / Audio from Machine */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Progress Line Bar at Bottom of Pill */}
        <div className="absolute bottom-0 left-3 right-3 h-[2px] bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E87A24] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Icon & Title */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-full bg-[#E87A24] text-white flex items-center justify-center shrink-0 shadow-xs">
            {isAudioFile ? (
              <Music className="h-3.5 w-3.5" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-100 truncate max-w-[90px] sm:max-w-[130px]">
              {activeContent.title}
            </p>
            <p className="text-[10px] text-slate-400 truncate max-w-[100px] sm:max-w-[140px] italic">
              {isAudioFile
                ? activeContent.subtitle || "Local Machine Music"
                : currentChunk?.text || activeContent.subtitle || "Dipa Voice"}
            </p>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-0.5 shrink-0 border-l border-slate-700/70 pl-1.5">
          {/* Machine Audio File Fetch Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
            onClick={() => fileInputRef.current?.click()}
            title="Fetch local music/audio file from machine"
          >
            <FolderAudio className="h-3.5 w-3.5 text-amber-400" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-full"
            onClick={seekBackward}
            title={isAudioFile ? "Rewind 10s" : "Previous sentence"}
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
            title={isAudioFile ? "Forward 10s" : "Next sentence"}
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
          <span className="text-[10px] font-mono text-slate-400 min-w-[26px] text-center hidden sm:inline-block">
            {progressPct}%
          </span>

          {/* Close Button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800 rounded-full ml-0.5"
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
