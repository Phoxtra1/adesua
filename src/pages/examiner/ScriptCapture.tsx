import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useExaminer, useOrgExaminations } from "@/lib/examinerStore";
import { ExaminerLayout } from "@/components/examiner/ExaminerLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { generateQrSvg } from "@/lib/qrCode";
import { writeClient } from "@/integrations/appwrite/client";
import { ID, Permission, Role } from "appwrite";
import {
  analyzeDocumentFrame,
  DocumentDetectionResult,
  QrDetectionResult,
} from "@/lib/documentSensor";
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
  Eye,
  Focus,
  Sun,
  Activity,
  Zap,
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
    if (sessionFromUrl) return sessionFromUrl;
    if (typeof localStorage !== "undefined") {
      const savedActiveSess = localStorage.getItem("adesua_active_script_capture_session_id");
      if (savedActiveSess) return savedActiveSess;
    }
    const newSess = `sess_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem("adesua_active_script_capture_session_id", newSess);
      }
    } catch {}
    return newSess;
  });

  useEffect(() => {
    if (sessionId && typeof localStorage !== "undefined") {
      try {
        localStorage.setItem("adesua_active_script_capture_session_id", sessionId);
      } catch {}
    }
  }, [sessionId]);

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

  // Real-time Sensor Feedback State
  const [autoCaptureEnabled, setAutoCaptureEnabled] = useState<boolean>(true);
  const [sensorStatus, setSensorStatus] = useState<DocumentDetectionResult | null>(null);
  const [detectedQrData, setDetectedQrData] = useState<QrDetectionResult | null>(null);
  const [isBookletIdentified, setIsBookletIdentified] = useState<boolean>(false);
  const [bookletStructureInfo, setBookletStructureInfo] = useState<{ totalQuestions: number; subject: string; examName: string } | null>(null);
  const [sensorCountdown, setSensorCountdown] = useState<number | null>(null);
  const [isWaitingForPageFlip, setIsWaitingForPageFlip] = useState<boolean>(false);

  // Feedback notifications
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: "success" | "error" | "info"; text: string } | null>(null);
  const [qrReadingStatus, setQrReadingStatus] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const broadcastChannelRef = useRef<BroadcastChannel | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const previousFrameDataRef = useRef<ImageData | null>(null);
  const stableFrameTimerRef = useRef<NodeJS.Timeout | null>(null);
  const readySinceRef = useRef<number | null>(null);
  const lastCaptureSigRef = useRef<Float32Array | null>(null);
  const [captureFlash, setCaptureFlash] = useState(false);
  const isPhoneSession = !!sessionFromUrl && isMobileDevice;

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

  // Real-time Session Sync
  const remoteReadyRef = useRef(false);
  const remoteUnsubscribeRef = useRef<(() => void) | null>(null);
  const sentPageIdsRef = useRef<Set<string>>(new Set());
  const remoteImageIdsRef = useRef<Map<string, string>>(new Map());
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

    let disposed = false;
    const databaseId = writeClient.databaseId;
    const collectionId = "examiner_capture_sessions";
    const documentId = sessionId;

    const publishRemote = async (payload: SessionDataPayload) => {
      try {
        const currentUser = await writeClient.account.get().catch(() => null);
        // The session token is the pairing secret; never put page bytes in a database document.
        const remotePages = await Promise.all(payload.pages.map(async (page) => {
          if (!page.imageUrl?.startsWith("data:image")) return page;
          let fileId = remoteImageIdsRef.current.get(page.id);
          if (!fileId) {
            const response = await fetch(page.imageUrl);
            const blob = await response.blob();
            const file = new File([blob], `script-${sessionId}-${page.id}.jpg`, { type: blob.type || "image/jpeg" });
            const uploaded = await writeClient.storage.createFile(
              "materials",
              ID.unique(),
              file,
              [Permission.read(Role.any())],
            );
            fileId = uploaded.$id;
            remoteImageIdsRef.current.set(page.id, fileId);
          }
          const url = writeClient.storage.getFileView("materials", fileId);
          return { ...page, imageUrl: String(url) };
        }));

        const remotePayload: SessionDataPayload = { ...payload, pages: remotePages };
        const data = {
          session_id: sessionId,
          data_json: JSON.stringify(remotePayload),
          updated_at: new Date(payload.updatedAt).toISOString(),
        };
        try {
          await writeClient.databases.updateDocument(databaseId, collectionId, documentId, data);
        } catch (updateError: any) {
          if (updateError?.code !== 404 && updateError?.type !== "document_not_found") throw updateError;
          await writeClient.databases.createDocument(
            databaseId,
            collectionId,
            documentId,
            data,
            [
              Permission.read(Role.any()),
              Permission.update(Role.any()),
              Permission.delete(Role.any()),
            ],
          );
        }
        remoteImageIdsRef.current.clear();
        remotePages.forEach((page) => {
          const match = payload.pages.find((original) => original.id === page.id);
          if (match && page.imageUrl && !page.imageUrl.startsWith("data:image")) {
            const fileIdMatch = page.imageUrl.match(/\/files\/([^/]+)\/view/);
            if (fileIdMatch) remoteImageIdsRef.current.set(page.id, decodeURIComponent(fileIdMatch[1]));
          }
        });
      } catch (error) {
        console.warn("[Script Capture] Appwrite session sync failed:", error);
      }
    };

    const loadRemote = async () => {
      try {
        const doc = await writeClient.databases.getDocument(databaseId, collectionId, documentId);
        if (disposed || !doc?.data_json) return;
        const data = JSON.parse(doc.data_json) as SessionDataPayload;
        if (data.sessionId === sessionId) applyIncoming(data);
      } catch (error: any) {
        if (error?.code !== 404 && error?.type !== "document_not_found") {
          console.warn("[Script Capture] Could not load Appwrite capture session:", error?.message || error);
        }
      }
    };

    void loadRemote();
    const unsubscribe = writeClient.client.subscribe(
      [`databases.${databaseId}.collections.${collectionId}.documents.${documentId}`],
      (event: any) => {
        if (disposed) return;
        const doc = event?.payload;
        if (!doc?.data_json) return;
        try {
          const data = JSON.parse(doc.data_json) as SessionDataPayload;
          if (data.sessionId === sessionId) applyIncoming(data);
        } catch (error) {
          console.warn("[Script Capture] Invalid Appwrite capture-session payload:", error);
        }
      },
    );
    remoteUnsubscribeRef.current = unsubscribe;
    remoteReadyRef.current = true;

    if (isMobileDevice && sessionFromUrl) {
      setIsMobileConnected(true);
      syncSessionToRemote(capturedPages, "connected");
    }

    return () => {
      disposed = true;
      if (broadcastChannelRef.current) broadcastChannelRef.current.close();
      window.removeEventListener("storage", handleStorageChange);
      remoteReadyRef.current = false;
      remoteUnsubscribeRef.current?.();
      remoteUnsubscribeRef.current = null;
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
    if (!remoteReadyRef.current) return;
    try {
      // Appwrite session documents are the cross-device source of truth.
      const remotePayload: SessionDataPayload = {
        ...payload,
        pages: payload.pages.map((page) => ({ ...page })),
      };
      const data = {
        session_id: sessionId,
        data_json: JSON.stringify(remotePayload),
        updated_at: new Date(payload.updatedAt).toISOString(),
      };
      try {
        await writeClient.databases.updateDocument(
          writeClient.databaseId,
          "examiner_capture_sessions",
          sessionId,
          data,
        );
      } catch (error: any) {
        if (error?.code !== 404 && error?.type !== "document_not_found") throw error;
        await writeClient.databases.createDocument(
          writeClient.databaseId,
          "examiner_capture_sessions",
          sessionId,
          data,
          [Permission.read(Role.any()), Permission.update(Role.any()), Permission.delete(Role.any())],
        );
      }
    } catch (error) {
      console.warn("[Script Capture] Appwrite sync failed:", error);
    }
  };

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
    } catch {}
    try { broadcastChannelRef.current?.postMessage(payload); } catch {}
    void pushRemote(payload);
  };

  // Helper: Extract candidate details from QR string or selection
  const parseQrData = useCallback((qrString: string) => {
    const examMatch = qrString.match(/EXAM:([^|]+)/);
    const candMatch = qrString.match(/CAND:([^|]+)/);
    const indMatch = qrString.match(/IND:([^|]+)/);

    const foundExamId = examMatch ? examMatch[1] : null;
    const foundCandId = candMatch ? candMatch[1] : null;
    const foundIndNum = indMatch ? indMatch[1] : null;

    // Locate exact examination stored in Examiner
    let targetExam = activeExam;
    if (foundExamId) {
      const match = examinations.find((e) => e.id === foundExamId || e.code === foundExamId);
      if (match) {
        targetExam = match;
        setSelectedExamId(match.id);
      }
    }

    if (targetExam) {
      const matchedCand = targetExam.candidates?.find(
        (c) => c.candidateId === foundCandId || c.indexNumber === foundIndNum || c.id === foundCandId
      );

      const targetCandId = foundCandId || matchedCand?.candidateId || "CAND-001";
      const targetIndNum = foundIndNum || matchedCand?.indexNumber || matchedCand?.seatNumber || "IND-001";
      const targetName = matchedCand?.name || `Candidate ${targetIndNum}`;

      setSelectedCandidateId(targetCandId);
      setIndexNumber(targetIndNum);
      setCandidateName(targetName);
      setSessionSubject(targetExam.subject);
      setCaptureMode("qr_paper");
      setIsBookletIdentified(true);
      setBookletStructureInfo({
        totalQuestions: targetExam.questions?.length || 0,
        subject: targetExam.subject,
        examName: targetExam.name,
      });

      setQrReadingStatus(
        `✓ Identified Examiner Booklet: ${targetExam.name} | Candidate: ${targetName} (${targetIndNum}) | ${targetExam.questions?.length || 0} Questions`
      );
      return true;
    }
    return false;
  }, [activeExam, examinations]);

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
      setCaptureMode("qr_paper");
      setIsBookletIdentified(true);
      setBookletStructureInfo({
        totalQuestions: activeExam.questions?.length || 0,
        subject: activeExam.subject,
        examName: activeExam.name,
      });
      setQrReadingStatus(`✓ Identified Examiner Booklet: ${activeExam.name} | Candidate: Kwame Mensah (IND-2026-0047)`);
    }
  };

  // Capture current frame automatically or manually
  const executeCaptureFromSensor = useCallback((dataUrl: string, qrDetected: boolean) => {
    setCapturedPages((prev) => {
      const newPageNum = prev.length + 1;
      const newPageItem: CapturedPageItem = {
        id: `page-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        pageNumber: newPageNum,
        imageUrl: dataUrl,
        qrDetected: qrDetected || (newPageNum === 1 && captureMode === "qr_paper"),
        filterMode: "auto_enhance",
        rotation: 0,
      };
      const updated = [...prev, newPageItem];
      syncSessionToRemote(updated);
      return updated;
    });

    setFeedbackMsg({
      type: "success",
      text: `⚡ Sensor Auto-Captured Page ${capturedPages.length + 1}! Hold position or turn to next page.`,
    });

    // Enter temporary waiting state for page flip
    setIsWaitingForPageFlip(true);
    setSensorCountdown(null);

    // Resume detection after page flip delay (1.8s)
    setTimeout(() => {
      setIsWaitingForPageFlip(false);
    }, 1200);
  }, [capturedPages.length, captureMode]);

  // Real-Time Sensor Processing Loop
  useEffect(() => {
    if (!cameraActive) {
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
      return;
    }

    let isProcessing = false;
    let lastRun = 0;
    const ANALYSIS_W = 480; // analyse a small copy for speed; capture from full-res video
    const READY_HOLD_MS = 650; // page must stay sharp & still this long before auto-capture

    const signatureOf = (img: ImageData) => {
      // 16x16 luminance grid used to tell whether the page has changed since last capture
      const sig = new Float32Array(256);
      const { width, height, data } = img;
      for (let gy = 0; gy < 16; gy++) {
        for (let gx = 0; gx < 16; gx++) {
          const x = Math.floor(((gx + 0.5) / 16) * width);
          const y = Math.floor(((gy + 0.5) / 16) * height);
          const i = (y * width + x) * 4;
          sig[gy * 16 + gx] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
      }
      return sig;
    };
    const sigDiff = (a: Float32Array, b: Float32Array) => {
      let s = 0;
      for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]);
      return s / a.length;
    };

    const processSensorFrame = (ts: number) => {
      animationFrameIdRef.current = requestAnimationFrame(processSensorFrame);
      if (ts - lastRun < 110) return; // ~9 fps analysis keeps preview smooth
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const overlayCanvas = overlayCanvasRef.current;
      if (!video || video.readyState < 2 || !canvas || !overlayCanvas || isProcessing) return;
      lastRun = ts;
      isProcessing = true;
      try {
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;
        const w = ANALYSIS_W;
        const h = Math.round((vh / vw) * ANALYSIS_W);

        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
        if (overlayCanvas.width !== w || overlayCanvas.height !== h) { overlayCanvas.width = w; overlayCanvas.height = h; }

        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        const overlayCtx = overlayCanvas.getContext("2d");
        if (!ctx || !overlayCtx) return;
        ctx.drawImage(video, 0, 0, w, h);

        const { docResult, qrResult } = analyzeDocumentFrame(ctx, w, h, previousFrameDataRef.current);
        setSensorStatus(docResult);
        setDetectedQrData(qrResult);

        let frame: ImageData | null = null;
        try { frame = ctx.getImageData(0, 0, w, h); previousFrameDataRef.current = frame; } catch {}

        if (qrResult.found && qrResult.data) parseQrData(qrResult.data);

        // Overlay
        overlayCtx.clearRect(0, 0, w, h);
        const good = docResult.hasDocument && docResult.isFocused && docResult.isStable && docResult.isGoodLighting;
        if (docResult.hasDocument && docResult.boundingBox) {
          const bb = docResult.boundingBox;
          overlayCtx.fillStyle = good ? "rgba(16,185,129,0.14)" : "rgba(245,158,11,0.10)";
          overlayCtx.fillRect(bb.x, bb.y, bb.width, bb.height);
          overlayCtx.strokeStyle = good ? "#10B981" : "#F59E0B";
          overlayCtx.lineWidth = 2.5;
          overlayCtx.strokeRect(bb.x, bb.y, bb.width, bb.height);
        }
        if (qrResult.found && qrResult.location) {
          const loc = qrResult.location;
          overlayCtx.strokeStyle = "#A78BFA";
          overlayCtx.lineWidth = 3;
          overlayCtx.beginPath();
          overlayCtx.moveTo(loc.topLeftCorner.x, loc.topLeftCorner.y);
          overlayCtx.lineTo(loc.topRightCorner.x, loc.topRightCorner.y);
          overlayCtx.lineTo(loc.bottomRightCorner.x, loc.bottomRightCorner.y);
          overlayCtx.lineTo(loc.bottomLeftCorner.x, loc.bottomLeftCorner.y);
          overlayCtx.closePath();
          overlayCtx.stroke();
        }

        // Auto-capture: sharp, still, well-lit, centred, and a NEW page (not the one just captured)
        const sig = frame ? signatureOf(frame) : null;
        const isNewPage = !lastCaptureSigRef.current || !sig || sigDiff(sig, lastCaptureSigRef.current) > 14;
        const isCaptureReady =
          autoCaptureEnabled && good && docResult.isCentered && isNewPage && !isWaitingForPageFlip && !currentWorkingImage;

        if (isCaptureReady) {
          if (!readySinceRef.current) { readySinceRef.current = ts; setSensorCountdown(1); }
          else if (ts - readySinceRef.current >= READY_HOLD_MS) {
            readySinceRef.current = null;
            // Full-resolution grab straight from the camera for marking accuracy
            const full = document.createElement("canvas");
            const maxSide = 2200;
            const scale = Math.min(1, maxSide / Math.max(vw, vh));
            full.width = Math.round(vw * scale);
            full.height = Math.round(vh * scale);
            const fctx = full.getContext("2d");
            if (fctx) {
              fctx.imageSmoothingQuality = "high";
              fctx.drawImage(video, 0, 0, full.width, full.height);
              lastCaptureSigRef.current = sig;
              setCaptureFlash(true);
              setTimeout(() => setCaptureFlash(false), 220);
              try { navigator.vibrate?.(60); } catch {}
              executeCaptureFromSensor(full.toDataURL("image/jpeg", 0.92), qrResult.found);
            }
          }
        } else if (readySinceRef.current) {
          readySinceRef.current = null;
          setSensorCountdown(null);
        }
      } finally {
        isProcessing = false;
      }
    };

    animationFrameIdRef.current = requestAnimationFrame(processSensorFrame);

    return () => {
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);
      readySinceRef.current = null;
    };
  }, [cameraActive, autoCaptureEnabled, isWaitingForPageFlip, currentWorkingImage, parseQrData, executeCaptureFromSensor]);

  // Camera Devices Enumeration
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
      const size = { width: { ideal: 2560 }, height: { ideal: 1440 } };
      const constraints: MediaStreamConstraints = {
        audio: false,
        video: deviceId
          ? { deviceId: { exact: deviceId }, ...size }
          : { facingMode: { ideal: "environment" }, ...size },
      };
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
      }
      streamRef.current = stream;
      // Ask for continuous autofocus/exposure where the phone supports it (sharper script text)
      try {
        const track = stream.getVideoTracks()[0];
        const caps: any = track.getCapabilities?.() || {};
        const adv: any = {};
        if (caps.focusMode?.includes?.("continuous")) adv.focusMode = "continuous";
        if (caps.exposureMode?.includes?.("continuous")) adv.exposureMode = "continuous";
        if (caps.whiteBalanceMode?.includes?.("continuous")) adv.whiteBalanceMode = "continuous";
        if (Object.keys(adv).length) await track.applyConstraints({ advanced: [adv] } as any);
      } catch {}
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play().catch(() => {});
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

  useEffect(() => {
    if (isMobileDevice) {
      void startCamera(selectedDeviceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobileDevice]);

  useEffect(() => {
    return () => stopCamera();
  }, []);

  // Capture frame manually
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

        if (capturedPages.length === 0 && captureMode === "qr_paper" && !candidateName) {
          handleIdentifyCandidateFromQr();
        }

        setCurrentWorkingImage(dataUrl);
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

    Array.from(files).forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const dataUrl = evt.target?.result as string;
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
        scannedBy: currentExaminer?.name || "Script Capture Sensor",
      });

      setFeedbackMsg({
        type: "success",
        text: `✅ ONE complete ${capturedPages.length}-page script for ${candidateName || indexNumber || candIdToUse} successfully saved and connected to Marking!`,
      });

      syncSessionToRemote(capturedPages, "completed");

      setTimeout(() => {
        setCapturedPages([]);
        setCurrentWorkingImage(null);
        setSelectedPageIndex(null);
        setQrReadingStatus(null);
        setSelectedCandidateId("");
        setCandidateName("");
        setIndexNumber("");
        setIsBookletIdentified(false);
        setBookletStructureInfo(null);
        try {
          if (typeof localStorage !== "undefined") {
            localStorage.removeItem("adesua_active_script_capture_session_id");
          }
        } catch {}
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

  // ========================================================================
  // PHONE SESSION (opened from the pairing QR): full-screen scanner only
  // ========================================================================
  if (isPhoneSession) {
    const s = sensorStatus;
    const ready = !!s && s.hasDocument && s.isFocused && s.isStable && s.isGoodLighting && s.isCentered;
    const frameTone = isWaitingForPageFlip
      ? "border-violet-400"
      : sensorCountdown !== null || ready
      ? "border-emerald-400"
      : s?.hasDocument
      ? "border-amber-400"
      : "border-white/80";
    const statusText = isWaitingForPageFlip
      ? `Page ${capturedPages.length} captured — turn to the next page`
      : sensorCountdown !== null
      ? "Hold still… capturing"
      : s?.statusMessage || "Point the camera at the script page";

    const finishOnPhone = () => {
      if (capturedPages.length === 0) return;
      syncSessionToRemote(capturedPages, "completed");
      setFeedbackMsg({ type: "success", text: `${capturedPages.length} page(s) sent to the computer.` });
      lastCaptureSigRef.current = null;
      setTimeout(() => setCapturedPages([]), 600);
    };

    const removePage = (id: string) => {
      setCapturedPages((prev) => {
        const updated = prev.filter((p) => p.id !== id).map((p, i) => ({ ...p, pageNumber: i + 1 }));
        syncSessionToRemote(updated);
        return updated;
      });
      lastCaptureSigRef.current = null;
    };

    return (
      <div className="fixed inset-0 z-[100] bg-black text-white overflow-hidden select-none" style={{ height: "100dvh" }}>
        <canvas ref={canvasRef} className="hidden" />
        <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-cover" />
        <canvas ref={overlayCanvasRef} className="absolute inset-0 h-full w-full object-cover pointer-events-none" />

        {/* Dimmed surround with clear scan window, like a QR camera */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div
            className={`relative w-[86vw] max-w-[640px] aspect-[1/1.414] max-h-[68dvh] rounded-2xl transition-colors duration-200`}
            style={{ boxShadow: "0 0 0 200vmax rgba(0,0,0,0.45)" }}
          >
            {(["top-0 left-0 border-t-4 border-l-4 rounded-tl-2xl", "top-0 right-0 border-t-4 border-r-4 rounded-tr-2xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-2xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-2xl"] as const).map((c) => (
              <span key={c} className={`absolute h-10 w-10 ${c} ${frameTone} transition-colors`} />
            ))}
            {cameraActive && !isWaitingForPageFlip && (
              <span className="absolute left-3 right-3 h-0.5 bg-emerald-400/80 shadow-[0_0_12px_2px_rgba(52,211,153,0.7)] animate-[scanline_2.2s_ease-in-out_infinite]" />
            )}
          </div>
        </div>

        {captureFlash && <div className="absolute inset-0 bg-white/80 pointer-events-none" />}

        {/* Top bar */}
        <div className="absolute top-0 inset-x-0 p-4 pt-[max(1rem,env(safe-area-inset-top))] flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent">
          <div className="min-w-0">
            <p className="text-sm font-bold truncate">Script Capture</p>
            <p className="text-[11px] text-white/70 truncate">
              {candidateName || indexNumber ? `${candidateName || ""} ${indexNumber ? `· ${indexNumber}` : ""}` : sessionSubject || activeExam?.name || "Connected to computer"}
            </p>
          </div>
          <span className="rounded-full bg-white/15 backdrop-blur px-3 py-1 text-xs font-bold">
            {capturedPages.length} page{capturedPages.length === 1 ? "" : "s"}
          </span>
        </div>

        {/* Status pill */}
        <div className="absolute inset-x-0 bottom-36 flex justify-center px-4 pointer-events-none">
          <span className={`rounded-full px-4 py-2 text-xs font-semibold backdrop-blur ${ready || sensorCountdown !== null ? "bg-emerald-600/90" : isWaitingForPageFlip ? "bg-violet-600/90" : "bg-black/60"}`}>
            {statusText}
          </span>
        </div>

        {/* Bottom: thumbnails + actions */}
        <div className="absolute bottom-0 inset-x-0 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-black/80 to-transparent space-y-3">
          {capturedPages.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {capturedPages.map((p) => (
                <button key={p.id} onClick={() => removePage(p.id)} className="relative shrink-0 h-14 w-10 rounded-md overflow-hidden border border-white/40" aria-label={`Remove page ${p.pageNumber}`}>
                  <img src={p.imageUrl} alt={`Page ${p.pageNumber}`} className="h-full w-full object-cover" />
                  <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[9px] font-bold">{p.pageNumber}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setAutoCaptureEnabled((v) => !v)}
              className={`h-11 rounded-full px-4 text-xs font-bold ${autoCaptureEnabled ? "bg-emerald-600" : "bg-white/20"}`}
            >
              Auto {autoCaptureEnabled ? "ON" : "OFF"}
            </button>
            {!autoCaptureEnabled && cameraActive && (
              <button
                onClick={() => {
                  const v = videoRef.current;
                  if (!v) return;
                  const c = document.createElement("canvas");
                  c.width = v.videoWidth; c.height = v.videoHeight;
                  c.getContext("2d")?.drawImage(v, 0, 0);
                  executeCaptureFromSensor(c.toDataURL("image/jpeg", 0.92), false);
                }}
                aria-label="Capture page"
                className="h-16 w-16 rounded-full border-4 border-white bg-white/30"
              />
            )}
            <button
              onClick={finishOnPhone}
              disabled={capturedPages.length === 0}
              className="h-11 rounded-full px-5 text-xs font-bold bg-white text-black disabled:opacity-40"
            >
              Done
            </button>
          </div>
        </div>

        {!cameraActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-8 text-center bg-black/80">
            <Camera className="h-10 w-10" />
            <p className="text-sm">{cameraError || "Starting camera…"}</p>
            <button onClick={() => startCamera(selectedDeviceId)} className="rounded-full bg-white text-black px-5 py-2 text-sm font-bold">
              Allow camera
            </button>
          </div>
        )}

        {feedbackMsg?.type === "success" && feedbackMsg.text.includes("sent") && (
          <div className="absolute top-20 inset-x-4 rounded-xl bg-emerald-600 p-3 text-center text-sm font-semibold">{feedbackMsg.text}</div>
        )}
        <style>{`@keyframes scanline{0%,100%{top:8%}50%{top:90%}}`}</style>
      </div>
    );
  }

  return (
    <ExaminerLayout
      title="Script Capture Sensor"
      subtitle="Real-time document detection sensor with intelligent Examiner QR booklet recognition and automatic multi-page tracking."
    >
      <div className="max-w-4xl mx-auto space-y-5 text-left">
        <canvas ref={canvasRef} className="hidden" />

        {/* Top Header Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
            <div>
              <span className="text-[10px] font-extrabold text-[#5B3E96] uppercase tracking-wider flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-emerald-600" /> Real-Time Intelligent Capture Sensor
              </span>
              <h2 className="font-serif text-lg font-bold text-slate-900">
                {isMobileDevice ? "Mobile Document Sensor Viewfinder" : "Examiner Script Capture Workspace"}
              </h2>
            </div>

            {/* Sensor Auto-Capture Toggle & Device Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant={autoCaptureEnabled ? "default" : "outline"}
                className={`h-8 text-xs font-bold gap-1.5 ${
                  autoCaptureEnabled ? "bg-emerald-600 hover:bg-emerald-700 text-white" : "text-slate-600"
                }`}
                onClick={() => setAutoCaptureEnabled(!autoCaptureEnabled)}
              >
                <Zap className="h-3.5 w-3.5" />
                Auto-Sensor: {autoCaptureEnabled ? "ON" : "OFF"}
              </Button>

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
                {isMobileDevice ? "Desktop Mode" : "Mobile Mode"}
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

          {/* Paper Type Toggle & QR Status Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700">Script Mode:</span>
              <div className="flex rounded-xl bg-slate-100 p-1 border">
                <button
                  type="button"
                  onClick={() => setCaptureMode("qr_paper")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    captureMode === "qr_paper" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <QrCode className="h-3.5 w-3.5 inline mr-1" /> QR Examiner Booklet
                </button>
                <button
                  type="button"
                  onClick={() => setCaptureMode("exercise_book")}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    captureMode === "exercise_book" ? "bg-[#5B3E96] text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5 inline mr-1" /> Non-QR Document
                </button>
              </div>
            </div>

            {isBookletIdentified && bookletStructureInfo && (
              <Badge className="bg-purple-100 text-[#5B3E96] border border-purple-300 text-xs font-bold px-3 py-1 gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                Examiner Structure: {bookletStructureInfo.totalQuestions} Questions Known
              </Badge>
            )}

            {captureMode === "qr_paper" && !isBookletIdentified && (
              <Button
                size="sm"
                variant="outline"
                className="h-8 text-xs font-bold text-[#5B3E96] border-purple-300 hover:bg-purple-100"
                onClick={handleIdentifyCandidateFromQr}
              >
                Simulate QR Booklet Read
              </Button>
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
        {/* LIVE CAMERA & COMPUTER VISION SENSOR VIEWFINDER */}
        {/* ========================================================================= */}
        {(isMobileDevice || activeTab === "usb_camera") && (
          <div className="bg-slate-950 rounded-3xl border border-slate-800 p-4 shadow-xl text-white space-y-3">
            <div className="flex flex-wrap items-center justify-between text-xs text-slate-300 font-bold border-b border-slate-800 pb-2 gap-2">
              <span className="flex items-center gap-2">
                <Camera className="h-4 w-4 text-emerald-400" /> Real-time Sensor Camera Feed
              </span>

              {/* Real-time Sensor Metric Chips */}
              {sensorStatus && cameraActive && (
                <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono">
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                    sensorStatus.isFocused ? "bg-emerald-950 text-emerald-300 border-emerald-700" : "bg-amber-950 text-amber-300 border-amber-700"
                  }`}>
                    <Focus className="h-3 w-3" /> Focus: {sensorStatus.focusScore}%
                  </span>
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                    sensorStatus.isGoodLighting ? "bg-emerald-950 text-emerald-300 border-emerald-700" : "bg-rose-950 text-rose-300 border-rose-700"
                  }`}>
                    <Sun className="h-3 w-3" /> Lux: {sensorStatus.brightness}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                    sensorStatus.isStable ? "bg-emerald-950 text-emerald-300 border-emerald-700" : "bg-amber-950 text-amber-300 border-amber-700"
                  }`}>
                    <Activity className="h-3 w-3" /> {sensorStatus.isStable ? "Stable" : "Motion"}
                  </span>
                </div>
              )}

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

            {/* Viewfinder Frame with Visual Detection Overlay */}
            <div className="relative min-h-[300px] bg-black rounded-2xl overflow-hidden flex flex-col items-center justify-center border border-slate-800 p-2">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className={cameraActive && !currentWorkingImage ? "w-full max-h-[340px] object-cover rounded-xl" : "hidden"}
              />

              {/* Real-time Document Bounds Overlay Canvas */}
              <canvas
                ref={overlayCanvasRef}
                className={cameraActive && !currentWorkingImage ? "absolute inset-0 w-full h-full pointer-events-none z-10" : "hidden"}
              />

              {/* Dynamic Live Sensor Guidance Banner */}
              {cameraActive && !currentWorkingImage && sensorStatus && (
                <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between bg-slate-950/85 backdrop-blur-md px-4 py-2.5 rounded-2xl border border-slate-700 text-xs shadow-lg">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      sensorStatus.hasDocument && sensorStatus.isFocused && sensorStatus.isStable ? "bg-emerald-400 animate-pulse" : "bg-amber-400"
                    }`} />
                    <span className="font-semibold text-slate-100">{sensorStatus.statusMessage}</span>
                  </div>

                  {isWaitingForPageFlip ? (
                    <Badge className="bg-purple-900 text-purple-200 border-purple-500 text-[10px] animate-pulse">
                      Flip to Next Page...
                    </Badge>
                  ) : sensorCountdown !== null ? (
                    <Badge className="bg-emerald-600 text-white font-bold text-[10px] animate-bounce">
                      Auto-Capturing...
                    </Badge>
                  ) : (
                    <span className="text-[10px] text-slate-400 font-mono">
                      Quality: {sensorStatus.overallQuality}%
                    </span>
                  )}
                </div>
              )}

              {/* Working Image Retake Preview Mode */}
              {currentWorkingImage ? (
                <div className="w-full flex flex-col items-center space-y-3 z-30">
                  <div className="relative max-h-[320px] overflow-hidden flex items-center justify-center rounded-xl bg-slate-900 border border-slate-700 w-full p-2">
                    <img
                      src={currentWorkingImage}
                      alt="Captured Frame"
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
                      {selectedPageIndex !== null ? `Retaking Page ${selectedPageIndex + 1}` : `Page ${capturedPages.length + 1} Review`}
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
                        <RotateCw className="h-3 w-3 mr-1" /> Rotate
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 text-[11px] font-bold px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
                        onClick={processAndAddCurrentPage}
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Save Page Frame
                      </Button>
                    </div>
                  </div>
                </div>
              ) : !cameraActive ? (
                <div className="text-center p-8 space-y-3 text-slate-400">
                  <Camera className="h-12 w-12 mx-auto text-purple-400 opacity-80" />
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-slate-200">Real-Time Sensor Ready</p>
                    <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                      Start sensor camera feed to automatically track document boundaries and capture pages.
                    </p>
                  </div>
                  <Button
                    onClick={() => startCamera(selectedDeviceId)}
                    className="bg-[#5B3E96] hover:bg-[#422D70] text-white text-xs font-bold gap-1.5 rounded-xl px-5 h-9"
                  >
                    <Video className="h-4 w-4" /> Start Sensor Camera Feed
                  </Button>
                </div>
              ) : null}
            </div>

            {/* Manual Shutter Override & Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {cameraActive && !currentWorkingImage && (
                  <Button
                    onClick={handleCapturePageFrame}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 rounded-xl h-10 px-5 shadow-lg"
                  >
                    <Camera className="h-4 w-4" /> Capture Manual Snapshot
                  </Button>
                )}

                <label className="cursor-pointer">
                  <input type="file" accept="image/*,.pdf" multiple onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 transition-colors">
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

        {/* DESKTOP WORKSPACE PAIRING TAB & FILE UPLOAD OPTIONS */}
        {!isMobileDevice && (
          <div className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-6 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
              <div className="space-y-0.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Desktop Connection Options
                </span>
                <h3 className="font-serif font-bold text-base text-slate-900">
                  Script Capture Methods
                </h3>
              </div>

              <div className="flex rounded-2xl bg-slate-100 p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab("qr_pairing")}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "qr_pairing" ? "bg-[#5B3E96] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <QrCode className="h-4 w-4" /> QR Mobile Sensor Pairing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("usb_camera");
                    startCamera(selectedDeviceId);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "usb_camera" ? "bg-[#5B3E96] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Usb className="h-4 w-4" /> USB / External Sensor
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("file_upload");
                    stopCamera();
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                    activeTab === "file_upload" ? "bg-[#5B3E96] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <Upload className="h-4 w-4" /> File Upload
                </button>
              </div>
            </div>

            {activeTab === "qr_pairing" && (
              <div className="grid gap-6 md:grid-cols-2 items-center bg-slate-50 p-6 rounded-3xl border border-slate-200">
                <div className="flex flex-col items-center text-center space-y-3 bg-white p-6 rounded-2xl border border-purple-100 shadow-sm">
                  <span className="text-xs font-extrabold text-[#5B3E96] uppercase tracking-wider flex items-center gap-1">
                    <Smartphone className="h-4 w-4 text-[#5B3E96]" /> Scan to Pair Mobile Camera Sensor
                  </span>

                  <div
                    className="p-3 bg-white rounded-2xl shadow-md border-2 border-purple-200"
                    dangerouslySetInnerHTML={{ __html: pairingQrSvg }}
                  />

                  <div className="space-y-1 max-w-xs">
                    <p className="text-xs font-bold text-slate-800">
                      Temporary Sensor Pairing QR Code
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Scan this code with any smartphone or tablet to use its camera as a live real-time capture sensor.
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
                      onClick={() => window.open(mobileSessionUrl, "_blank")}
                      title="Open mobile session in new tab"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <span className="text-xs font-bold text-slate-800">Sensor Session Status</span>
                      <Badge
                        className={`font-bold text-[10px] ${
                          isMobileConnected ? "bg-emerald-600 text-white" : "bg-amber-100 text-amber-900 border-amber-300"
                        }`}
                      >
                        {isMobileConnected ? "Mobile Sensor Connected" : "Waiting for Pairing..."}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${isMobileConnected ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>1. Scan QR code on mobile camera</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${isMobileConnected ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>2. Real-time vision sensor activates automatically</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className={`h-4 w-4 ${capturedPages.length > 0 ? "text-emerald-600" : "text-slate-300"}`} />
                        <span>3. Captured pages stream live onto desktop screen</span>
                      </div>
                    </div>

                    {isMobileConnected && (
                      <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 font-medium space-y-1">
                        <p className="font-bold flex items-center gap-1.5 text-emerald-900">
                          <Smartphone className="h-3.5 w-3.5" /> Sensor Device: {mobileDeviceInfo || "Mobile Camera Sensor"}
                        </p>
                        <p className="text-[11px] text-emerald-800">
                          Captured pages stream in real time and link to active examination.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "file_upload" && (
              <div className="p-8 border-2 border-dashed border-slate-300 rounded-3xl text-center space-y-4 bg-slate-50">
                <Upload className="h-12 w-12 mx-auto text-[#5B3E96]" />
                <div className="space-y-1">
                  <p className="font-bold text-sm text-slate-900">
                    Upload Scanned or Photographed Script Files
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    Select PDF document or image files. All pages will be linked to the identified candidate examination script.
                  </p>
                </div>

                <label className="inline-block cursor-pointer">
                  <input type="file" accept="image/*,.pdf" multiple onChange={handleFileUpload} className="hidden" />
                  <span className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#5B3E96] hover:bg-[#422D70] text-white font-bold text-xs shadow-sm transition-all">
                    <Upload className="h-4 w-4" /> Browse & Select Files
                  </span>
                </label>
              </div>
            )}
          </div>
        )}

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
                Point camera sensor at page 1. Sensor detects boundaries and auto-captures pages in sequence.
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
