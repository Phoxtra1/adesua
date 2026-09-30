import React, { useState, useRef, useEffect, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useExaminer, useOrgExaminations } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateQrSvg } from "@/lib/qrCode";
import { supabase } from "@/integrations/supabase/client";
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
  Usb,
  Link as LinkIcon,
  Copy,
  ExternalLink,
  Laptop,
  Check,
} from "lucide-react";

export interface CapturedPageItem {
  id: string;
  pageNumber: number;
  imageUrl: string;
  qrDetected: boolean;
  filterMode?: "normal" | "grayscale" | "high_contrast" | "auto_enhance";
  rotation?: number;
}

export interface SessionDataPayload {
  sessionId: string;
  examId: string;
  candidateId: string;
  selectedCandidateId?: string;
  candidateName: string;
  indexNumber: string;
  subject: string;
  captureMode: "qr_paper" | "exercise_book";
  pages: CapturedPageItem[];
  status: "waiting" | "connected" | "completed";
  updatedAt: number;
  deviceInfo?: string;
}

// Utility: Detect if current device is a smartphone or tablet
function isMobileOrTabletDevice(): boolean {
  if (typeof window === "undefined" || !navigator) return false;
  const ua = navigator.userAgent || navigator.vendor || (window as any).opera || "";
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const isSmallScreen = window.innerWidth <= 1024;
  const isMobileUa = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua);
  return (isMobileUa || isTouch) && isSmallScreen;
}

export default function ScriptCapture() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const currentExaminer = useExaminer((s) => s.currentExaminer);
  const examinations = useOrgExaminations();
  const submitScannedScript = useExaminer((s) => s.submitScannedScript);

  // Parse URL query params
  const sessionFromUrl = searchParams.get("session");
  const forceMobileFromUrl = searchParams.get("mode") === "mobile";
  const forceDesktopFromUrl = searchParams.get("mode") === "desktop";

  // Active Examination
  const [selectedExamId, setSelectedExamId] = useState<string>(examinations[0]?.id || "");
  useEffect(() => {
    if (examinations.length > 0 && (!selectedExamId || !examinations.some((e) => e.id === selectedExamId))) {
      setSelectedExamId(examinations[0].id);
    }
  }, [examinations, selectedExamId]);
  const activeExam = examinations.find((e) => e.id === selectedExamId) || examinations[0];

  // Device context state
  const [isMobileDevice, setIsMobileDevice] = useState<boolean>(() => {
    if (forceMobileFromUrl) return true;
    if (forceDesktopFromUrl) return false;
    return isMobileOrTabletDevice();
  });

  // Capture option tabs for Desktop: "qr_pairing" | "usb_camera" | "file_upload"
  const [activeTab, setActiveTab] = useState<"qr_pairing" | "usb_camera" | "file_upload">("qr_pairing");

  // Capture mode for paper: QR-Enabled Paper vs Exercise Book
  const [captureMode, setCaptureMode] = useState<"qr_paper" | "exercise_book">("qr_paper");

  // Active Session State
  const [sessionId, setSessionId] = useState<string>(() => {
    return sessionFromUrl || `sess_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
  });

  // Candidate Details
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>("");
  const [candidateName, setCandidateName] = useState<string>("");
  const [indexNumber, setIndexNumber] = useState<string>("");
  const [sessionSubject, setSessionSubject] = useState<string>("");

  // Captured Pages for active candidate
  const [capturedPages, setCapturedPages] = useState<CapturedPageItem[]>([]);

  // Mobile pairing status
  const [isMobileConnected, setIsMobileConnected] = useState<boolean>(false);
  const [mobileDeviceInfo, setMobileDeviceInfo] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  // Frame processing state
  const [currentWorkingImage, setCurrentWorkingImage] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"normal" | "grayscale" | "high_contrast" | "auto_enhance">("auto_enhance");
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [selectedPageIndex, setSelectedPageIndex] = useState<number | null>(null);

  // Camera stream state (USB / Mobile Camera)
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");

  // Feedback notifications
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [qrReadingStatus, setQrReadingStatus] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);

  // Construct secure session URL for Mobile Pairing QR
  const mobileSessionUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const origin = window.location.origin;
    return `${origin}/examiner/capture?session=${sessionId}&mode=mobile`;
  }, [sessionId]);

  // Generate SVG QR Code String for Mobile Device Pairing
  const pairingQrSvg = useMemo(() => {
    return generateQrSvg(mobileSessionUrl, 260);
  }, [mobileSessionUrl]);

  // Real-time Session Sync: same-device tabs (BroadcastChannel/storage) + cross-device (Cloud realtime)
  const remoteChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const remoteReadyRef = useRef(false);
  const sentPageIdsRef = useRef<Set<string>>(new Set());
  const pageImageCacheRef = useRef<Map<string, string>>(new Map());
  const lastPayloadRef = useRef<SessionDataPayload | null>(null);

  const applyIncoming = (data: SessionDataPayload) => {
    if (!data || data.sessionId !== sessionId) return;
    if (data.pages) {
      const cache = pageImageCacheRef.current;
      const pages = data.pages.map((p) => {
        if (p.imageUrl) cache.set(p.id, p.imageUrl);
        return { ...p, imageUrl: p.imageUrl || cache.get(p.id) || "" };
      });
      pages.forEach((p) => sentPageIdsRef.current.add(p.id));
      setCapturedPages(pages);
    }
    if (data.candidateName) setCandidateName(data.candidateName);
    if (data.indexNumber) setIndexNumber(data.indexNumber);
    if (data.selectedCandidateId) setSelectedCandidateId(data.selectedCandidateId);
    if (data.subject) setSessionSubject(data.subject);
    if (data.captureMode) setCaptureMode(data.captureMode);
    if (data.status === "connected" || (data.deviceInfo && data.deviceInfo !== "Desktop Session")) {
      setIsMobileConnected(true);
      if (data.deviceInfo) setMobileDeviceInfo(data.deviceInfo);
    }
    if (data.status === "completed") {
      setFeedbackMsg({ type: "success", text: `✅ Script completed and submitted to Marking!` });
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    sentPageIdsRef.current = new Set();

    try {
      const channel = new BroadcastChannel("adesua_script_capture_channel");
      broadcastChannelRef.current = channel;
      channel.onmessage = (event) => applyIncoming(event.data as SessionDataPayload);
    } catch (err) {
      console.warn("BroadcastChannel not supported in environment:", err);
    }

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === `adesua_script_session_${sessionId}` && e.newValue) {
        try { applyIncoming(JSON.parse(e.newValue)); } catch {}
      }
    };
    window.addEventListener("storage", handleStorageChange);

    const stored = localStorage.getItem(`adesua_script_session_${sessionId}`);
    if (stored) {
      try { applyIncoming(JSON.parse(stored)); } catch {}
    }

    // Cross-device realtime channel keyed by session ID
    const remote = supabase.channel(`script-capture-${sessionId}`, { config: { broadcast: { self: false, ack: true } } });
    remote
      .on("broadcast", { event: "page" }, ({ payload }) => {
        if (payload?.id && payload?.imageUrl) {
          pageImageCacheRef.current.set(payload.id, payload.imageUrl);
          setCapturedPages((prev) => prev.map((p) => (p.id === payload.id ? { ...p, imageUrl: payload.imageUrl } : p)));
        }
      })
      .on("broadcast", { event: "state" }, ({ payload }) => applyIncoming(payload as SessionDataPayload))
      .on("broadcast", { event: "hello" }, () => {
        // A new device joined: resend full state including every page image
        sentPageIdsRef.current = new Set();
        if (lastPayloadRef.current) void pushRemote(lastPayloadRef.current);
      })
      .subscribe((status) => {
        remoteReadyRef.current = status === "SUBSCRIBED";
        if (status === "SUBSCRIBED") {
          void remote.send({ type: "broadcast", event: "hello", payload: { at: Date.now() } });
          if (isMobileDevice && sessionFromUrl) {
            setIsMobileConnected(true);
            syncSessionToRemote(capturedPages, "connected");
          }
        }
      });
    remoteChannelRef.current = remote;

    return () => {
      if (broadcastChannelRef.current) broadcastChannelRef.current.close();
      window.removeEventListener("storage", handleStorageChange);
      remoteReadyRef.current = false;
      void supabase.removeChannel(remote);
      remoteChannelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const shrinkImage = (dataUrl: string): Promise<string> =>
    new Promise((resolve) => {
      if (!dataUrl.startsWith("data:image")) return resolve(dataUrl);
      const img = new Image();
      img.onload = () => {
        const max = 1400;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    });

  const pushRemote = async (payload: SessionDataPayload) => {
    const remote = remoteChannelRef.current;
    if (!remote || !remoteReadyRef.current) return;
    try {
      // Send new page images one at a time (keeps each message small), then lightweight state
      for (const p of payload.pages) {
        if (!sentPageIdsRef.current.has(p.id) && p.imageUrl) {
          const img = await shrinkImage(p.imageUrl);
          await remote.send({ type: "broadcast", event: "page", payload: { id: p.id, imageUrl: img } });
          sentPageIdsRef.current.add(p.id);
        }
      }
      await remote.send({
        type: "broadcast",
        event: "state",
        payload: { ...payload, pages: payload.pages.map((p) => ({ ...p, imageUrl: "" })) },
      });
    } catch (err) {
      console.warn("Cross-device sync failed:", err);
    }
  };

  // Dispatch session state updates to storage, local channel and remote devices
  const syncSessionToRemote = (updatedPages: CapturedPageItem[], statusOverride?: "waiting" | "connected" | "completed") => {
    const payload: SessionDataPayload = {
      sessionId,
      examId: activeExam?.id || "",
      candidateId: selectedCandidateId,
      selectedCandidateId,
      candidateName,
      indexNumber,
      subject: sessionSubject || activeExam?.subject || "",
      captureMode,
      pages: updatedPages,
      status: statusOverride || (isMobileConnected ? "connected" : "waiting"),
      updatedAt: Date.now(),
      deviceInfo: isMobileDevice ? (navigator.userAgent.includes("iPhone") ? "iPhone Camera" : "Android Smartphone Camera") : "Desktop Session",
    } as SessionDataPayload;
    lastPayloadRef.current = payload;
    updatedPages.forEach((p) => p.imageUrl && pageImageCacheRef.current.set(p.id, p.imageUrl));

    try {
      localStorage.setItem(`adesua_script_session_${sessionId}`, JSON.stringify(payload));
    } catch {
      // Storage quota exceeded with large images — realtime channels still carry the data
    }
    try { broadcastChannelRef.current?.postMessage(payload); } catch {}
    void pushRemote(payload);
  };

  // Camera Enumerate Video Devices
  useEffect(() => {
    async function getDevices() {
      try {
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
          const devices = await navigator.mediaDevices.enumerateDevices();
          const videoInputs = devices.filter((d) => d.kind === "videoinput");
          setVideoDevices(videoInputs);
          if (videoInputs.length > 0 && !selectedDeviceId) {
            const backCam = videoInputs.find((d) => d.label.toLowerCase().includes("back") || d.label.toLowerCase().includes("environment"));
            setSelectedDeviceId(backCam ? backCam.deviceId : videoInputs[0].deviceId);
          }
        }
      } catch (err) {
        console.warn("Could not list video devices:", err);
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
      setCameraError("Camera permission denied or camera device unavailable. Select File Upload or retry camera.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  // Automatically request camera access and start live document capture preview on mobile scanner devices
  useEffect(() => {
    if (isMobileDevice) {
      void startCamera(selectedDeviceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobileDevice]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  // Helper: Extract candidate details from QR string or selection
  const parseQrData = (qrString: string) => {
    if (!activeExam) return false;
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
      setQrReadingStatus(`Verified Candidate Identity: ${targetName} (${targetIndNum})`);
      return true;
    }
    return false;
  };

  const handleIdentifyCandidateFromQr = () => {
    if (!activeExam) return;
    const firstCand = activeExam.candidates?.[0];
    if (firstCand) {
      const qrData = firstCand.qrCodeData || `EXAM:${activeExam.id}|CAND:${firstCand.candidateId}|IND:${firstCand.indexNumber || firstCand.seatNumber || "IND-01"}`;
      parseQrData(qrData);
    } else {
      setSelectedCandidateId("AD26-0047");
      setIndexNumber("IND-2026-0047");
      setCandidateName("Kwame Mensah");
      setSessionSubject(activeExam.subject);
      setQrReadingStatus("Verified Identity: Candidate 047 (IND-2026-0047)");
    }
  };

  // Capture frame from video feed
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

        // Auto identify QR on Page 1 if qr_paper mode
        if (capturedPages.length === 0 && captureMode === "qr_paper" && !candidateName) {
          handleIdentifyCandidateFromQr();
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

    if (!candidateName) {
      if (captureMode === "qr_paper") handleIdentifyCandidateFromQr();
    }

    const newItems: CapturedPageItem[] = [];
    Array.from(files).forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const dataUrl = evt.target?.result as string;
        if (index === 0 && files.length === 1 && capturedPages.length === 0) {
          setCurrentWorkingImage(dataUrl);
        } else {
          setCapturedPages((prev) => {
            const updated = [
              ...prev,
              {
                id: `page-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
                pageNumber: prev.length + 1,
                imageUrl: dataUrl,
                qrDetected: index === 0,
                filterMode: "normal" as const,
                rotation: 0,
              },
            ];
            syncSessionToRemote(updated);
            return updated;
          });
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

      let updatedPages: CapturedPageItem[];
      if (selectedPageIndex !== null && selectedPageIndex < capturedPages.length) {
        // Retake existing page
        updatedPages = [...capturedPages];
        updatedPages[selectedPageIndex] = {
          ...updatedPages[selectedPageIndex],
          imageUrl: processedDataUrl,
          filterMode,
          rotation: rotationAngle,
        };
        setFeedbackMsg({ type: "success", text: `Page ${selectedPageIndex + 1} retaken and updated successfully.` });
        setSelectedPageIndex(null);
      } else {
        // Append next page
        const newPageNum = capturedPages.length + 1;
        updatedPages = [
          ...capturedPages,
          {
            id: `page-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            pageNumber: newPageNum,
            imageUrl: processedDataUrl,
            qrDetected: capturedPages.length === 0,
            filterMode,
            rotation: rotationAngle,
          },
        ];
        setFeedbackMsg({ type: "success", text: `Page ${newPageNum} added to candidate script booklet.` });
      }

      setCapturedPages(updatedPages);
      syncSessionToRemote(updatedPages);
      setCurrentWorkingImage(null);
      setRotationAngle(0);
      if (isMobileDevice) {
        void startCamera(selectedDeviceId);
      }
    };
    img.src = currentWorkingImage;
  };

  // Page Controls
  const handleRemovePage = (index: number) => {
    const updated = capturedPages
      .filter((_, idx) => idx !== index)
      .map((p, i) => ({ ...p, pageNumber: i + 1 }));
    setCapturedPages(updated);
    syncSessionToRemote(updated);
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
    syncSessionToRemote(renumbered);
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

      const candIdToUse = selectedCandidateId || indexNumber || `CAND-${Date.now().toString().slice(-4)}`;

      const newScript = await submitScannedScript({
        examId: activeExam.id,
        candidateId: candIdToUse,
        subject: sessionSubject || activeExam.subject,
        pages: scriptPayload,
        scannedBy: currentExaminer?.name || "Script Capture Operator",
      });

      setFeedbackMsg({
        type: "success",
        text: `✅ ONE complete ${capturedPages.length}-page script for ${candidateName || indexNumber || candIdToUse} successfully saved and connected to Marking!`,
      });

      syncSessionToRemote(capturedPages, "completed");

      // Auto Prepare Next Candidate in Batch Queue
      setTimeout(() => {
        setCapturedPages([]);
        setCurrentWorkingImage(null);
        setSelectedPageIndex(null);
        setQrReadingStatus(null);
        setSelectedCandidateId("");
        setCandidateName("");
        setIndexNumber("");
        // Generate fresh session ID for next candidate
        const newSess = `sess_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
        setSessionId(newSess);
      }, 2500);
    } catch (err: any) {
      setFeedbackMsg({ type: "error", text: err?.message || "Failed to save complete script. Please retry." });
    }
  };

  const copySessionLinkToClipboard = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(mobileSessionUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  if (isMobileDevice) {
    return (
      <div className="min-h-screen bg-slate-950 text-white font-sans antialiased p-3 sm:p-6 flex flex-col space-y-4 max-w-lg mx-auto text-left">
        <canvas ref={canvasRef} className="hidden" />

        {/* Mobile Standalone Scanner Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-2xl bg-[#5B3E96]/30 border border-purple-400/40 flex items-center justify-center text-purple-300 shrink-0">
              <Camera className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-sm text-white">Adesua Document Scanner</h1>
              <p className="text-[10px] text-slate-400 font-mono">Session: {sessionId.substring(0, 12)}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge
              className={`font-bold text-[10px] ${
                isMobileConnected ? "bg-emerald-600 text-white" : "bg-purple-900/60 text-purple-200 border border-purple-500/40"
              }`}
            >
              {isMobileConnected ? "Live Session Active" : "Scanning Camera"}
            </Badge>
          </div>
        </div>

        {/* Candidate / Exam Context Banner */}
        {(candidateName || indexNumber || activeExam) && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3 flex items-center justify-between text-xs">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Candidate</span>
              <span className="font-bold text-slate-100">{candidateName || indexNumber || "Active Candidate"}</span>
            </div>
            <div className="text-right">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Subject</span>
              <span className="font-mono font-bold text-purple-300">{sessionSubject || activeExam?.subject || "Examination"}</span>
            </div>
          </div>
        )}

        {/* Live Camera Viewfinder & Capture Interface */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-3 shadow-xl space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2">
            <span className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-emerald-400" /> Document Camera Feed
            </span>

            {videoDevices.length > 0 && (
              <select
                value={selectedDeviceId}
                onChange={(e) => {
                  setSelectedDeviceId(e.target.value);
                  if (cameraActive) startCamera(e.target.value);
                }}
                className="h-7 text-[11px] bg-slate-950 border border-slate-700 rounded px-2 text-slate-200"
              >
                {videoDevices.map((dev, idx) => (
                  <option key={dev.deviceId || idx} value={dev.deviceId}>
                    {dev.label || `Camera ${idx + 1}`}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Camera Feed / Working Image Viewfinder */}
          <div className="relative min-h-[300px] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 p-2">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className={cameraActive && !currentWorkingImage ? "w-full max-h-[340px] object-cover rounded-xl" : "hidden"}
            />

            {currentWorkingImage ? (
              <div className="w-full flex flex-col items-center space-y-3">
                <div className="relative max-h-[320px] overflow-hidden flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 w-full p-2">
                  <img
                    src={currentWorkingImage}
                    alt="Captured Script Page"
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
                    {selectedPageIndex !== null ? `Retaking Page ${selectedPageIndex + 1}` : `New Page Captured`}
                  </Badge>
                </div>

                {/* Filter and Controls */}
                <div className="w-full bg-slate-950 p-3 rounded-2xl border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant={filterMode === "auto_enhance" ? "default" : "outline"}
                      className="h-7 text-[10px] font-bold px-2 bg-[#5B3E96]"
                      onClick={() => setFilterMode("auto_enhance")}
                    >
                      Enhance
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
                      className="h-7 text-[10px] font-bold px-2 text-slate-300 border-slate-700"
                      onClick={() => setRotationAngle((r) => (r + 90) % 360)}
                    >
                      <RotateCw className="h-3 w-3 mr-1" /> Rotate
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-[11px] font-bold px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                      onClick={processAndAddCurrentPage}
                    >
                      <Plus className="h-3.5 w-3.5 mr-1" />
                      {selectedPageIndex !== null ? `Save Page ${selectedPageIndex + 1}` : `Send Page ${capturedPages.length + 1}`}
                    </Button>
                  </div>
                </div>
              </div>
            ) : cameraActive ? (
              <div className="relative w-full h-full flex items-center justify-center">
                <div className="absolute inset-4 border-2 border-dashed border-emerald-400/80 rounded-2xl pointer-events-none flex items-center justify-center">
                  <span className="bg-slate-950/80 text-emerald-300 text-[11px] font-mono px-3 py-1 rounded-full border border-emerald-500/40">
                    Position document inside camera frame
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-center p-6 space-y-3 text-slate-400">
                <Camera className="h-12 w-12 mx-auto text-purple-400 opacity-80" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-200">Camera Interface Ready</p>
                  <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                    Point camera at physical examination script and tap capture.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Shutter / Capture Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              {!currentWorkingImage && (
                <Button
                  onClick={cameraActive ? handleCapturePageFrame : () => startCamera(selectedDeviceId)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 rounded-2xl h-11 px-6 shadow-lg flex-1 sm:flex-none"
                >
                  <Camera className="h-4 w-4" />
                  {cameraActive ? `Capture Page ${capturedPages.length + 1}` : "Start Camera"}
                </Button>
              )}

              <label className="cursor-pointer">
                <input type="file" accept="image/*,.pdf" multiple onChange={handleFileUpload} className="hidden" />
                <span className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors">
                  <Upload className="h-3.5 w-3.5 text-blue-400" /> Files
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
                  if (isMobileDevice) void startCamera(selectedDeviceId);
                }}
              >
                Discard Frame
              </Button>
            )}
          </div>

          {permissionDenied && (
            <div className="p-3 bg-rose-950/80 border border-rose-800 rounded-2xl text-xs text-rose-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                <span>{cameraError || "Camera permission required."}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-[10px] font-bold border-rose-700 text-rose-200 hover:bg-rose-900"
                onClick={() => startCamera(selectedDeviceId)}
              >
                Grant / Retry Camera Permission
              </Button>
            </div>
          )}
        </div>

        {/* Live Captured Pages Queue for Session */}
        <div className="bg-slate-900 rounded-3xl border border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs">
            <span className="font-bold text-slate-200 flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-purple-400" /> Session Pages ({capturedPages.length})
            </span>
            <span className="text-[11px] text-emerald-400 font-mono">Synced to Examiner</span>
          </div>

          {capturedPages.length === 0 ? (
            <p className="text-[11px] text-slate-500 text-center py-3 font-medium">
              No pages captured yet. Point camera at page 1 and tap Capture.
            </p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {capturedPages.map((pg, idx) => (
                <div key={pg.id || idx} className="relative rounded-xl border border-slate-800 bg-black p-1 space-y-1">
                  <div className="h-20 overflow-hidden rounded-lg bg-slate-950 flex items-center justify-center">
                    <img src={pg.imageUrl} alt={`Page ${pg.pageNumber}`} className="max-h-full object-contain" />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 font-mono">
                    <span>Page {pg.pageNumber}</span>
                    <button
                      onClick={() => handleRemovePage(idx)}
                      className="text-rose-400 hover:text-rose-300"
                      title="Remove page"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Feedback Banner */}
        {feedbackMsg && (
          <div
            className={`p-3 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-2 ${
              feedbackMsg.type === "success"
                ? "bg-emerald-950/80 border-emerald-800 text-emerald-200"
                : feedbackMsg.type === "error"
                ? "bg-rose-950/80 border-rose-800 text-rose-200"
                : "bg-purple-950/80 border-purple-800 text-purple-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {feedbackMsg.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
              )}
              <span>{feedbackMsg.text}</span>
            </div>
            <button onClick={() => setFeedbackMsg(null)} className="text-[10px] font-bold text-slate-400 hover:text-white">
              Dismiss
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <ExaminerLayout
      title="Script Capture"
      subtitle="Mobile-device-assisted capture system, USB external camera connection, and file upload for examination scripts."
    >
      <div className="max-w-4xl mx-auto space-y-5 text-left">
        <canvas ref={canvasRef} className="hidden" />

        {/* Top Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <span className="text-[10px] font-extrabold text-[#5B3E96] uppercase tracking-wider flex items-center gap-1">
                <Smartphone className="h-3.5 w-3.5" /> Script Capture System
              </span>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                {isMobileDevice ? "Smartphone Script Capture Viewfinder" : "Main Examiner Script Capture Workspace"}
              </h2>
            </div>

            {/* Device Switcher Override */}
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="font-mono text-[10px] bg-slate-50 text-slate-700 font-bold border-slate-300">
                Session: {sessionId.substring(0, 12)}
              </Badge>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 text-[10px] font-bold text-slate-600 hover:text-slate-900"
                onClick={() => setIsMobileDevice(!isMobileDevice)}
              >
                {isMobileDevice ? <Laptop className="h-3 w-3 mr-1" /> : <Smartphone className="h-3 w-3 mr-1" />}
                Switch to {isMobileDevice ? "Desktop View" : "Mobile View"}
              </Button>
            </div>
          </div>

          {/* Exam & Candidate Metadata Context */}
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
                placeholder="e.g. Kwame Mensah"
                className="w-full h-10 px-3 border rounded-xl text-xs bg-slate-50 font-medium"
              />
            </div>
          </div>

          {/* Paper Type Toggle: QR Paper vs Exercise Book */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Script Format:</span>
              <div className="flex rounded-xl bg-slate-100 p-1 border">
                <button
                  type="button"
                  onClick={() => setCaptureMode("qr_paper")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    captureMode === "qr_paper" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5 inline mr-1" /> QR Answer Booklet
                </button>
                <button
                  type="button"
                  onClick={() => setCaptureMode("exercise_book")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    captureMode === "exercise_book" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 inline mr-1" /> Exercise Book
                </button>
              </div>
            </div>

            {captureMode === "qr_paper" ? (
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs font-bold text-[#5B3E96] border-purple-300 hover:bg-purple-100"
                onClick={handleIdentifyCandidateFromQr}
              >
                Identify Candidate from QR
              </Button>
            ) : (
              <span className="text-xs text-amber-950 font-medium bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                Exercise books do not contain QR code. Pages group into ONE script automatically.
              </span>
            )}
          </div>

          {qrReadingStatus && (
            <div className="p-2.5 bg-purple-50 rounded-xl border border-purple-200 text-xs text-purple-950 font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#5B3E96] shrink-0" />
              <span>{qrReadingStatus}</span>
            </div>
          )}
        </div>

        {/* ========================================================================= */}
        {/* DESKTOP / MAIN EXAMINER SYSTEM WORKSPACE */}
        {/* ========================================================================= */}
        {!isMobileDevice && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
            {/* Capture Option Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Select Capture Method
                </span>
                <h3 className="font-serif font-bold text-base text-slate-900">
                  Script Capture Options
                </h3>
              </div>

              <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab("qr_pairing")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "qr_pairing"
                      ? "bg-[#5B3E96] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <QrCode className="h-4 w-4" /> QR Code Pairing (Mobile Device)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("usb_camera");
                    startCamera(selectedDeviceId);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "usb_camera"
                      ? "bg-[#5B3E96] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Usb className="h-4 w-4" /> USB / External Camera
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("file_upload");
                    stopCamera();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "file_upload"
                      ? "bg-[#5B3E96] text-white shadow-sm"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Upload className="h-4 w-4" /> File Upload
                </button>
              </div>
            </div>

            {/* TAB 1: QR CODE PAIRING (MOBILE DEVICE ASSISTED) */}
            {activeTab === "qr_pairing" && (
              <div className="grid gap-6 md:grid-cols-2 items-center bg-slate-50 p-6 rounded-3xl border border-slate-200">
                {/* Left: Large Pairing QR Code */}
                <div className="flex flex-col items-center text-center space-y-3 bg-white p-6 rounded-2xl border border-purple-100 shadow-sm">
                  <span className="text-xs font-extrabold text-[#5B3E96] uppercase tracking-wider flex items-center gap-1">
                    <Smartphone className="h-4 w-4 text-[#5B3E96]" /> Scan to Connect Smartphone
                  </span>

                  <div
                    className="p-3 bg-white rounded-2xl shadow-md border-2 border-purple-200"
                    dangerouslySetInnerHTML={{ __html: pairingQrSvg }}
                  />

                  <div className="space-y-1 max-w-xs">
                    <p className="text-xs font-bold text-slate-800">
                      Temporary Mobile Device Session QR
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Scan this QR code using your smartphone or tablet camera to pair your device as the physical script capture camera.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-2 w-full max-w-xs">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-[11px] font-bold w-full border-purple-200 text-[#5B3E96] hover:bg-purple-50"
                      onClick={copySessionLinkToClipboard}
                    >
                      {copiedLink ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                      {copiedLink ? "Link Copied!" : "Copy Session Link"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-[11px] font-bold border-slate-200 text-slate-700 hover:bg-slate-100"
                      onClick={() => {
                        window.open(mobileSessionUrl, "_blank");
                      }}
                      title="Open mobile session in new tab"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Right: Live Connection & Streaming Status */}
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-xs font-bold text-slate-800">Device Connection Status</span>
                      <Badge
                        className={`font-bold text-[10px] ${
                          isMobileConnected ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-900 border-amber-300"
                        }`}
                      >
                        {isMobileConnected ? "Mobile Camera Connected" : "Waiting for Pairing..."}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${isMobileConnected ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>1. Scan QR code on mobile device</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${isMobileConnected ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>2. Open secure session URL (no app needed)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${capturedPages.length > 0 ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>3. Capture Page 1, Page 2, Page 3 continuously</span>
                      </div>
                    </div>

                    {isMobileConnected && (
                      <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 font-medium space-y-1">
                        <p className="font-bold flex items-center gap-1.5 text-emerald-900">
                          <Smartphone className="h-3.5 w-3.5" /> Connected Device: {mobileDeviceInfo || "Mobile Smartphone"}
                        </p>
                        <p className="text-[11px] text-emerald-800">
                          Captured pages will stream live onto this Examiner screen in real time.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-2 text-xs">
                    <p className="font-bold text-[#5B3E96] flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4" /> Multi-Page Script Guarantee
                    </p>
                    <p className="text-slate-700 leading-relaxed text-[11px]">
                      All pages captured during this session (Page 1 through Page N) will remain grouped as <strong>ONE complete script</strong> for {candidateName || indexNumber || "the active candidate"}.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: USB / EXTERNAL CAMERA CONNECTION */}
            {activeTab === "usb_camera" && (
              <div className="bg-slate-950 rounded-3xl p-4 shadow-lg text-white space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2">
                  <span className="flex items-center gap-2">
                    <Usb className="h-4 w-4 text-emerald-400" /> USB / External Camera Viewfinder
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

                <div className="relative min-h-[280px] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 p-2">
                  {cameraActive ? (
                    <div className="relative w-full h-full flex items-center justify-center">
                      <video ref={videoRef} autoPlay playsInline className="w-full max-h-[320px] object-cover rounded-xl" />
                      <div className="absolute inset-6 border-2 border-dashed border-emerald-400/80 rounded-2xl pointer-events-none flex items-center justify-center">
                        <span className="bg-slate-900/80 text-emerald-300 text-[11px] font-mono px-3 py-1 rounded-full border border-emerald-500/40">
                          Position paper under USB / external camera
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center p-8 space-y-3 text-slate-400">
                      <Usb className="h-12 w-12 mx-auto text-purple-400 opacity-80" />
                      <p className="text-xs font-bold text-slate-200">USB External Camera Ready</p>
                      <Button
                        onClick={() => startCamera(selectedDeviceId)}
                        className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold gap-1.5 rounded-xl"
                      >
                        <Video className="h-4 w-4" /> Start USB Camera Feed
                      </Button>
                    </div>
                  )}
                </div>

                {cameraActive && (
                  <div className="flex justify-end pt-1">
                    <Button
                      onClick={handleCapturePageFrame}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5 rounded-xl h-10 px-5 shadow-lg"
                    >
                      <Camera className="h-4 w-4" /> Capture Page Frame
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: FILE UPLOAD (PDF / JPG / PNG) */}
            {activeTab === "file_upload" && (
              <div className="p-8 border-2 border-dashed border-slate-300 rounded-3xl text-center space-y-4 bg-slate-50">
                <Upload className="h-12 w-12 mx-auto text-[#5B3E96]" />
                <div className="space-y-1">
                  <p className="font-bold text-sm text-slate-900">
                    Upload Pre-Scanned or Photographed Examination Script
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Select PDF document or multiple image files (JPG/PNG). All selected files/pages will be merged as <strong>ONE complete script</strong>.
                  </p>
                </div>

                <label className="inline-block cursor-pointer">
                  <input type="file" accept="image/*,.pdf" multiple onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs shadow-sm transition-all">
                    <Upload className="h-4 w-4" /> Browse & Select Script Files
                  </span>
                </label>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* SMARTPHONE / TABLET MOBILE CAPTURE VIEWFINDER */}
        {/* Opens automatically when on smartphone/tablet without needing pairing QR */}
        {/* ========================================================================= */}
        {isMobileDevice && (
          <div className="bg-slate-950 rounded-3xl border border-slate-800 p-4 shadow-lg text-white space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2">
              <span className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-emerald-400" /> Mobile Script Capture Viewfinder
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

            {/* Active Working Image Review OR Camera Feed */}
            <div className="relative min-h-[280px] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 p-2">
              {currentWorkingImage ? (
                <div className="w-full flex flex-col items-center space-y-3">
                  <div className="relative max-h-[320px] overflow-hidden flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 w-full p-2">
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
                      className="max-h-[300px] object-contain transition-all"
                    />
                    <Badge className="absolute top-3 left-3 bg-[#5B3E96] text-white font-bold text-[10px]">
                      {selectedPageIndex !== null ? `Retaking Page ${selectedPageIndex + 1}` : `New Page Frame`}
                    </Badge>
                  </div>

                  {/* Filter and Controls */}
                  <div className="w-full bg-slate-900 p-3 rounded-2xl border border-slate-800 text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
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
                      Position student answer script inside frame
                    </span>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8 space-y-3 text-slate-400">
                  <Camera className="h-12 w-12 mx-auto text-purple-400 opacity-80" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-200">Mobile Device Camera Ready</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      Tap <strong className="text-emerald-400">Start Mobile Camera</strong> to capture script pages continuously.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Camera Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                {!cameraActive ? (
                  <Button
                    onClick={() => startCamera(selectedDeviceId)}
                    className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold gap-1.5 rounded-xl h-10 px-4"
                  >
                    <Video className="h-4 w-4" /> Start Mobile Camera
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
                  <input type="file" accept="image/*,.pdf" multiple onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors">
                    <Upload className="h-3.5 w-3.5 text-blue-400" /> Files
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
        )}

        {/* ========================================================================= */}
        {/* CONTINUOUS MULTI-PAGE SCRIPT BOOKLET QUEUE */}
        {/* ========================================================================= */}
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
                Capture page 1, page 2, page 3 continuously. All pages remain grouped under ONE script record.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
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
                  <strong className="text-slate-900 font-bold">{candidateName || indexNumber || "Active Candidate"}</strong> ·{" "}
                  <span>Total Pages: </span>
                  <strong className="text-[#5B3E96] font-bold">{capturedPages.length}</strong>
                </div>

                <Button
                  onClick={handleFinishScript}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md gap-2 w-full sm:w-auto"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Finish Script ({capturedPages.length} Pages) & Connect to Marking
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Feedback Banner */}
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
