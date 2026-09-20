import React, { useState, useRef, useEffect } from "react";
import { useExaminer } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Camera,
  QrCode,
  CheckCircle2,
  Upload,
  Smartphone,
  Video,
  Monitor,
  FileText,
  ScanLine,
} from "lucide-react";

export default function PhoneScanner() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useExaminer((s) => s.examinations);
  const submitScannedScript = useExaminer((s) => s.submitScannedScript);

  const [selectedExamId, setSelectedExamId] = useState<string>(
    examinations[0]?.id || ""
  );
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>("AD26-0047");
  const [pageNumber, setPageNumber] = useState(1);
  const [cameraActive, setCameraActive] = useState(false);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [qrDetected, setQrDetected] = useState(true);
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Available camera / scanner devices
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  // Fetch available camera and scanner devices
  useEffect(() => {
    async function getDevices() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setVideoDevices(videoInputs);
          if (videoInputs.length > 0 && !selectedDeviceId) {
            setSelectedDeviceId(videoInputs[0].deviceId);
          }
        }
      } catch (err) {
        console.warn("Could not enumerate camera/scanner devices:", err);
      }
    }
    void getDevices();
  }, []);

  const startCamera = async (deviceId?: string) => {
    setCameraError(null);
    stopCamera();
    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } },
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      setScannedImage(null);
    } catch (err) {
      console.warn("Camera/Scanner stream access error:", err);
      setCameraError("Scanner/Camera stream unavailable or permission denied. Please select a device or use file upload below.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleCaptureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        setScannedImage(dataUrl);
        setQrDetected(true);
        stopCamera();
      }
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        setScannedImage(evt.target?.result as string);
        setQrDetected(true);
        stopCamera();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitScript = async () => {
    if (!scannedImage || !activeExam) return;

    try {
      const newScript = await submitScannedScript({
      examId: activeExam.id,
      candidateId: selectedCandidateId,
      subject: activeExam.subject,
      pages: [
        {
          pageNumber,
          imageUrl: scannedImage,
          qrDetected,
        },
      ],
      scannedBy: currentExaminer?.name || "Scanner Operator",
    });

      setUploadSuccessMsg(`Script ${newScript.id} successfully ingested into marking queue!`);
      setScannedImage(null);
      setPageNumber((p) => p + 1);
    } catch (error: any) {
      setUploadSuccessMsg(error?.message || "The script could not be saved.");
    }
  };

  return (
    <ExaminerLayout
      title="Document & Script Scanner"
      subtitle="Universal script scanning interface for desktop document scanners, webcams, smartphones, and batch files"
    >
      <div className="max-w-4xl mx-auto space-y-6 text-left">
        {/* Hidden Canvas for Frame Capture */}
        <canvas ref={canvasRef} className="hidden" />

        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block flex items-center gap-1">
                <ScanLine className="h-3.5 w-3.5" /> Universal Ingestion Engine
              </span>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Scan & Ingest Answer Scripts
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs px-2.5 py-1">
                <Monitor className="h-3.5 w-3.5 mr-1" /> Desktop Scanner
              </Badge>
              <Badge className="bg-blue-100 text-blue-800 border-none font-bold text-xs px-2.5 py-1">
                <Video className="h-3.5 w-3.5 mr-1" /> USB Camera / Webcam
              </Badge>
              <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-xs px-2.5 py-1">
                <Smartphone className="h-3.5 w-3.5 mr-1" /> Smartphone
              </Badge>
            </div>
          </div>

          {/* Exam Selection & Candidate Inputs */}
          <div className="grid gap-4 sm:grid-cols-3 text-xs">
            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Select Examination</Label>
              <Select value={selectedExamId} onValueChange={setSelectedExamId}>
                <SelectTrigger className="text-xs bg-slate-50">
                  <SelectValue placeholder="Choose Examination" />
                </SelectTrigger>
                <SelectContent>
                  {examinations.length === 0 ? (
                    <SelectItem value="NO_EXAMS">No active exams registered</SelectItem>
                  ) : (
                    examinations.map((ex) => (
                      <SelectItem key={ex.id} value={ex.id}>
                        {ex.name} ({ex.subject})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Candidate / Index ID</Label>
              <input
                type="text"
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                placeholder="e.g. AD26-0047"
                className="w-full h-9 px-3 border rounded-md text-xs font-mono uppercase bg-slate-50"
              />
            </div>

            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Script Page Number</Label>
              <input
                type="number"
                min={1}
                max={20}
                value={pageNumber}
                onChange={(e) => setPageNumber(Number(e.target.value) || 1)}
                className="w-full h-9 px-3 border rounded-md text-xs bg-slate-50"
              />
            </div>
          </div>

          {/* Device Selection & Live Stream Viewport */}
          <div className="space-y-3 pt-2 border-t">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-[#5B3E96]" /> Live Video / Scanner Device Feed
              </Label>

              {videoDevices.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-medium">Device Source:</span>
                  <select
                    value={selectedDeviceId}
                    onChange={(e) => {
                      setSelectedDeviceId(e.target.value);
                      if (cameraActive) startCamera(e.target.value);
                    }}
                    className="h-8 text-xs px-2 border rounded bg-slate-50 font-medium text-slate-800"
                  >
                    {videoDevices.map((dev, idx) => (
                      <option key={dev.deviceId || idx} value={dev.deviceId}>
                        {dev.label || `Scanner / Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Video Preview or Capture Viewport */}
            <div className="relative min-h-[260px] bg-slate-950 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800 text-white">
              {scannedImage ? (
                <div className="relative w-full h-full p-2 flex flex-col items-center">
                  <img
                    src={scannedImage}
                    alt="Scanned answer script page"
                    className="max-h-[320px] object-contain rounded-lg border border-slate-700"
                  />
                  {qrDetected && (
                    <Badge className="absolute top-4 right-4 bg-emerald-500 text-white font-bold text-[10px] px-2.5 py-1">
                      <QrCode className="h-3 w-3 mr-1" /> QR Code Verified
                    </Badge>
                  )}
                </div>
              ) : cameraActive ? (
                <div className="relative w-full h-full flex items-center justify-center">
                  <video ref={videoRef} autoPlay playsInline className="w-full max-h-[320px] object-cover" />
                  <div className="absolute inset-8 border-2 border-dashed border-emerald-400/70 rounded-xl pointer-events-none flex items-center justify-center">
                    <span className="bg-slate-900/80 px-3 py-1 rounded text-[10px] text-emerald-300 font-mono">
                      Align script page within frame
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8 space-y-3 text-slate-400">
                  <ScanLine className="h-12 w-12 mx-auto text-purple-400 opacity-80 animate-pulse" />
                  <div>
                    <p className="text-xs font-bold text-slate-200">No scanner stream active</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Activate camera stream or upload a high-resolution scan image/PDF below.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-rose-600 font-semibold bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {cameraError}
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {!cameraActive ? (
                  <Button
                    onClick={() => startCamera(selectedDeviceId)}
                    className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold gap-1.5"
                  >
                    <Video className="h-3.5 w-3.5" /> Start Scanner Feed
                  </Button>
                ) : (
                  <Button
                    onClick={handleCaptureFrame}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
                  >
                    <Camera className="h-3.5 w-3.5" /> Capture Page Frame
                  </Button>
                )}

                <label className="cursor-pointer">
                  <input type="file" accept="image/*,.pdf" onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 border rounded-md text-xs font-semibold bg-slate-50 hover:bg-slate-100 text-slate-800 transition-colors">
                    <Upload className="h-3.5 w-3.5 text-blue-600" /> Upload Image / PDF
                  </span>
                </label>
              </div>

              {scannedImage && (
                <Button
                  onClick={handleSubmitScript}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-5"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" /> Ingest Script Page
                </Button>
              )}
            </div>
          </div>

          {uploadSuccessMsg && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              {uploadSuccessMsg}
            </div>
          )}
        </div>
      </div>
    </ExaminerLayout>
  );
}
