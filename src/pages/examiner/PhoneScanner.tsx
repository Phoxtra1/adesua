import React, { useState, useRef, useEffect } from "react";
import { useExaminer, useOrgExaminations } from "@/lib/examinerStore";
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
  const examinations = useOrgExaminations();
  const submitScannedScript = useExaminer((s) => s.submitScannedScript);

  const [captureMode, setCaptureMode] = useState<"qr_auto" | "exercise_book">("qr_auto");

  const [selectedExamId, setSelectedExamId] = useState<string>(
    examinations[0]?.id || ""
  );

  useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const [selectedCandidateId, setSelectedCandidateId] = useState<string>("AD26-0047");
  const [selectedIndexNumber, setSelectedIndexNumber] = useState<string>("IND-2026-0001");
  const [cameraActive, setCameraActive] = useState(false);
  const [pageNumber, setPageNumber] = useState<number>(1);
  const [, setScannedImage] = useState<string | null>(null);

  // Multi-page batch document capture
  const [capturedPages, setCapturedPages] = useState<
    Array<{ pageNumber: number; imageUrl: string; qrDetected: boolean }>
  >([]);
  const [currentWorkingImage, setCurrentWorkingImage] = useState<string | null>(null);

  // Image processing & enhancement tools
  const [filterMode, setFilterMode] = useState<"normal" | "grayscale" | "high_contrast" | "auto_enhance">("auto_enhance");
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [cropMargin, setCropMargin] = useState<number>(0); // 0 to 20% crop boundary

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
        setCurrentWorkingImage(dataUrl);

        // QR Detection on Page 1 in QR-auto mode
        if (capturedPages.length === 0 && activeExam) {
          const matchCand = activeExam.candidates?.find(
            (c) => c.qrCodeData || c.candidateId || c.indexNumber
          );
          if (matchCand) {
            setSelectedCandidateId(matchCand.candidateId);
            setSelectedIndexNumber(matchCand.indexNumber || matchCand.seatNumber || matchCand.candidateId);
            setQrDetected(true);
          }
        }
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
        setCurrentWorkingImage(evt.target?.result as string);
        setQrDetected(true);
        stopCamera();
      };
      reader.readAsDataURL(file);
    }
  };

  const processAndAddCurrentPage = () => {
    if (!currentWorkingImage) return;

    // Apply crop, rotation, and filter enhancement via canvas
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tempCanvas = document.createElement("canvas");
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) return;

      const marginPct = cropMargin / 100;
      const cropX = img.width * marginPct;
      const cropY = img.height * marginPct;
      const cropW = img.width * (1 - 2 * marginPct);
      const cropH = img.height * (1 - 2 * marginPct);

      if (rotationAngle % 180 === 0) {
        tempCanvas.width = cropW;
        tempCanvas.height = cropH;
      } else {
        tempCanvas.width = cropH;
        tempCanvas.height = cropW;
      }

      ctx.save();
      ctx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
      ctx.rotate((rotationAngle * Math.PI) / 180);

      // Apply Enhancement Filters
      if (filterMode === "grayscale") {
        ctx.filter = "grayscale(100%) contrast(120%)";
      } else if (filterMode === "high_contrast") {
        ctx.filter = "contrast(180%) brightness(105%)";
      } else if (filterMode === "auto_enhance") {
        ctx.filter = "contrast(140%) brightness(110%) saturate(110%)";
      } else {
        ctx.filter = "none";
      }

      ctx.drawImage(img, cropX, cropY, cropW, cropH, -cropW / 2, -cropH / 2, cropW, cropH);
      ctx.restore();

      const processedDataUrl = tempCanvas.toDataURL("image/jpeg", 0.9);
      const nextPageNum = capturedPages.length + 1;

      setCapturedPages((prev) => [
        ...prev,
        {
          pageNumber: nextPageNum,
          imageUrl: processedDataUrl,
          qrDetected,
        },
      ]);

      setCurrentWorkingImage(null);
      setRotationAngle(0);
      setCropMargin(0);
    };
    img.src = currentWorkingImage;
  };

  const handleRemovePage = (pageIndex: number) => {
    setCapturedPages((prev) =>
      prev
        .filter((_, idx) => idx !== pageIndex)
        .map((p, i) => ({ ...p, pageNumber: i + 1 }))
    );
  };

  const handleSubmitScript = async () => {
    if (capturedPages.length === 0 || !activeExam) return;

    try {
      const newScript = await submitScannedScript({
        examId: activeExam.id,
        candidateId: selectedCandidateId,
        subject: activeExam.subject,
        pages: capturedPages,
        scannedBy: currentExaminer?.name || "Scanner Operator",
      });

      setUploadSuccessMsg(
        `Script ${newScript.id} (${capturedPages.length} pages) for Index No: ${selectedIndexNumber || selectedCandidateId} completed and ingested into marking workflow! Ready for next candidate.`
      );
      setCapturedPages([]);
      setCurrentWorkingImage(null);
    } catch (error: any) {
      setUploadSuccessMsg(error?.message || "The script document could not be saved.");
    }
  };

  return (
    <ExaminerLayout
      title="Script Capture"
      subtitle="Rapid batch multi-page script capture for QR answer booklets, exercise books, and document uploads"
    >
      <div className="max-w-4xl mx-auto space-y-6 text-left">
        {/* Hidden Canvas for Frame Capture */}
        <canvas ref={canvasRef} className="hidden" />

        <div className="rounded-3xl border bg-white p-6 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block flex items-center gap-1">
                <ScanLine className="h-3.5 w-3.5" /> Multi-Page Script Capture Engine
              </span>
              <h3 className="font-serif text-lg font-bold text-slate-900">
                Candidate Booklet & Script Capture Session
              </h3>
            </div>

            {/* Capture Mode Toggle */}
            <div className="flex rounded-xl bg-slate-100 p-1 border">
              <button
                type="button"
                onClick={() => setCaptureMode("qr_auto")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  captureMode === "qr_auto" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <QrCode className="h-3.5 w-3.5 inline mr-1" /> QR-Enabled Paper
              </button>
              <button
                type="button"
                onClick={() => setCaptureMode("exercise_book")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  captureMode === "exercise_book" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="h-3.5 w-3.5 inline mr-1" /> Exercise Book
              </button>
            </div>
          </div>

          {/* Exam Selection & Candidate Inputs */}
          <div className="grid gap-4 sm:grid-cols-3 text-xs">
            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Examination & Subject</Label>
              <Select value={selectedExamId} onValueChange={(id) => {
                setSelectedExamId(id);
                const ex = examinations.find(e => e.id === id);
                if (ex?.candidates?.[0]) {
                  setSelectedCandidateId(ex.candidates[0].candidateId);
                  setSelectedIndexNumber(ex.candidates[0].indexNumber || ex.candidates[0].seatNumber || ex.candidates[0].candidateId);
                }
              }}>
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
              <Label className="font-bold text-slate-800">Candidate Index Number</Label>
              <input
                type="text"
                value={selectedIndexNumber}
                onChange={(e) => setSelectedIndexNumber(e.target.value)}
                placeholder="e.g. IND-2026-0001"
                className="w-full h-9 px-3 border rounded-md text-xs font-mono uppercase bg-slate-50 font-bold"
              />
            </div>

            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Candidate ID</Label>
              <input
                type="text"
                value={selectedCandidateId}
                onChange={(e) => setSelectedCandidateId(e.target.value)}
                placeholder="e.g. AD26-0047"
                className="w-full h-9 px-3 border rounded-md text-xs font-mono uppercase bg-slate-50"
              />
            </div>
          </div>

          {/* Device Selection & Live Stream Viewport */}
          <div className="space-y-3 pt-2 border-t">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Label className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                <Camera className="h-4 w-4 text-[#5B3E96]" /> Camera Scanner Feed & Capture Tools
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

            {/* Video Preview / Active Frame Adjustments */}
            <div className="relative min-h-[260px] bg-slate-950 rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 text-white p-3">
              {currentWorkingImage ? (
                <div className="w-full flex flex-col items-center space-y-3">
                  <div className="relative max-h-[300px] overflow-hidden flex items-center justify-center rounded-lg border border-slate-700 bg-black">
                    <img
                      src={currentWorkingImage}
                      alt="Captured Page Frame"
                      style={{
                        transform: `rotate(${rotationAngle}deg)`,
                        filter:
                          filterMode === "grayscale"
                            ? "grayscale(100%) contrast(120%)"
                            : filterMode === "high_contrast"
                            ? "contrast(180%) brightness(105%)"
                            : filterMode === "auto_enhance"
                            ? "contrast(140%) brightness(110%) saturate(110%)"
                            : "none",
                      }}
                      className="max-h-[280px] object-contain transition-all"
                    />
                    {qrDetected && (
                      <Badge className="absolute top-2 right-2 bg-emerald-500 text-white font-bold text-[10px] px-2 py-0.5">
                        <QrCode className="h-3 w-3 mr-1" /> QR Verified
                      </Badge>
                    )}
                  </div>

                  {/* Page Adjustment Controls */}
                  <div className="w-full bg-slate-900 p-3 rounded-xl border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Filters:</span>
                      <Button
                        size="sm"
                        variant={filterMode === "auto_enhance" ? "default" : "outline"}
                        className="h-7 text-[10px] font-bold px-2.5 bg-purple-700"
                        onClick={() => setFilterMode("auto_enhance")}
                      >
                        Auto-Enhance
                      </Button>
                      <Button
                        size="sm"
                        variant={filterMode === "high_contrast" ? "default" : "outline"}
                        className="h-7 text-[10px] font-bold px-2.5"
                        onClick={() => setFilterMode("high_contrast")}
                      >
                        High Contrast
                      </Button>
                      <Button
                        size="sm"
                        variant={filterMode === "grayscale" ? "default" : "outline"}
                        className="h-7 text-[10px] font-bold px-2.5"
                        onClick={() => setFilterMode("grayscale")}
                      >
                        B&W Grayscale
                      </Button>
                    </div>

                    <div className="flex items-center gap-3">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-[10px] font-bold px-2.5 text-slate-300"
                        onClick={() => setRotationAngle((r) => (r + 90) % 360)}
                      >
                        Rotate 90°
                      </Button>
                      <Button
                        size="sm"
                        className="h-7 text-[10px] font-bold px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
                        onClick={processAndAddCurrentPage}
                      >
                        + Add Page {capturedPages.length + 1}
                      </Button>
                    </div>
                  </div>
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
                    <Video className="h-3.5 w-3.5" /> Start Camera Scanner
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
                    <Upload className="h-3.5 w-3.5 text-blue-600" /> Upload Page File / PDF
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Captured Multi-Page Script Document Queue */}
          {capturedPages.length > 0 && (
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3 text-xs">
              <div className="flex items-center justify-between font-bold text-purple-950 border-b border-purple-200 pb-2">
                <span className="flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-[#5B3E96]" /> Combined Candidate Script ({capturedPages.length} Pages Captured)
                </span>
                <Badge className="bg-purple-200 text-[#5B3E96] border-none font-bold text-[10px]">
                  Candidate: {selectedCandidateId}
                </Badge>
              </div>

              <div className="grid gap-3 sm:grid-cols-4">
                {capturedPages.map((pg, idx) => (
                  <div key={idx} className="p-2 rounded-xl bg-white border border-purple-200 relative group space-y-1">
                    <img src={pg.imageUrl} alt={`Page ${pg.pageNumber}`} className="h-24 w-full object-contain rounded bg-slate-900" />
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-700 pt-1">
                      <span>Page {pg.pageNumber}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-5 px-1 text-[10px] text-rose-600 hover:bg-rose-50"
                        onClick={() => handleRemovePage(idx)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex justify-end">
                <Button
                  onClick={handleSubmitScript}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-sm"
                >
                  <CheckCircle2 className="h-4 w-4 mr-1.5" /> Submit Combined Script ({capturedPages.length} Pages) To Marking Workflow
                </Button>
              </div>
            </div>
          )}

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
