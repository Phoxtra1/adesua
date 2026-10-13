import { useDipaVoice } from "@/lib/useDipaVoice";
import { type VoiceCategory } from "@/lib/dipaVoiceEngine";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";
import dipaIcon from "@/assets/dipa-icon.png";

export interface ListenButtonProps {
  contentId: string;
  title: string;
  subtitle?: string;
  category?: string;
  text: string;
  mode?: VoiceCategory;
  variant?: "default" | "outline" | "secondary" | "ghost" | "amber";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
}

export function ListenButton({
  contentId,
  title,
  subtitle,
  category,
  text,
  mode,
  variant = "amber",
  size = "sm",
  className = "",
}: ListenButtonProps) {
  const activeContent = useDipaVoice((s) => s.activeContent);
  const isPlaying = useDipaVoice((s) => s.isPlaying);
  const isPaused = useDipaVoice((s) => s.isPaused);
  const startListening = useDipaVoice((s) => s.startListening);
  const togglePlayPause = useDipaVoice((s) => s.togglePlayPause);

  const isCurrent = activeContent?.id === contentId;
  const isCurrentlyPlaying = isCurrent && isPlaying;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();

    if (isCurrent) {
      togglePlayPause();
    } else {
      startListening({
        id: contentId,
        title,
        subtitle,
        category,
        text,
        mode,
      });
    }
  };

  const getVariantStyle = () => {
    if (variant === "amber") {
      return isCurrentlyPlaying
        ? "bg-[#E87A24] hover:bg-[#d46d1c] text-white shadow-sm font-bold"
        : "bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 font-bold shadow-xs";
    }
    return "";
  };

  return (
    <Button
      variant={variant === "amber" ? "outline" : variant}
      size={size}
      onClick={handleClick}
      title={isCurrentlyPlaying ? "Pause Dipa Voice" : "Listen with Dipa Voice"}
      className={`gap-2 transition-all group ${getVariantStyle()} ${className}`}
    >
      {isCurrentlyPlaying ? (
        <>
          <div className="flex items-center gap-0.5 h-3.5">
            <span className="w-0.5 bg-white animate-bounce h-3 rounded-full [animation-delay:-0.3s]" />
            <span className="w-0.5 bg-white animate-bounce h-4 rounded-full [animation-delay:-0.15s]" />
            <span className="w-0.5 bg-white animate-bounce h-2 rounded-full" />
          </div>
          <span>Pause Dipa Voice</span>
        </>
      ) : isCurrent && isPaused ? (
        <>
          <Play className="h-4 w-4 text-amber-600 fill-amber-600" />
          <span>Resume Dipa Voice</span>
        </>
      ) : (
        <>
          <img src={dipaIcon} alt="Dipa" className="h-4 w-4 rounded-full object-cover shrink-0 group-hover:scale-110 transition-transform" />
          <span>Listen with Dipa Voice</span>
        </>
      )}
    </Button>
  );
}
