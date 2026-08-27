import { useState, useEffect } from "react";
import { useApp } from "@/lib/store";
import { parseVideoUrl, type VideoSourceInfo } from "@/lib/videoUtils";
import { UniversalVideoPlayer } from "@/components/UniversalVideoPlayer";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Video,
  CheckCircle2,
  XCircle,
  Save,
  Eye,
  Sparkles,
  Link2,
  Tv,
  Film,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";

export function DemoVideoManager() {
  const settings = useApp((s) => s.settings);
  const setSettings = useApp((s) => s.setSettings);

  const [inputUrl, setInputUrl] = useState(settings.demoVideoUrl || "");
  const [inputTitle, setInputTitle] = useState(settings.demoVideoTitle || "Adesua Platform Overview");
  const [isEnabled, setIsEnabled] = useState(settings.demoVideoEnabled !== false);
  const [isSaving, setIsSaving] = useState(false);
  const [detectedInfo, setDetectedInfo] = useState<VideoSourceInfo | null>(null);

  // Synchronize local input state when store settings hydrate
  useEffect(() => {
    if (settings.demoVideoUrl) setInputUrl(settings.demoVideoUrl);
    if (settings.demoVideoTitle) setInputTitle(settings.demoVideoTitle);
    if (settings.demoVideoEnabled !== undefined) setIsEnabled(settings.demoVideoEnabled);
  }, [settings.demoVideoUrl, settings.demoVideoTitle, settings.demoVideoEnabled]);

  // Real-time provider detection as user types or pastes URL
  useEffect(() => {
    if (inputUrl.trim()) {
      const info = parseVideoUrl(inputUrl);
      setDetectedInfo(info);
    } else {
      setDetectedInfo(null);
    }
  }, [inputUrl]);

  const handleValidate = () => {
    if (!inputUrl.trim()) {
      toast.error("Please enter a video URL to validate.");
      return;
    }
    const info = parseVideoUrl(inputUrl);
    setDetectedInfo(info);
    if (info.isValid) {
      toast.success(`Valid ${info.providerName} link detected!`);
    } else {
      toast.error(info.errorMessage || "Invalid or unsupported video link.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (inputUrl.trim()) {
      const info = parseVideoUrl(inputUrl);
      if (!info.isValid) {
        toast.error(info.errorMessage || "Cannot save an invalid or unsupported video URL.");
        return;
      }
    }

    setIsSaving(true);
    try {
      const info = parseVideoUrl(inputUrl);
      await setSettings({
        demoVideoUrl: inputUrl.trim(),
        demoVideoEnabled: isEnabled,
        demoVideoProvider: info.isValid ? info.provider : "unknown",
        demoVideoTitle: inputTitle.trim() || "Adesua Interactive Demo",
      });
      toast.success("Demo Video configuration saved successfully and persisted to database!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Demo Video configuration.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-purple-200/70 bg-gradient-to-r from-purple-50/80 via-white to-amber-50/50 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#5B3E96] text-white shadow-md">
              <Video className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold font-serif text-slate-900">Demo Video Management</h2>
                <Badge variant={isEnabled ? "default" : "secondary"} className={isEnabled ? "bg-emerald-600 hover:bg-emerald-700" : ""}>
                  {isEnabled ? "Active" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Configure, validate, and persist the global interactive video stream played on the public Demo page.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <a href="/demo" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" size="sm" className="rounded-xl text-xs font-semibold flex items-center gap-1.5 bg-white shadow-sm">
                <Eye className="h-4 w-4 text-[#5B3E96]" /> Preview Public Page
              </Button>
            </a>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Management Controls */}
        <div className="lg:col-span-7 space-y-6">
          <form onSubmit={handleSave} className="rounded-2xl border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-2">
                <Film className="h-4 w-4 text-[#E87A24]" /> Active Video Settings
              </h3>
              <span className="text-[11px] text-muted-foreground">Admin Database Sync</span>
            </div>

            {/* Enable/Disable Toggle */}
            <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="space-y-0.5">
                <Label htmlFor="demo-toggle" className="text-xs font-bold text-slate-800">
                  Enable Public Demo Video
                </Label>
                <p className="text-[11px] text-slate-500">
                  When enabled, visitors can watch the active video on <code className="bg-slate-200/80 px-1 py-0.5 rounded font-mono text-[10px]">/demo</code>
                </p>
              </div>
              <Switch
                id="demo-toggle"
                checked={isEnabled}
                onCheckedChange={setIsEnabled}
              />
            </div>

            {/* Video Title */}
            <div className="space-y-1.5">
              <Label htmlFor="demo-title" className="text-xs font-bold text-slate-800">
                Video Title / Headline
              </Label>
              <Input
                id="demo-title"
                value={inputTitle}
                onChange={(e) => setInputTitle(e.target.value)}
                placeholder="e.g. Adesua Platform Overview & Feature Walkthrough"
                className="h-10 text-xs"
              />
            </div>

            {/* Video URL Input */}
            <div className="space-y-1.5">
              <Label htmlFor="demo-url" className="text-xs font-bold text-slate-800 flex items-center justify-between">
                <span>Video Stream URL</span>
                <span className="text-[10px] text-slate-500 font-normal">YouTube, Vimeo, or Direct MP4</span>
              </Label>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Link2 className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input
                    id="demo-url"
                    value={inputUrl}
                    onChange={(e) => setInputUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or https://vimeo.com/..."
                    className="pl-9 h-10 text-xs font-mono"
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleValidate}
                  className="h-10 text-xs font-bold px-4"
                >
                  Validate
                </Button>
              </div>
            </div>

            {/* Live Auto-Detection Diagnostics Card */}
            {detectedInfo && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-2 transition-all ${
                  detectedInfo.isValid
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                    : "bg-red-50/70 border-red-200 text-red-950"
                }`}
              >
                <div className="flex items-center justify-between font-bold">
                  <span className="flex items-center gap-1.5">
                    {detectedInfo.isValid ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-600" />
                    )}
                    Detected Provider: {detectedInfo.providerName}
                  </span>
                  <Badge variant={detectedInfo.isValid ? "default" : "destructive"} className="text-[10px] uppercase">
                    {detectedInfo.provider}
                  </Badge>
                </div>

                {detectedInfo.videoId && (
                  <p className="text-[11px] text-slate-600">
                    Extracted Video ID: <code className="bg-white/80 px-1.5 py-0.5 rounded font-mono font-bold text-slate-800">{detectedInfo.videoId}</code>
                  </p>
                )}

                {detectedInfo.errorMessage && (
                  <p className="text-[11px] font-medium text-red-700 flex items-center gap-1">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {detectedInfo.errorMessage}
                  </p>
                )}
              </div>
            )}

            {/* Supported Provider Hints */}
            <div className="rounded-xl border bg-slate-50 p-4 text-[11px] text-slate-600 space-y-1.5">
              <span className="font-bold text-slate-800 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Supported Formats & Guidelines:
              </span>
              <ul className="list-disc list-inside space-y-0.5 pl-1 text-[10.5px] text-slate-500">
                <li><strong>YouTube:</strong> Standard watch links, short URLs (youtu.be), or embeds.</li>
                <li><strong>Vimeo:</strong> Standard vimeo.com video links or player URLs.</li>
                <li><strong>Direct Video:</strong> Direct web links ending in .mp4, .webm, or .mov.</li>
              </ul>
            </div>

            {/* Submit / Save Action */}
            <Button
              type="submit"
              disabled={isSaving || (!!inputUrl.trim() && detectedInfo !== null && !detectedInfo.isValid)}
              className="w-full h-11 bg-[#5B3E96] hover:bg-[#473077] text-white font-bold text-xs shadow-md rounded-xl flex items-center justify-center gap-2"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Persisting Configuration..." : "Save & Publish Video Config"}
            </Button>
          </form>
        </div>

        {/* Right Column: Live Player Preview */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border bg-card p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold font-serif text-sm text-slate-900 flex items-center gap-2">
                <Tv className="h-4 w-4 text-[#5B3E96]" /> Currently Saved Video Preview
              </h3>
              <Badge variant="outline" className="text-[10px]">
                {settings.demoVideoProvider || "YouTube"}
              </Badge>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              This preview matches the active source currently saved in the database.
            </p>

            {/* Embedded Live Player Instance */}
            <UniversalVideoPlayer
              url={settings.demoVideoUrl || "https://www.youtube.com/watch?v=dQw4w9WgXcQ"}
              enabled={settings.demoVideoEnabled !== false}
              title={settings.demoVideoTitle || "Adesua Interactive Demo"}
              autoPlay={false}
            />

            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-[11px] text-slate-600 space-y-1">
              <div className="flex justify-between">
                <span className="font-bold text-slate-700">Status:</span>
                <span className={settings.demoVideoEnabled !== false ? "text-emerald-600 font-bold" : "text-amber-600 font-bold"}>
                  {settings.demoVideoEnabled !== false ? "Active & Visible" : "Disabled"}
                </span>
              </div>
              <div className="flex justify-between truncate">
                <span className="font-bold text-slate-700">Source:</span>
                <span className="truncate max-w-[200px] text-slate-500 font-mono text-[10px]">
                  {settings.demoVideoUrl || "Not set"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
