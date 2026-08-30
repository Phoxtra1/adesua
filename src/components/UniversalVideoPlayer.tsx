import { useState, useEffect, useRef } from "react";
import { parseVideoUrl, type VideoSourceInfo } from "@/lib/videoUtils";
import {
  Video,
  AlertCircle,
  Play,
  Maximize2,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  Film,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface UniversalVideoPlayerProps {
  url?: string;
  enabled?: boolean;
  title?: string;
  autoPlay?: boolean;
  className?: string;
  /** When false, the settings are still hydrating — show a loader, not an error. */
  ready?: boolean;
}

export function UniversalVideoPlayer({
  url = "",
  enabled = true,
  title,
  autoPlay = true,
  className = "",
  ready = true,
}: UniversalVideoPlayerProps) {
  const [videoInfo, setVideoInfo] = useState<VideoSourceInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const playerContainerRef = useRef<HTMLDivElement>(null);
  const videoElementRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    setIsLoading(true);
    setHasError(false);
    setErrorMessage("");

    if (!enabled) {
      setIsLoading(false);
      return;
    }

    if (!url || !url.trim()) {
      // Still hydrating settings — keep the loader instead of flashing an error.
      setVideoInfo(null);
      setIsLoading(!ready ? true : false);
      return;
    }

    const parsed = parseVideoUrl(url);
    setVideoInfo(parsed);

    if (!parsed.isValid) {
      setIsLoading(false);
      setHasError(true);
      setErrorMessage(parsed.errorMessage || "The configured video link could not be loaded.");
    }
  }, [url, enabled, ready]);

  const handleIframeLoad = () => {
    setIsLoading(false);
  };

  const handleIframeError = () => {
    setIsLoading(false);
    setHasError(true);
    setErrorMessage("Unable to load video. The video may be private, removed, or restricted from embedding.");
  };

  const handleDirectVideoError = () => {
    setIsLoading(false);
    setHasError(true);
    setErrorMessage("Direct video playback failed. Please verify the video file format and server URL.");
  };

  const toggleFullscreen = () => {
    if (!playerContainerRef.current) return;
    if (!document.fullscreenElement) {
      playerContainerRef.current.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  // Disabled / Unavailable State
  if (!enabled) {
    return (
      <div className={`w-full rounded-3xl border border-amber-200/60 bg-gradient-to-br from-amber-50/80 via-white to-orange-50/50 p-8 sm:p-12 text-center shadow-lg backdrop-blur-md ${className}`}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100/80 text-amber-600 shadow-inner mb-4">
          <Film className="h-8 w-8 stroke-[1.75]" />
        </div>
        <h3 className="text-xl font-bold font-serif text-slate-900 mb-2">
          Demo Currently Unavailable
        </h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          The Adesua interactive demo video is currently disabled by administrators. Please check back soon or explore our platform features directly.
        </p>
      </div>
    );
  }

  // Awaiting configuration (no URL saved yet) — neutral, never a red error.
  if (!url || !url.trim()) {
    return (
      <div className={`w-full rounded-3xl border border-slate-200 bg-white/80 p-8 sm:p-12 text-center shadow-lg backdrop-blur-md ${className}`}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 shadow-inner mb-4">
          {ready ? <Film className="h-8 w-8 stroke-[1.75]" /> : <RefreshCw className="h-8 w-8 animate-spin stroke-[1.75]" />}
        </div>
        <h3 className="text-xl font-bold font-serif text-slate-900 mb-2">
          {ready ? "Demo Video Coming Soon" : "Loading Demo…"}
        </h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          {ready
            ? "No demo video has been published yet. An administrator can add one from the Demo Video section of the admin console."
            : "Fetching the latest demo video configuration."}
        </p>
      </div>
    );
  }

  // Invalid / Error State
  if (hasError || (videoInfo && !videoInfo.isValid)) {
    return (
      <div className={`w-full rounded-3xl border border-red-200 bg-red-50/40 p-8 sm:p-12 text-center shadow-lg backdrop-blur-md ${className}`}>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100 text-red-600 shadow-inner mb-4">
          <ShieldAlert className="h-8 w-8 stroke-[1.75]" />
        </div>
        <h3 className="text-xl font-bold font-serif text-slate-900 mb-2">
          Video Playback Error
        </h3>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed mb-6">
          {errorMessage || videoInfo?.errorMessage || "An unexpected error occurred while initializing the player."}
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setIsLoading(true);
            setHasError(false);
            const parsed = parseVideoUrl(url);
            setVideoInfo(parsed);
          }}
          className="rounded-full border-red-200 bg-white hover:bg-red-50 text-red-700 text-xs font-semibold px-5 py-2 inline-flex items-center gap-2"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry Playback
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={playerContainerRef}
      className={`group relative w-full overflow-hidden rounded-3xl border-2 border-slate-900/10 bg-slate-950 shadow-2xl transition-all duration-300 ${className}`}
    >
      {/* Player Header Bar */}
      <div className="flex items-center justify-between bg-slate-900/90 px-4 py-3 border-b border-slate-800/80 backdrop-blur-md">
        <div className="flex items-center gap-2.5 truncate pr-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#5B3E96] text-white">
            <Video className="h-4 w-4" />
          </div>
          <div className="truncate">
            <h4 className="text-xs sm:text-sm font-semibold text-white truncate">
              {title || "Adesua Interactive Demo"}
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {videoInfo?.provider === "youtube" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-950/80 px-2.5 py-1 text-[11px] font-semibold text-red-400 border border-red-800/60 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
              YouTube
            </span>
          )}
          {videoInfo?.provider === "vimeo" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-950/80 px-2.5 py-1 text-[11px] font-semibold text-sky-400 border border-sky-800/60 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
              Vimeo
            </span>
          )}
          {videoInfo?.provider === "direct" && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-950/80 px-2.5 py-1 text-[11px] font-semibold text-purple-300 border border-purple-800/60 shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400 animate-pulse" />
              Direct MP4 Video
            </span>
          )}
          {(!videoInfo || (videoInfo.provider !== "youtube" && videoInfo.provider !== "vimeo" && videoInfo.provider !== "direct")) && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/90 px-2.5 py-1 text-[11px] font-medium text-slate-300 border border-slate-700/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              {videoInfo?.providerName || "Universal Player"}
            </span>
          )}

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            className="h-8 w-8 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Main Video Viewport (Aspect 16:9) */}
      <div className="relative w-full aspect-video bg-black flex items-center justify-center">
        {/* Loading Spinner Overlay */}
        {isLoading && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 backdrop-blur-sm text-white">
            <div className="relative flex h-14 w-14 items-center justify-center mb-3">
              <div className="absolute inset-0 rounded-full border-4 border-[#5B3E96]/30 border-t-[#5B3E96] animate-spin" />
              <Sparkles className="h-6 w-6 text-amber-400 animate-pulse" />
            </div>
            <p className="text-xs font-medium text-slate-300 tracking-wide">
              Loading Demo Player...
            </p>
          </div>
        )}

        {/* Player Render Engine based on Detected Provider */}
        {videoInfo && (videoInfo.provider === "youtube" || videoInfo.provider === "vimeo") && videoInfo.embedUrl && (
          <iframe
            src={videoInfo.embedUrl}
            title={title || "Adesua Demo Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            onLoad={handleIframeLoad}
            onError={handleIframeError}
            className="h-full w-full border-0 select-none"
          />
        )}

        {videoInfo && videoInfo.provider === "direct" && videoInfo.embedUrl && (
          <video
            ref={videoElementRef}
            src={videoInfo.embedUrl}
            controls
            autoPlay={autoPlay}
            playsInline
            onLoadedData={() => setIsLoading(false)}
            onError={handleDirectVideoError}
            className="h-full w-full object-contain bg-black"
          />
        )}
      </div>
    </div>
  );
}
