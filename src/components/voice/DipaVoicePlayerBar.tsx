import React, { useRef, useState } from "react";
import { useDipaVoice, DIPA_RADIO_STATIONS, type RepeatMode } from "@/lib/useDipaVoice";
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
  ChevronLeft,
  ListMusic,
  ExternalLink,
  WifiOff,
} from "lucide-react";
import dipaIcon from "@/assets/dipa-icon.png";
import { toast } from "sonner";

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5, 2.0];

export function DipaVoicePlayerBar() {
  if (typeof window !== "undefined") {
    (window as any).__dipaVoiceStore = useDipaVoice;
  }
  const {
    activeContent,
    audioPlaylist,
    playlistIndex,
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
    playLocalAudioFiles,
    playRadioStation,
    playTrackAtIndex,
  } = useDipaVoice();

  const [menuOpen, setMenuOpen] = useState(false);
  const [radioSubmenuOpen, setRadioSubmenuOpen] = useState(false);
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
    if (e.target.files && e.target.files.length > 0) {
      playLocalAudioFiles(e.target.files);
      toast.success(
        e.target.files.length > 1
          ? `Loaded ${e.target.files.length} tracks into Dipa Player`
          : `Loaded ${e.target.files[0].name} into Dipa Player`
      );
    }
    e.target.value = "";
  };

  const cycleRepeatMode = () => {
    const next: RepeatMode = repeatMode === "off" ? "all" : repeatMode === "all" ? "one" : "off";
    setRepeatMode(next);
  };

  const handleSelectRadio = (stationId: string) => {
    if (typeof window !== "undefined" && !navigator.onLine) {
      toast.error("Live radio stream requires network connection", {
        icon: <WifiOff className="h-4 w-4 text-amber-500" />,
      });
      return;
    }
    playRadioStation(stationId);
    setRadioSubmenuOpen(false);
    setMenuOpen(false);
    const station = DIPA_RADIO_STATIONS.find((s) => s.id === stationId);
    toast.success(`Playing ${station?.name || "Radio"} live on Dipa Player 🎙️`);
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-3 duration-200">
      <div className="relative flex items-center gap-1.5 bg-slate-950/95 backdrop-blur-md text-white border border-slate-800 shadow-2xl rounded-2xl px-3 py-2 max-w-xs sm:max-w-sm select-none">
        {/* Hidden file input supporting MULTIPLE tracks for offline local playback */}
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          multiple={true}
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

        {/* Sleek next/previous step controls & transport */}
        <div className="flex items-center gap-0.5 shrink-0 border-l border-slate-800 pl-1.5">
          {/* Previous track / sentence button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            onClick={seekBackward}
            title={
              audioPlaylist.length > 1
                ? "Previous track"
                : isAudioFile
                ? "Rewind 10s"
                : "Previous sentence"
            }
          >
            <SkipBack className="h-3.5 w-3.5 fill-slate-300" />
          </Button>

          {/* Main Play / Pause button */}
          <Button
            size="icon"
            className="h-8 w-8 rounded-full bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-md shrink-0 transition-transform active:scale-95"
            onClick={handlePlayPause}
            title={isPlaying ? "Pause Dipa Player" : "Play Dipa Player"}
          >
            {isPlaying ? (
              <Pause className="h-4 w-4" />
            ) : (
              <Play className="h-4 w-4 fill-white ml-0.5" />
            )}
          </Button>

          {/* Next track / sentence button */}
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
            onClick={seekForward}
            title={
              audioPlaylist.length > 1
                ? "Next track"
                : isAudioFile
                ? "Forward 10s"
                : "Next sentence"
            }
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
              onClick={() => {
                setMenuOpen(!menuOpen);
                setRadioSubmenuOpen(false);
              }}
              title="Player Menus List"
            >
              <Menu className="h-4 w-4" />
            </Button>

            {/* Menu Dropdown Popup */}
            {menuOpen && (
              <div className="absolute bottom-9 right-0 w-60 bg-slate-900 border border-slate-700 shadow-2xl rounded-xl p-2.5 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between pb-1.5 mb-1.5 border-b border-slate-800 px-1">
                  <span className="font-bold text-amber-400 text-[11px] uppercase tracking-wider flex items-center gap-1">
                    {radioSubmenuOpen ? (
                      <button
                        onClick={() => setRadioSubmenuOpen(false)}
                        className="flex items-center gap-1 text-slate-300 hover:text-white"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" /> AMN Radio
                      </button>
                    ) : (
                      <>
                        <Sliders className="h-3 w-3" /> Dipa Player Menu
                      </>
                    )}
                  </span>
                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      setRadioSubmenuOpen(false);
                    }}
                    className="text-slate-400 hover:text-white p-0.5 rounded"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>

                {radioSubmenuOpen ? (
                  /* Radio Stations Submenu */
                  <div className="space-y-1 pt-0.5">
                    <p className="text-[10px] text-slate-400 px-2 py-0.5 font-semibold">
                      Select AMN / News Radio Station:
                    </p>
                    {DIPA_RADIO_STATIONS.map((station) => {
                      const isCurr = activeContent?.id === station.id;
                      return (
                        <button
                          key={station.id}
                          onClick={() => handleSelectRadio(station.id)}
                          className={`w-full text-left px-2 py-2 rounded-lg transition-colors flex items-center justify-between gap-2 ${
                            isCurr
                              ? "bg-[#E87A24]/20 border border-[#E87A24]/40 text-amber-300 font-bold"
                              : "hover:bg-slate-800 text-slate-200"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img
                              src={station.logo}
                              alt={station.name}
                              className="w-5 h-5 rounded-full bg-white p-0.5 shrink-0 object-contain"
                            />
                            <div className="truncate">
                              <p className="text-xs font-bold truncate">{station.name}</p>
                              <p className="text-[9px] text-slate-400 truncate">{station.category}</p>
                            </div>
                          </div>
                          {isCurr && <Check className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                        </button>
                      );
                    })}

                    <div className="pt-2 border-t border-slate-800 text-center">
                      <a
                        href="https://radio.amnewsworld.com/"
                        target="_blank"
                        rel="noreferrer"
                        className="text-[10px] text-amber-400 hover:underline inline-flex items-center gap-1 font-semibold"
                      >
                        Open Studio Portal (https://radio.amnewsworld.com/)
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    </div>
                  </div>
                ) : (
                  /* Main Menu Options */
                  <div className="space-y-1">
                    {/* AMN / News Radio Station Selector Tab in Dipa Player menu */}
                    <button
                      onClick={() => setRadioSubmenuOpen(true)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors group"
                    >
                      <span className="flex items-center gap-2 font-semibold">
                        <Radio className="h-3.5 w-3.5 text-[#E87A24] animate-pulse" />
                        AMN / News Radio
                      </span>
                      <span className="text-[10px] text-amber-400 font-bold group-hover:translate-x-0.5 transition-transform">
                        Select →
                      </span>
                    </button>

                    {/* Repeat Mode Toggle */}
                    <button
                      onClick={cycleRepeatMode}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        {repeatMode === "one" ? (
                          <Repeat1 className="h-3.5 w-3.5 text-amber-400" />
                        ) : (
                          <Repeat
                            className={`h-3.5 w-3.5 ${
                              repeatMode === "all" ? "text-amber-400" : "text-slate-400"
                            }`}
                          />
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
                        <Radio
                          className={`h-3.5 w-3.5 ${
                            isEchoic ? "text-emerald-400 animate-pulse" : "text-slate-400"
                          }`}
                        />
                        Echoic Sound
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold ${
                          isEchoic ? "text-emerald-400" : "text-slate-400"
                        }`}
                      >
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

                    {/* Open Local Machine File(s) - Accepts Multiple Tracks */}
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        fileInputRef.current?.click();
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-800 text-slate-200 transition-colors"
                    >
                      <Folder className="h-3.5 w-3.5 text-amber-400" />
                      Open Audio Files (Offline)
                    </button>

                    {/* Multiple Tracks Playlist breakdown if multiple audio files loaded */}
                    {audioPlaylist.length > 1 && (
                      <div className="pt-1 mt-1 border-t border-slate-800">
                        <p className="text-[10px] text-slate-400 px-2 py-0.5 font-semibold flex items-center gap-1">
                          <ListMusic className="h-3 w-3 text-amber-400" />
                          Track Playlist ({playlistIndex + 1}/{audioPlaylist.length})
                        </p>
                        <div className="max-h-24 overflow-y-auto space-y-0.5 px-1 pt-1 custom-scrollbar">
                          {audioPlaylist.map((trk, idx) => {
                            const isCurr = idx === playlistIndex;
                            return (
                              <button
                                key={trk.id}
                                onClick={() => {
                                  playTrackAtIndex(idx);
                                  setMenuOpen(false);
                                }}
                                className={`w-full text-left text-[10px] truncate px-1.5 py-1 rounded flex items-center gap-1 ${
                                  isCurr
                                    ? "bg-[#E87A24]/20 text-amber-300 font-bold"
                                    : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                                }`}
                              >
                                {isCurr && <Check className="h-2.5 w-2.5 shrink-0 text-amber-400" />}
                                <span className="truncate">{trk.title}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Sentences / Chunks queue breakdown for TTS */}
                    {!isAudioFile && chunks.length > 0 && (
                      <div className="pt-1 mt-1 border-t border-slate-800">
                        <p className="text-[10px] text-slate-400 px-2 py-0.5 font-semibold">
                          Reading Queue ({currentIndex + 1}/{chunks.length})
                        </p>
                        <div className="max-h-24 overflow-y-auto space-y-0.5 px-1 pt-1 custom-scrollbar">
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
                )}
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
