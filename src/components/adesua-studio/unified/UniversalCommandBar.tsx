import React, { useEffect, useState, useRef } from "react";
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Camera means a live in-app camera preview, not a file picker. Prefer the
  // front-facing camera for the learner; browsers still decide permissions.
  useEffect(() => {
    if (!cameraOpen) return;
    let cancelled = false;
    let stream: MediaStream | null = null;
    setCameraError(null);
    setCameraReady(false);
    const start = async () => {
      try {
        if (!window.isSecureContext) {
          throw new Error("Camera access requires a secure HTTPS page (or localhost). Open Adesua using its HTTPS address, then try again.");
        }
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Live camera capture is unavailable in this browser. Use the image upload button instead.");
        }
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "user" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        setCameraStream(stream);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unable to access the device camera.";
        if (!cancelled) setCameraError(message);
      }
    };
    void start();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    };
  }, [cameraOpen]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !cameraStream) return;
    video.srcObject = cameraStream;
    void video.play().catch(() => undefined);
  }, [cameraStream, cameraOpen]);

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
    setCameraOpen(false);
  };

  return (
    <div
      className={`border-b transition-colors px-4 py-2.5 flex flex-col gap-2 ${
        isLightMode
          ? "bg-slate-50/90 border-slate-200 text-slate-900"
          : "bg-[#090B10] border-stone-800/80 text-stone-200"
      }`}
    >
      {/* The image button opens this file picker; camera capture uses getUserMedia below. */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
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
              aria-label="Upload an image from this device"
              className="p-1 rounded-md text-stone-400 hover:text-teal-400 hover:bg-stone-800/60 transition"
            >
              <ImageIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setCameraOpen(true)}
              title="Open live front camera and capture a photo"
              aria-label="Open camera to capture a photo"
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
      {cameraOpen && (
        <div className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Capture practical photo">
          <div className={`w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl ${isLightMode ? "border-slate-200 bg-white text-slate-900" : "border-stone-700 bg-[#0B0F17] text-stone-100"}`}>
            <div className="flex items-center justify-between border-b border-stone-700/60 px-4 py-3">
              <div>
                <h2 className="text-sm font-bold">Capture from device camera</h2>
                <p className="mt-0.5 text-[11px] text-stone-400">Front-facing camera · Allow camera access when prompted</p>
              </div>
              <button type="button" onClick={() => setCameraOpen(false)} className="rounded-lg p-2 text-stone-400 hover:bg-stone-800 hover:text-white" aria-label="Close camera"><X className="h-4 w-4" /></button>
            </div>
            <div className="bg-black p-2">
              <video ref={videoRef} autoPlay muted playsInline onLoadedMetadata={() => setCameraReady(true)} className="max-h-[65vh] w-full rounded-lg bg-black object-contain" />
              {cameraError && <div role="alert" className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">{cameraError}</div>}
              {!cameraError && !cameraReady && <div className="mt-2 text-center text-xs text-stone-400">Starting camera… Please allow access if your browser asks.</div>}
            </div>
            <div className="flex justify-end gap-2 p-3">
              <Button type="button" variant="outline" onClick={() => setCameraOpen(false)} className="h-9">Cancel</Button>
              <Button
                type="button"
                disabled={!cameraStream || !cameraReady}
                onClick={() => {
                  const video = videoRef.current;
                  if (!video || !video.videoWidth || !video.videoHeight) {
                    toast.error("The camera is not ready yet. Please wait a moment.");
                    return;
                  }
                  const canvas = document.createElement("canvas");
                  canvas.width = video.videoWidth;
                  canvas.height = video.videoHeight;
                  const context = canvas.getContext("2d");
                  if (!context) {
                    toast.error("Could not capture the camera frame.");
                    return;
                  }
                  context.drawImage(video, 0, 0, canvas.width, canvas.height);
                  const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
                  setAttachedImage(dataUrl);
                  setImageFileName(`camera-capture-${new Date().toISOString().replace(/[:.]/g, "-")}.jpg`);
                  if (!queryInput.trim()) setQueryInput("Inspect this captured practical object and help me identify its components.");
                  setCameraOpen(false);
                  toast.success("Camera photo captured and attached.");
                }}
                className="h-9 bg-teal-600 text-white hover:bg-teal-500"
              ><Camera className="mr-2 h-4 w-4" /> Capture photo</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UniversalCommandBar;
