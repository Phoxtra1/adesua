import React, { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  Sparkles,
  Camera,
  Upload,
  Loader2,
  X,
  FileImage,
} from "lucide-react";
import { EducationLevel, DisciplineId } from "@/lib/adesua-studio/adesuaStudioData";

interface UniversalCommandBarProps {
  onExecutePractical: (query: string, imagePreviewUrl?: string | null) => Promise<void>;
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
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (customQuery?: string) => {
    const q = (customQuery || queryInput).trim();
    if (!q && !selectedImage) {
      toast.warning("Describe a practical task or attach a photograph to begin.");
      return;
    }
    const finalQuery = q || "Diagnose, annotate and assemble the components visible in the uploaded photograph.";
    if (customQuery) {
      setQueryInput(customQuery);
    }
    await onExecutePractical(finalQuery, selectedImage);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please upload a valid photograph or diagram image.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      setSelectedImage(url);
      if (!queryInput.trim()) {
        setQueryInput(`Diagnose and inspect technical photograph (${file.name})`);
      }
      toast.success("Photograph attached successfully!");
    };
    reader.readAsDataURL(file);
  };

  const handleClearImage = () => {
    setSelectedImage(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div
      className={`border-b transition-colors px-4 py-2.5 flex flex-col gap-2 ${
        isLightMode
          ? "bg-slate-50/90 border-slate-200 text-slate-900"
          : "bg-[#090B10] border-stone-800/80 text-stone-200"
      }`}
    >
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        capture="environment"
        className="hidden"
      />

      {/* Top Input Row */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1 flex items-center gap-2">
          <div className="relative flex-1">
            <Sparkles
              className={`absolute left-3 top-2.5 h-3.5 w-3.5 ${
                isLightMode ? "text-indigo-500" : "text-teal-400"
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
              placeholder="Describe practical... (e.g. Disassemble and reassemble a car engine, calculate math expression, build Python app, titration)"
              className={`h-9 pl-9 pr-20 text-xs rounded-xl font-normal transition ${
                isLightMode
                  ? "bg-white border-slate-300 text-slate-900 placeholder:text-slate-400 focus-visible:ring-indigo-500"
                  : "bg-[#0E121A] border-stone-800 text-stone-100 placeholder:text-stone-500 focus-visible:ring-teal-500"
              }`}
            />

            {/* Camera / Image Upload Trigger inside input right */}
            <div className="absolute right-2 top-1.5 flex items-center gap-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload photograph or trigger device camera"
                className={`p-1 rounded-lg text-xs transition flex items-center gap-1 ${
                  selectedImage
                    ? "bg-teal-950 text-teal-300 border border-teal-500/50"
                    : isLightMode
                    ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                    : "text-stone-400 hover:text-white hover:bg-stone-800"
                }`}
              >
                <Camera className="w-3.5 h-3.5 text-teal-400" />
                <span className="text-[10px] font-mono hidden sm:inline">Photo</span>
              </button>
            </div>
          </div>
        </div>

        {/* Generate / Run Control */}
        <Button
          disabled={isLoading || (!queryInput.trim() && !selectedImage)}
          onClick={() => handleSubmit()}
          className="h-9 px-4 text-xs font-semibold rounded-xl shrink-0 bg-gradient-to-r from-teal-600 to-indigo-600 hover:from-teal-500 hover:to-indigo-500 text-white shadow-md transition-all flex items-center gap-1.5"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Synthesizing...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
              <span>Generate Practical</span>
            </>
          )}
        </Button>
      </div>

      {/* Uploaded Photograph Thumbnail Badge if selected */}
      {selectedImage && (
        <div className="flex items-center gap-2 pt-1 text-xs">
          <div className="relative inline-flex items-center gap-2 bg-stone-900 border border-teal-500/40 rounded-lg px-2 py-1">
            <img src={selectedImage} alt="Uploaded practical specimen" className="w-6 h-6 object-cover rounded" />
            <span className="text-[11px] font-mono text-teal-300 flex items-center gap-1">
              <FileImage className="w-3 h-3 text-teal-400" />
              Photograph Attached (Camera / Image Input)
            </span>
            <button
              onClick={handleClearImage}
              title="Remove photograph"
              className="text-stone-400 hover:text-white ml-1 p-0.5 rounded hover:bg-stone-800"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversalCommandBar;
