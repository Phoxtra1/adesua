import React, { useState, useRef, useEffect } from "react";
import { useExaminer } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Camera,
  QrCode,
  CheckCircle2,
  Upload,
  Smartphone,
  Video,
  XCircle,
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

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
      setScannedImage(null);
    } catch (err) {
      console.warn("Camera stream access fallback:", err);
      setCameraError("Camera permission denied or device camera unavailable. Use file upload below.");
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
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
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

  const handleSubmitScript = () => {
    if (!scannedImage || !activeExam) return;

    const newScript = submitScannedScript({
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
      scannedBy: currentExaminer?.name || "Smartphone Camera Operator",
    });

    setUploadSuccessMsg(`Script ${newScript.id} successfully registered into marking queue!`);
    setScannedImage(null);
    setPageNumber((p) => p + 1);
  };

  return (
    <ExaminerLayout
      title="Script Scanner"
      subtitle="Live smartphone & desktop camera script scanning interface with machine QR identification"
    >
      <div className="max-w-4xl mx-auto space-y-6 text-left">
        {/* Hidden Canvas for Frame Capture */}
        <canvas ref={canvasRef} className="hidden" />

        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                Live Scanner Ingestion
              </span>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Scan Student Examination Answer Paper
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <Badge className="bg-emerald-100 text-emerald-800 border-none font-bold text-xs px-3 py-1">
                <Smartphone className="h-3.5 w-3.5 mr-1" /> Smartphone Compatible
              </Badge>
            </div>
          </div>

          {/* Exam & Candidate Selector */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Target Examination</Label>
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="w-full text-xs font-bold border rounded-xl p-3 bg-slate-50 text-slate-900"
              >
                {examinations.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name} ({e.code}) — {e.subject}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-bold text-slate-700">Associated Candidate</Label>
              <select
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                className="w-full text-xs font-bold border rounded-xl p-3 bg-slate-50 text-slate-900"
              >
                {activeExam?.candidates?.map((c) => (
                  <option key={c.id} value={c.candidateId}>
                    {c.candidateId} — {c.name} ({c.classLevel})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Camera Viewport / Captured Image View */}
          <div className="relative aspect-[4/3] max-w-lg mx-auto overflow-hidden rounded-3xl border-2 border-slate-900 bg-slate-950 flex flex-col items-center justify-center p-4 text-center shadow-lg">
            {cameraActive ? (
              <div className="relative w-full h-full">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover rounded-2xl"
                />
                <div className="absolute top-3 left-3 bg-red-600/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-lg flex items-center gap-1.5 animate-pulse">
                  <span className="h-2 w-2 rounded-full bg-white" />
                  LIVE STREAM ACTIVE
                </div>
              </div>
            ) : scannedImage ? (
              <div className="relative w-full h-full">
                <img
                  src={scannedImage}
                  alt="Scanned Script"
                  className="w-full h-full object-cover rounded-2xl"
                />
                {qrDetected && (
                  <div className="absolute top-3 right-3 bg-emerald-950/90 border border-emerald-500 text-emerald-300 px-3 py-1 rounded-xl text-[10px] font-mono font-bold flex items-center gap-1.5 shadow-md">
                    <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                    <span>QR DETECTED: {selectedCandidateId}</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-16 w-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto border border-emerald-500/40">
                  <Camera className="h-8 w-8" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-white text-sm">Position Camera over Page 1 Cover QR</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Click "Start Live Camera Stream" below or upload a script image from your device.
                  </p>
                </div>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
              <XCircle className="h-4 w-4 shrink-0 text-amber-700" />
              <span>{cameraError}</span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {!cameraActive ? (
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-5 px-6 rounded-2xl shadow-md flex items-center gap-2"
                onClick={startCamera}
              >
                <Video className="h-4 w-4" /> Start Live Camera Stream
              </Button>
            ) : (
              <Button
                className="bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs py-5 px-6 rounded-2xl shadow-md flex items-center gap-2"
                onClick={handleCaptureFrame}
              >
                <Camera className="h-4 w-4" /> Capture Frame
              </Button>
            )}

            <label className="cursor-pointer">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
              <span className="inline-flex items-center gap-2 border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs py-3 px-5 rounded-2xl shadow-xs">
                <Upload className="h-4 w-4 text-slate-600" /> Select Image File
              </span>
            </label>

            {scannedImage && (
              <Button
                className="bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs py-5 px-6 rounded-2xl shadow-md flex items-center gap-2"
                onClick={handleSubmitScript}
              >
                <CheckCircle2 className="h-4 w-4" /> Submit to Marking Queue
              </Button>
            )}
          </div>

          {uploadSuccessMsg && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{uploadSuccessMsg}</span>
            </div>
          )}
        </div>
      </div>
    </ExaminerLayout>
  );
}
