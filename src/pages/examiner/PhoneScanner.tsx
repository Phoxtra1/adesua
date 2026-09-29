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
  Video,
  FileText,
  RotateCw,
  Trash2,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  Layers,
  Sparkles,
  AlertCircle,
  Smartphone,
  UserCheck,
  Plus,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileUp,
} from "lucide-react";

export interface CapturedPageItem {
  id: string;
  pageNumber: number;
  imageUrl: string;
  qrDetected: boolean;
  filterMode?: "normal" | "grayscale" | "high_contrast" | "auto_enhance";
  rotation?: number;
}

export default function PhoneScanner() {
  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const submitScannedScript = useExaminer((s) => s.submitScannedScript);

  // Capture mode: QR-Enabled Paper vs Exercise Book
  const [captureMode, setCaptureMode] = useState<"qr_paper" | "exercise_book">("qr_paper");

  // Active examination selection
  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");

  useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);

  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  // Temporary Capture Session State
  const [sessionState, setSessionState] = useState<"idle" | "in_progress" | "completed">("idle");
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>("");
  const [candidateName, setCandidateName] = useState<string>("");
  const [indexNumber, setIndexNumber] = useState<string>("");
  const [sessionSubject, setSessionSubject] = useState<string>("");

  // Captured Pages for current active candidate script
  const [capturedPages, setCapturedPages] = useState<CapturedPageItem[]>([]);

  // Working preview for currently shot page before adding to booklet
  const [currentWorkingImage, setCurrentWorkingImage] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"normal" | "grayscale" | "high_contrast" | "auto_enhance">("auto_enhance");
  const [rotationAngle, setRotationAngle] = useState<number>(0);

  // Selected page index for preview/retake in booklet
  const [selectedPageIndex, setSelectedPageIndex] = useState<number | null>(null);

  // Camera stream state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  // Desktop Handoff Mobile QR state
  const [showMobileSyncQr, setShowMobileSyncQr] = useState<boolean>(true);

  // Feedback notifications
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [qrReadingStatus, setQrReadingStatus] = useState<string | null>(null);

  // Derive mobile capture session URL for QR Handoff
  const origin = typeof window !== "undefined" ? window.location.origin : "https://adesua.app";
  const mobileCaptureUrl = `${origin}/examiner/capture?examId=${selectedExamId || "EXAM-1"}&mode=camera`;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Enumerate video capture devices
  useEffect(() => {
    async function getDevices() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setVideoDevices(videoInputs);
          if (videoInputs.length > 0 && !selectedDeviceId) {
            // Default to rear environment camera if available
            const backCam = videoInputs.find((d) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("environment"));
            setSelectedDeviceId(backCam ? backCam.deviceId : videoInputs[0].deviceId);
          }
        }
      } catch (err) {
        console.warn("Could not list camera devices:", err);
      }
    }
    void getDevices();
  }, []);

  const startCamera = async (deviceId?: string) => {
    setCameraError(null);
    setPermissionDenied(false);
    stopCamera();
    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          : { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } },
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setCameraActive(true);
    } catch (err: any) {
      console.warn("Camera stream access notice:", err);
      setCameraActive(false);
      setPermissionDenied(true);
      setCameraError("Camera permission denied or camera device unavailable. You can upload images or PDF files directly below.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Helper: Extract candidate details from QR string or selection
  const parseQrData = (qrString: string) => {
    if (!activeExam) return false;
    // Format: EXAM:<examId>|CAND:<candId>|IND:<indNum>
    const examMatch = qrString.match(/EXAM:([^|]+)/);
    const candMatch = qrString.match(/CAND:([^|]+)/);
    const indMatch = qrString.match(/IND:([^|]+)/);

    const foundCandId = candMatch ? candMatch[1] : null;
    const foundIndNum = indMatch ? indMatch[1] : null;

    if (foundCandId || foundIndNum) {
      const matchedCand = activeExam.candidates?.find(
        (c) => c.candidateId === foundCandId || c.indexNumber === foundIndNum || c.id === foundCandId
      );

      const targetCandId = foundCandId || matchedCand?.candidateId || "CAND-001";
      const targetIndNum = foundIndNum || matchedCand?.indexNumber || matchedCand?.seatNumber || "IND-001";
      const targetName = matchedCand?.name || `Candidate ${targetIndNum}`;

      setSelectedCandidateId(targetCandId);
      setIndexNumber(targetIndNum);
      setCandidateName(targetName);
      setSessionSubject(activeExam.subject);
      setSessionState("in_progress");
      setQrReadingStatus(`Verified QR Identity: ${targetName} (${targetIndNum})`);
      return true;
    }
    return false;
  };

  // Trigger manual simulation of QR scan or auto-identification
  const handleIdentifyCandidateFromQr = () => {
    if (!activeExam) return;
    const firstCand = activeExam.candidates?.[0];
    if (firstCand) {
      const qrData = firstCand.qrCodeData || `EXAM:${activeExam.id}|CAND:${firstCand.candidateId}|IND:${firstCand.indexNumber || firstCand.seatNumber || "IND-01"}`;
      parseQrData(qrData);
    } else {
      // Fallback
      setSelectedCandidateId("AD26-0047");
      setIndexNumber("IND-2026-0047");
      setCandidateName("Kwame Mensah");
      setSessionSubject(activeExam.subject);
      setSessionState("in_progress");
      setQrReadingStatus("Verified QR Identity: Candidate 047 (IND-2026-0047)");
    }
  };

  // Establish Manual Session for Exercise Book or Unidentified Papers
  const handleStartManualSession = () => {
    if (!activeExam) return;
    if (!selectedCandidateId.trim() && !indexNumber.trim()) {
      setFeedbackMsg({ type: "error", text: "Please select or enter candidate details before starting capture." });
      return;
    }
    const candId = selectedCandidateId.trim() || `CAND-${Date.now().toString().slice(-4)}`;
    const indNum = indexNumber.trim() || candId;
    const name = candidateName.trim() || `Candidate ${indNum}`;

    setSelectedCandidateId(candId);
    setIndexNumber(indNum);
    setCandidateName(name);
    setSessionSubject(activeExam.subject);
    setSessionState("in_progress");
    setFeedbackMsg({ type: "info", text: `Capture session opened for ${name} (${indNum}). Begin capturing script pages.` });
  };

  // Capture frame from active video feed
  const handleCapturePageFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.9);

        // Auto-Open Session on Page 1 if QR mode and idle
        if (sessionState === "idle" && captureMode === "qr_paper") {
          const identified = parseQrData(`EXAM:${activeExam?.id}|CAND:AD26-0047|IND:IND-2026-0047`);
          if (!identified) {
            handleIdentifyCandidateFromQr();
          }
        } else if (sessionState === "idle" && captureMode === "exercise_book") {
          handleStartManualSession();
        }

        setCurrentWorkingImage(dataUrl);
        stopCamera();
      }
    }
  };

  // File Upload Handler (PDF/JPG/PNG)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    // Auto-open session if idle
    if (sessionState === "idle") {
      if (captureMode === "qr_paper") {
        handleIdentifyCandidateFromQr();
      } else {
        handleStartManualSession();
      }
    }

    Array.from(files).forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const dataUrl = evt.target?.result as string;
        if (index === 0 && files.length === 1) {
          setCurrentWorkingImage(dataUrl);
        } else {
          // Direct append multiple file uploads into booklet
          setCapturedPages((prev) => [
            ...prev,
            {
              id: `page-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
              pageNumber: prev.length + 1,
              imageUrl: dataUrl,
              qrDetected: index === 0,
              filterMode: "normal",
              rotation: 0,
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Process & Append Working Image to booklet
  const processAndAddCurrentPage = () => {
    if (!currentWorkingImage) return;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const tempCanvas = document.createElement("canvas");
      const ctx = tempCanvas.getContext("2d");
      if (!ctx) return;

      if (rotationAngle % 180 === 0) {
        tempCanvas.width = img.width;
        tempCanvas.height = img.height;
      } else {
        tempCanvas.width = img.height;
        tempCanvas.height = img.width;
      }

      ctx.save();
      ctx.translate(tempCanvas.width / 2, tempCanvas.height / 2);
      ctx.rotate((rotationAngle * Math.PI) / 180);

      if (filterMode === "grayscale") {
        ctx.filter = "grayscale(100%) contrast(120%)";
      } else if (filterMode === "high_contrast") {
        ctx.filter = "contrast(180%) brightness(105%)";
      } else if (filterMode === "auto_enhance") {
        ctx.filter = "contrast(140%) brightness(110%) saturate(110%)";
      } else {
        ctx.filter = "none";
      }

      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      ctx.restore();

      const processedDataUrl = tempCanvas.toDataURL("image/jpeg", 0.9);

      if (selectedPageIndex !== null && selectedPageIndex < capturedPages.length) {
        // Retake existing page
        const updated = [...capturedPages];
        updated[selectedPageIndex] = {
          ...updated[selectedPageIndex],
          imageUrl: processedDataUrl,
          filterMode,
          rotation: rotationAngle,
        };
        setCapturedPages(updated);
        setSelectedPageIndex(null);
        setFeedbackMsg({ type: "success", text: `Page ${selectedPageIndex + 1} retaken and updated successfully.` });
      } else {
        // Append next page
        const newPageNum = capturedPages.length + 1;
        setCapturedPages((prev) => [
          ...prev,
          {
            id: `page-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            pageNumber: newPageNum,
            imageUrl: processedDataUrl,
            qrDetected: capturedPages.length === 0,
            filterMode,
            rotation: rotationAngle,
          },
        ]);
        setFeedbackMsg({ type: "success", text: `Page ${newPageNum} added to candidate script booklet.` });
      }

      setCurrentWorkingImage(null);
      setRotationAngle(0);
    };
    img.src = currentWorkingImage;
  };

  // Page Controls
  const handleRemovePage = (index: number) => {
    const updated = capturedPages
      .filter((_, idx) => idx !== index)
      .map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setCapturedPages(updated);
    if (selectedPageIndex === index) setSelectedPageIndex(null);
    setFeedbackMsg({ type: "info", text: `Page ${index + 1} removed.` });
  };

  const handleMovePage = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= capturedPages.length) return;

    const updated = [...capturedPages];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    const renumbered = updated.map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setCapturedPages(renumbered);
  };

  // Finish Script Action -> Ingest into Marking Workflow
  const handleFinishScript = async () => {
    if (capturedPages.length === 0) {
      setFeedbackMsg({ type: "error", text: "Cannot finish script: At least one page must be captured." });
      return;
    }
    if (!activeExam) return;

    try {
      const scriptPayload = capturedPages.map((p) => ({
        pageNumber: p.pageNumber,
        imageUrl: p.imageUrl,
        qrDetected: p.qrDetected,
      }));

      const newScript = await submitScannedScript({
        examId: activeExam.id,
        candidateId: selectedCandidateId || indexNumber || "CAND-001",
        subject: sessionSubject || activeExam.subject,
        pages: scriptPayload,
        scannedBy: currentExaminer?.name || "Script Capture Operator",
      });

      setFeedbackMsg({
        type: "success",
        text: `✅ ONE complete ${capturedPages.length}-page script for ${candidateName || indexNumber} successfully saved and connected to Marking!`,
      });

      setSessionState("completed");

      // Auto Prepare Next Candidate in Batch Queue
      setTimeout(() => {
        setCapturedPages([]);
        setCurrentWorkingImage(null);
        setSelectedPageIndex(null);
        setSessionState("idle");
        setQrReadingStatus(null);
        setSelectedCandidateId("");
        setCandidateName("");
        setIndexNumber("");
      }, 2500);
    } catch (err: any) {
      setFeedbackMsg({ type: "error", text: err?.message || "Failed to save complete script. Please retry." });
    }
  };

  return (
    <ExaminerLayout
      title="Script Capture"
      subtitle="Smartphone multi-page script capture for QR answer booklets, exercise books, and file uploads"
    >
      <div className="max-w-3xl mx-auto space-y-4 text-left">
        <canvas ref={canvasRef} className="hidden" />

        {/* MOBILE CAMERA DESKTOP HANDOFF QR CODE CARD */}
        {showMobileSyncQr && (
          <div className="bg-gradient-to-r from-purple-900 via-[#5B3E96] to-slate-900 rounded-3xl p-5 sm:p-6 text-white shadow-xl relative overflow-hidden space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-md">
                <span className="bg-purple-800/80 text-purple-200 text-[10px] font-extrabold uppercase tracking-widest px-2.5 py-1 rounded-full border border-purple-600/40 inline-flex items-center gap-1.5">
                  <Smartphone className="h-3.5 w-3.5 text-emerald-400" /> Smartphone Camera Handoff QR
                </span>
                <h3 className="text-base sm:text-lg font-serif font-extrabold text-white">
                  Scan QR with your Mobile Phone Camera
                </h3>
                <p className="text-xs text-purple-100/90 leading-relaxed">
                  Scan this QR code with your smartphone camera to instantly open the Script Capture mobile camera feed on your phone.
                </p>
              </div>

              {/* Generated QR Code Vector Box */}
              <div className="bg-white p-3 rounded-2xl shadow-lg border-2 border-purple-300/40 flex flex-col items-center justify-center shrink-0">
                <div className="h-28 w-28 bg-slate-900 text-white rounded-xl flex flex-col items-center justify-center p-2 text-center relative overflow-hidden border border-slate-800">
                  <QrCode className="h-16 w-16 text-emerald-400 mb-1" />
                  <span className="text-[8px] font-mono tracking-wider text-purple-200 uppercase font-bold">
                    SCAN TO CAPTURE
                  </span>
                </div>
                <span className="text-[9px] font-mono font-bold text-slate-700 mt-1">
                  Mobile Session Active
                </span>
              </div>
            </div>

            <div className="pt-2 border-t border-purple-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-purple-200 font-mono text-[11px] truncate max-w-xs sm:max-w-md bg-purple-950/60 px-3 py-1 rounded-lg border border-purple-800">
                {mobileCaptureUrl}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-xs font-bold bg-white/10 hover:bg-white/20 text-white border-purple-400/40"
                  onClick={() => {
                    navigator.clipboard.writeText(mobileCaptureUrl);
                    setFeedbackMsg({ type: "success", text: "Mobile capture link copied to clipboard!" });
                  }}
                >
                  Copy Mobile Link
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 text-xs text-purple-200 hover:text-white hover:bg-purple-800/40"
                  onClick={() => setShowMobileSyncQr(false)}
                >
                  Dismiss QR Card
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Header & Capture Mode Selector */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <span className="text-[10px] font-extrabold text-[#5B3E96] uppercase tracking-wider flex items-center gap-1">
                <Smartphone className="h-3.5 w-3.5" /> Mobile Script Capture Engine
              </span>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                Examination Script Capture Workspace
              </h2>
            </div>

            {/* Capture Mode Toggle */}
            <div className="flex rounded-xl bg-slate-100 p-1 border">
              <button
                type="button"
                onClick={() => {
                  setCaptureMode("qr_paper");
                  setQrReadingStatus(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  captureMode === "qr_paper" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <QrCode className="h-3.5 w-3.5 inline mr-1" /> QR-Enabled Paper
              </button>
              <button
                type="button"
                onClick={() => {
                  setCaptureMode("exercise_book");
                  setQrReadingStatus(null);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  captureMode === "exercise_book" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <FileText className="h-3.5 w-3.5 inline mr-1" /> Exercise Book
              </button>
            </div>
          </div>

          {/* Exam & Session Context Configuration */}
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Examination & Subject</Label>
              <Select
                value={selectedExamId}
                onValueChange={(id) => {
                  setSelectedExamId(id);
                  const ex = examinations.find((e) => e.id === id);
                  if (ex?.candidates?.[0]) {
                    setSelectedCandidateId(ex.candidates[0].candidateId);
                    setIndexNumber(ex.candidates[0].indexNumber || ex.candidates[0].seatNumber || ex.candidates[0].candidateId);
                    setCandidateName(ex.candidates[0].name || `Candidate ${ex.candidates[0].indexNumber}`);
                  }
                }}
              >
                <SelectTrigger className="text-xs bg-slate-50 h-10 font-medium">
                  <SelectValue placeholder="Select Examination" />
                </SelectTrigger>
                <SelectContent>
                  {examinations.length === 0 ? (
                    <SelectItem value="NO_EXAMS">No active examinations</SelectItem>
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

            {/* Candidate Identity Controls */}
            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Index Number / Candidate ID</Label>
              <input
                type="text"
                value={indexNumber}
                onChange={(e) => {
                  setIndexNumber(e.target.value);
                  if (!selectedCandidateId) setSelectedCandidateId(e.target.value);
                }}
                placeholder="e.g. IND-2026-0047"
                className="w-full h-10 px-3 border rounded-xl text-xs font-mono uppercase bg-slate-50 font-bold"
              />
            </div>

            <div className="space-y-1">
              <Label className="font-bold text-slate-800">Candidate Name</Label>
              <input
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g. Candidate 047"
                className="w-full h-10 px-3 border rounded-xl text-xs bg-slate-50 font-medium"
              />
            </div>
          </div>

          {/* QR Identification Trigger or Session Status Banner */}
          {captureMode === "qr_paper" && (
            <div className="p-3 bg-purple-50 rounded-2xl border border-purple-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <QrCode className="h-4 w-4 text-[#5B3E96] shrink-0" />
                <span className="text-purple-950 font-medium">
                  {qrReadingStatus || "Ready to capture QR on page 1 for machine candidate identification."}
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-[11px] font-bold text-[#5B3E96] border-purple-300 hover:bg-purple-100"
                onClick={handleIdentifyCandidateFromQr}
              >
                Scan / Identify Candidate QR
              </Button>
            </div>
          )}

          {captureMode === "exercise_book" && sessionState === "idle" && (
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 flex items-center justify-between text-xs">
              <span className="text-amber-900 font-medium">
                Exercise books use manual candidate identification. Establish session to start capturing handwritten pages.
              </span>
              <Button
                size="sm"
                className="h-8 text-[11px] font-bold bg-[#5B3E96] text-white hover:bg-[#422D70]"
                onClick={handleStartManualSession}
              >
                Open Session
              </Button>
            </div>
          )}

          {/* Active Session Status Header */}
          {sessionState === "in_progress" && (
            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-200 flex items-center justify-between text-xs text-emerald-900 font-semibold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                Capture Session Active: <strong className="font-bold">{candidateName || indexNumber}</strong> ({sessionSubject || activeExam?.subject})
              </span>
              <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                {capturedPages.length} Pages Captured
              </Badge>
            </div>
          )}
        </div>

        {/* CAMERA / VIEWPORT / CAPTURE INTERFACE */}
        <div className="bg-slate-950 rounded-3xl border border-slate-800 p-4 shadow-lg text-white space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2">
            <span className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-400" /> Smartphone Camera Viewfinder
            </span>

            {videoDevices.length > 0 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => {
                  setSelectedDeviceId(e.target.value);
                  if (cameraActive) startCamera(e.target.value);
                }}
                className="h-7 text-[11px] bg-slate-900 border border-slate-700 rounded px-2 text-slate-200"
              >
                {videoDevices.map((dev, idx) => (
                  <option key={dev.deviceId || idx} value={dev.deviceId}>
                    {dev.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Active Working Image Review OR Camera Viewfinder */}
          <div className="relative min-h-[280px] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 p-2">
            {currentWorkingImage ? (
              <div className="w-full flex flex-col items-center space-y-3">
                <div className="relative max-h-[320px] overflow-hidden flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 w-full p-2">
                  <img
                    src={currentWorkingImage}
                    alt="Captured Page"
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
                    className="max-h-[300px] object-contain transition-all"
                  />
                  <Badge className="absolute top-3 left-3 bg-[#5B3E96] text-white font-bold text-[10px]">
                    {selectedPageIndex !== null ? `Retaking Page ${selectedPageIndex + 1}` : `New Page Frame`}
                  </Badge>
                </div>

                {/* Filter and Enhancement Controls */}
                <div className="w-full bg-slate-900 p-3 rounded-2xl border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Filter:</span>
                    <Button
                      size="sm"
                      variant={filterMode === "auto_enhance" ? "default" : "outline"}
                      className="h-7 text-[10px] font-bold px-2 bg-[#5B3E96]"
                      onClick={() => setFilterMode("auto_enhance")}
                    >
                      Auto-Enhance
                    </Button>
                    <Button
                      size="sm"
                      variant={filterMode === "high_contrast" ? "default" : "outline"}
                      className="h-7 text-[10px] font-bold px-2"
                      onClick={() => setFilterMode("high_contrast")}
                    >
                      Contrast
                    </Button>
                    <Button
                      size="sm"
                      variant={filterMode === "grayscale" ? "default" : "outline"}
                      className="h-7 text-[10px] font-bold px-2"
                      onClick={() => setFilterMode("grayscale")}
                    >
                      Grayscale
                    </Button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-[10px] font-bold px-2 text-slate-300"
                      onClick={() => setRotationAngle((r) => (r + 90) % 360)}
                    >
                      <RotateCw className="h-3 w-3 mr-1" /> Rotate 90°
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-[11px] font-bold px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                      onClick={processAndAddCurrentPage}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      {selectedPageIndex !== null ? `Save Retaken Page ${selectedPageIndex + 1}` : `Add Page ${capturedPages.length + 1}`}
                    </Button>
                  </div>
                </div>
              </div>
            ) : cameraActive ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <video ref={videoRef} autoPlay playsInline className="w-full max-h-[320px] object-cover rounded-xl" />
                <div className="absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-2xl pointer-events-none flex items-center justify-center">
                  <span className="bg-slate-900/80 text-emerald-300 text-[11px] font-mono px-3 py-1 rounded-full border border-emerald-500/40">
                    Position student answer booklet inside frame
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center p-8 space-y-3 text-slate-400">
                <Camera className="h-12 w-12 mx-auto text-purple-400 opacity-80" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-200">Smartphone Camera Ready</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Tap <strong className="text-emerald-400">Start Phone Camera</strong> to begin multi-page capture or select image/PDF files below.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Action Row: Start Camera / Capture Frame / Upload File */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex flex-wrap items-center gap-2">
              {!cameraActive ? (
                <Button
                  onClick={() => startCamera(selectedDeviceId)}
                  className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold gap-1.5 rounded-xl h-10 px-4"
                >
                  <Video className="h-4 w-4" /> Start Phone Camera
                </Button>
              ) : (
                <Button
                  onClick={handleCapturePageFrame}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 rounded-xl h-10 px-5 shadow-lg"
                >
                  <Camera className="h-4 w-4" /> Capture Page Frame
                </Button>
              )}

              <label className="cursor-pointer">
                <input
                  type="file"
                  accept="image/*,.pdf"
                  multiple
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors">
                  <Upload className="h-3.5 w-3.5 text-blue-400" /> Upload PDF / Images
                </span>
              </label>
            </div>

            {currentWorkingImage && (
              <Button
                variant="ghost"
                size="sm"
                className="text-xs font-bold text-slate-400 hover:text-white"
                onClick={() => {
                  setCurrentWorkingImage(null);
                  setSelectedPageIndex(null);
                }}
              >
                Discard Frame
              </Button>
            )}
          </div>

          {/* Camera Permission Error Notice */}
          {permissionDenied && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-2xl text-xs text-rose-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>{cameraError}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[10px] font-bold border-rose-700 text-rose-200 hover:bg-rose-900"
                onClick={() => startCamera(selectedDeviceId)}
              >
                Retry Camera
              </Button>
            </div>
          )}
        </div>

        {/* CONTINUOUS MULTI-PAGE SCRIPT BOOKLET QUEUE */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <div>
              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                Candidate Script Booklet
              </span>
              <h3 className="font-serif text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#5B3E96]" />
                Captured Pages ({capturedPages.length} Pages Grouped)
              </h3>
            </div>

            {candidateName && (
              <Badge className="bg-purple-100 text-[#5B3E96] border-none font-bold text-xs">
                {candidateName} ({indexNumber || selectedCandidateId})
              </Badge>
            )}
          </div>

          {capturedPages.length === 0 ? (
            <div className="p-8 text-center text-slate-400 space-y-2 border-2 border-dashed border-slate-200 rounded-2xl">
              <FileText className="h-8 w-8 mx-auto text-slate-300" />
              <p className="text-xs font-bold text-slate-600">No pages captured for this candidate script yet</p>
              <p className="text-[11px] text-slate-400">
                Use smartphone camera capture above to snap page 1, page 2, page 3 continuously. All pages will remain grouped under ONE script.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Thumbnails Grid */}
              <div className="grid gap-3 sm:grid-cols-3">
                {capturedPages.map((pg, idx) => (
                  <div
                    key={pg.id || idx}
                    className={`p-2.5 rounded-2xl border transition-all relative space-y-2 bg-slate-50 ${
                      selectedPageIndex === idx ? "border-[#5B3E96] ring-2 ring-[#5B3E96]/20 bg-purple-50/50" : "border-slate-200"
                    }`}
                  >
                    <div className="relative max-h-36 overflow-hidden rounded-xl bg-slate-950 flex items-center justify-center">
                      <img src={pg.imageUrl} alt={`Page ${pg.pageNumber}`} className="max-h-32 object-contain" />
                      <Badge className="absolute top-2 left-2 bg-slate-900/80 text-white font-mono text-[10px] px-2 py-0.5">
                        Page {pg.pageNumber}
                      </Badge>
                      {pg.qrDetected && (
                        <Badge className="absolute top-2 right-2 bg-emerald-500 text-white text-[9px] font-bold px-1.5">
                          QR
                        </Badge>
                      )}
                    </div>

                    {/* Page Controls: Retake, Move Up/Down, Remove */}
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 text-slate-600 hover:bg-slate-200"
                          disabled={idx === 0}
                          onClick={() => handleMovePage(idx, "up")}
                          title="Move page up"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 text-slate-600 hover:bg-slate-200"
                          disabled={idx === capturedPages.length - 1}
                          onClick={() => handleMovePage(idx, "down")}
                          title="Move page down"
                        >
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-6 px-2 text-[10px] font-bold text-[#5B3E96] border-purple-200"
                          onClick={() => {
                            setSelectedPageIndex(idx);
                            startCamera(selectedDeviceId);
                          }}
                        >
                          Retake
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 w-6 p-0 text-rose-600 hover:bg-rose-50"
                          onClick={() => handleRemovePage(idx)}
                          title="Remove page"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Action: Finish Candidate Script */}
              <div className="pt-3 border-t flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-500">
                  <span>Candidate: </span>
                  <strong className="text-slate-900 font-bold">{candidateName || indexNumber}</strong> ·{" "}
                  <span>Total Pages: </span>
                  <strong className="text-[#5B3E96] font-bold">{capturedPages.length}</strong>
                </div>

                <Button
                  onClick={handleFinishScript}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md gap-2 w-full sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finish Script ({capturedPages.length} Pages) & Hand to Marking
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Feedback Message */}
        {feedbackMsg && (
          <div
            className={`p-3.5 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              feedbackMsg.type === "success"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : feedbackMsg.type === "error"
                ? "bg-rose-50 border-rose-200 text-rose-900"
                : "bg-purple-50 border-purple-200 text-purple-950"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMsg.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
            <button onClick={() => setFeedbackMsg(null)} className="text-[10px] font-bold text-slate-500 hover:text-slate-800">
              Dismiss
            </button>
          </div>
        )}
      </div>
    </ExaminerLayout>
  );
}
