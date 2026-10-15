import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Sparkles,
  Search,
  Loader2,
  Camera,
  Image as ImageIcon,
  X,
  Upload,
} from "lucide-react";
import { EducationLevel, DisciplineId } from "@/lib/adesua-studio/adesuaStudioData";

interface UniversalCommandBarProps {
  onExecutePractical: (query: string, attachedImage?: string) => Promise<void>;
  isLoading: boolean;
  currentLevel: EducationLevel;
  currentDisciplineId: DisciplineId;
  isLightMode?: boolean;
}

export const UniversalCommandBar: React.FC<UniversalCommandBarProps> = ({
  onExecutePractical,
  isLoading,
  currentLevel,
  currentDisciplineId,
  isLightMode = false,
}) => {
  const [queryInput, setQueryInput] = useState("");
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [imageFileName, setImageFileName] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async () => {
    const q = queryInput.trim();
    if (!q && !attachedImage) {
      toast.warning("Please describe what you want to learn, construct, calculate, draw, assemble, or simulate.");
      return;
    }
    const finalQuery = q || "Diagnose and analyze the technical problem in the uploaded photograph.";
    await onExecutePractical(finalQuery, attachedImage || undefined);
  };

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image file is too large (max 10MB).");
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      setAttachedImage(dataUrl);
      setImageFileName(file.name);
      toast.success(`Photo loaded: ${file.name}`);
      if (!queryInput.trim()) {
        setQueryInput(`Diagnose technical components and issues in photograph: ${file.name}`);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setAttachedImage(null);
    setImageFileName("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (cameraInputRef.current) cameraInputRef.current.value = "";
  };

  return (
    <div
      className={`border-b transition-colors px-4 py-2.5 flex flex-col gap-2 ${
        isLightMode
          ? "bg-slate-50/90 border-slate-200 text-slate-900"
          : "bg-[#090B10] border-stone-800/80 text-stone-200"
      }`}
    >
      {/* Hidden file inputs for photo upload and camera sensor capture */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileChange}
        className="hidden"
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageFileChange}
        className="hidden"
      />

      {/* Main Open-Ended Command Input Row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 flex items-center">
          <Search
            className={`absolute left-3 h-3.5 w-3.5 pointer-events-none ${
              isLightMode ? "text-slate-400" : "text-stone-500"
            }`}
          />
          <Input
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleSubmit();
              }
            }}
            placeholder="Describe anything to learn, construct, calculate, draw, assemble, simulate, or diagnose with a photograph..."
            className={`h-9 pl-9 pr-24 text-xs rounded-xl font-normal transition ${
              isLightMode
                ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-500"
                : "bg-[#0E121A] border-stone-800 text-stone-100 placeholder:text-stone-500 focus-visible:ring-teal-500"
            }`}
          />

          {/* Quick Photo Upload & Camera Capture Buttons inside input */}
          <div className="absolute right-2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Upload image or diagram for technical inspection"
              className="p-1 rounded-md text-stone-400 hover:text-teal-400 hover:bg-stone-800/60 transition"
            >
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              title="Capture photo from device camera"
              className="p-1 rounded-md text-stone-400 hover:text-teal-400 hover:bg-stone-800/60 transition"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Generate / Run Practical Button */}
        <Button
          disabled={isLoading || (!queryInput.trim() && !attachedImage)}
          onClick={handleSubmit}
          className="h-9 px-4 text-xs font-semibold rounded-xl shrink-0 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white shadow-md transition-all flex items-center gap-1.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>Generate</span>
            </>
          )}
        </Button>
      </div>

      {/* Attached Image Preview Pill (if image selected) */}
      {attachedImage && (
        <div className="flex items-center gap-2 pt-0.5">
          <div className="flex items-center gap-2 bg-stone-900/90 border border-teal-500/40 px-2.5 py-1 rounded-lg text-xs">
            <img
              src={attachedImage}
              alt="Uploaded practical"
              className="w-6 h-6 object-cover rounded border border-stone-700"
            />
            <span className="text-[11px] font-mono text-teal-300 truncate max-w-[220px]">
              {imageFileName || "Attached Photograph"}
            </span>
            <button
              onClick={handleRemoveImage}
              className="text-stone-400 hover:text-rose-400 ml-1"
              title="Remove photo"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <span className="text-[10px] text-stone-400 font-mono">
            Vision analyzer active · Component diagnosis and annotation ready
          </span>
        </div>
      )}
    </div>
  );
};

export default UniversalCommandBar;
