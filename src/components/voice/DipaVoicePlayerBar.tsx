import React, { useRef, useState } from "react";
import { useDipaVoice, type RepeatMode } from "@/lib/useDipaVoice";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  X,
  Menu,
  Repeat,
  Repeat1,
  Radio,
  Folder,
  Sliders,
  Check,
} from "lucide-react";
import dipaIcon from "@/assets/dipa-icon.png";

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];

export function DipaVoicePlayerBar() {
  const {
    activeContent,
    chunks,
    currentIndex,
    isPlaying,
    isPaused,
    rate,
    repeatMode,
    isEchoic,
    audioCurrentTime,
    audioDuration,
    play,
    pause,
    resume,
    stop,
    seekForward,
    seekBackward,
    seekToChunk,
    setRate,
    setRepeatMode,
    toggleEchoic,
    playLocalAudioFile,
  } = useDipaVoice();

  const [menuOpen, setMenuOpen] = useState(false);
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
    e.target.value = "";
  };

  const cycleRepeatMode = () => {
    const next: RepeatMode = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
    setRepeatMode(next);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-3 duration-200">
      <div className="relative flex items-center gap-1.5 bg-slate-950/95 backdrop-blur-md text-white border border-slate-800 shadow-2xl rounded-2xl px-3 py-2 max-w-xs sm:max-w-sm select-none">
        {/* Hidden file input for local audio */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Progress bar */}
        <div className="absolute bottom-0 left-3 right-3 h-[2.5px] bg-slate-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#E87A24] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Cover image & Title info */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="relative w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-slate-700/80 shadow-xs bg-slate-900 flex items-center justify-center">
            <img
              src={dipaIcon}
              alt="Dipa Player"
              title="Dipa Player"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-slate-100 truncate max-w-[85px] sm:max-w-[120px]">
              {activeContent.title}
            </p>

            <p className="text-[10px] text-slate-400 truncate max-w-[95px] sm:max-w-[130px] italic">
              {isAudioFile
                ? activeContent.subtitle || "Local Audio Sound"
                : currentChunk?.text || activeContent.subtitle || "Dipa Natural Reading"}
            </p>
          </div>
        </div>

        {/* Sleek next/previous tab step controls & primary transport */}
        <div className="flex items-center gap-0.5 shrink-0 border-l border-slate-800 pl-1.5">
          {/* Previous tab button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            onClick={seekBackward}
            title={isAudioFile ? "Rewind 10s" : "Previous sentence"}
          >
            <SkipBack className="h-3.5 w-3.5 fill-slate-300" />
          </Button>

          {/* Main Play / Pause button */}
          <Button
            size="icon"
            className="h-8 w-8 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-md shrink-0 transition-transform active:scale-95"
            onClick={handlePlayPause}
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 fill-white ml-0.5" />
            )}
          </Button>

          {/* Next tab button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            onClick={seekForward}
            title={isAudioFile ? "Forward 10s" : "Next sentence"}
          >
            <SkipForward className="h-3.5 w-3.5 fill-slate-300" />
          </Button>

          {/* Single Dropdown Player Menu List Button */}
          <div className="relative">
            <Button
              variant="ghost"
              size="icon"
              className={`h-7 w-7 rounded-lg transition-colors ${
                menuOpen
                  ? "bg-[#E87A24] text-white"
                  : "text-slate-300 hover:text-white hover:bg-slate-800"
              }`}
              onClick={() => setMenuOpen(!menuOpen)}
              title="Player Menus List"
            >
              <Menu className="h-4 w-4" />
            </Button>

            {/* Menu Dropdown Popup */}
            {menuOpen && (
              <div className="absolute bottom-9 right-0 w-52 bg-slate-900 border border-slate-700 shadow-2xl rounded-xl p-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 px-1">
                  <span className="font-bold text-amber-400 text-[11px] uppercase tracking-wider flex items-center gap-1">
                    <Sliders className="h-3 w-3" /> Dipa Player Menu
                  </span>
                  <button
                    onClick={() => setMenuOpen(false)}
                    className="text-slate-400 hover:text-white p-0.5 rounded"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                <div className="space-y-1">
                  {/* Repeat Mode Toggle */}
                  <button
                    onClick={cycleRepeatMode}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      {repeatMode === "one" ? (
                        <Repeat1 className="h-3.5 w-3.5 text-amber-400" />
                      ) : (
                        <Repeat className={`h-3.5 w-3.5 ${repeatMode === "all" ? "text-amber-400" : "text-slate-400"}`} />
                      )}
                      Repeat Mode
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-400 uppercase">
                      {repeatMode}
                    </span>
                  </button>

                  {/* Echoic Sound Effect Toggle */}
                  <button
                    onClick={toggleEchoic}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Radio className={`h-3.5 w-3.5 ${isEchoic ? "text-emerald-400 animate-pulse" : "text-slate-400"}`} />
                      Echoic Sound
                    </span>
                    <span className={`text-[10px] font-mono font-bold ${isEchoic ? "text-emerald-400" : "text-slate-400"}`}>
                      {isEchoic ? "ON" : "OFF"}
                    </span>
                  </button>

                  {/* Speed Selector */}
                  <button
                    onClick={cycleSpeed}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <Sliders className="h-3.5 w-3.5 text-amber-400" />
                      Reading Speed
                    </span>
                    <span className="text-[10px] font-mono font-bold text-amber-400">
                      {rate}x
                    </span>
                  </button>

                  {/* Open Local Machine File */}
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                  >
                    <Folder className="h-3.5 w-3.5 text-amber-400" />
                    Open Audio File
                  </button>

                  {/* Sentences / Chunks queue breakdown */}
                  {!isAudioFile && chunks.length > 0 && (
                    <div className="pt-1 mt-1 border-t border-slate-800">
                      <p className="text-[10px] text-slate-400 px-2 py-0.5 font-semibold">
                        Reading Queue ({currentIndex + 1}/{chunks.length})
                      </p>
                      <div className="max-h-24 overflow-y-auto space-y-0.5 px-1 pt-1">
                        {chunks.slice(Math.max(0, currentIndex - 1), currentIndex + 3).map((chk, i) => {
                          const absIdx = Math.max(0, currentIndex - 1) + i;
                          const isCurr = absIdx === currentIndex;
                          return (
                            <button
                              key={chk.id}
                              onClick={() => {
                                seekToChunk(absIdx);
                                setMenuOpen(false);
                              }}
                              className={`w-full text-left text-[10px] truncate px-1.5 py-1 rounded flex items-center gap-1 ${
                                isCurr
                                  ? "bg-[#E87A24]/20 text-amber-300 font-bold"
                                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                              }`}
                            >
                              {isCurr && <Check className="h-2.5 w-2.5 shrink-0 text-amber-400" />}
                              <span className="truncate">{chk.text}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Close Player Bar */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg ml-0.5"
            onClick={stop}
            title="Close Dipa Player"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}