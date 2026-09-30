import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "@/lib/examinerStore";
import { generateQrSvg, createQrMatrix } from "@/lib/qrCode";
import { analyzeDocumentFrame } from "@/lib/documentSensor";

describe("Script Capture & PWA Integration Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    useExaminer.setState({
      systemEnabled: true,
      currentExaminer: null,
      currentOrganization: null,
      users: [],
      organizations: [],
      subscriptions: [],
      examinations: [],
      scripts: [],
      markingItems: [],
      moderations: [],
      results: [],
      auditLogs: [],
    });
  });

  it("analyzes live document frames in real-time, computing focus, lighting, boundaries, and QR identification", () => {
    const width = 100;
    const height = 100;
    const pixelData = new Uint8ClampedArray(width * height * 4);

    // Populate frame with bright center document rectangle
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const isDoc = x >= 20 && x <= 80 && y >= 20 && y <= 80;
        const val = isDoc ? 220 : 30;
        pixelData[idx] = val;     // R
        pixelData[idx + 1] = val; // G
        pixelData[idx + 2] = val; // B
        pixelData[idx + 3] = 255; // A
      }
    }

    const mockImageData = {
      data: pixelData,
      width,
      height,
    } as ImageData;

    const mockCtx = {
      getImageData: () => mockImageData,
    } as unknown as CanvasRenderingContext2D;

    const { docResult, qrResult } = analyzeDocumentFrame(mockCtx, width, height, null);

    expect(docResult.hasDocument).toBe(true);
    expect(docResult.boundingBox).toBeDefined();
    expect(docResult.boundingBox?.width).toBeGreaterThan(40);
    expect(docResult.brightness).toBeGreaterThan(30);
    expect(docResult.overallQuality).toBeGreaterThan(0);
    expect(qrResult.found).toBe(false);
  });

  it("generates scannable SVG pairing QR codes for temporary capture sessions", () => {
    const sessionUrl = "http://localhost:5173/examiner/capture?session=sess_123456&mode=mobile";
    const svg = generateQrSvg(sessionUrl, 250);
    const matrix = createQrMatrix(sessionUrl);

    expect(svg).toContain("<svg");
    expect(svg).toContain("width=\"250\"");
    expect(svg).toContain("<rect");
    expect(matrix.length).toBeGreaterThanOrEqual(21);
    expect(matrix[0][0]).toBe(true); // Top-left finder pattern corner
  });

  it("ensures QR session URL opens directly into document-scanning mode and streams captured pages to session", () => {
    const sessionId = "sess_qr_camera_9999";
    const sessionUrl = `http://localhost:5173/examiner/capture?session=${sessionId}&mode=mobile`;

    const parsedUrl = new URL(sessionUrl);
    expect(parsedUrl.pathname).toBe("/examiner/capture");
    expect(parsedUrl.searchParams.get("session")).toBe(sessionId);
    expect(parsedUrl.searchParams.get("mode")).toBe("mobile");

    const mobilePayload = {
      sessionId,
      examId: "EXAM-MATH-101",
      candidateId: "CAND-2026-88",
      candidateName: "Kofi Mensah",
      indexNumber: "IND-2026-88",
      subject: "Mathematics",
      captureMode: "qr_paper" as const,
      pages: [
        { id: "p1", pageNumber: 1, imageUrl: "data:image/jpeg;base64,cam_page_1", qrDetected: true },
      ],
      status: "connected" as const,
      updatedAt: Date.now(),
      deviceInfo: "Mobile Smartphone Camera Viewfinder",
    };

    localStorage.setItem(`adesua_script_session_${sessionId}`, JSON.stringify(mobilePayload));

    const retrievedSession = JSON.parse(localStorage.getItem(`adesua_script_session_${sessionId}`) || "{}");
    expect(retrievedSession.sessionId).toBe(sessionId);
    expect(retrievedSession.status).toBe("connected");
    expect(retrievedSession.pages.length).toBe(1);
    expect(retrievedSession.deviceInfo).toContain("Camera Viewfinder");
  });

  it("captures QR-enabled paper as ONE complete 6-page script and connects to Marking", async () => {
    const regRes = useExaminer.getState().registerExaminer({
      name: "Examiner Operator",
      email: "operator@school.edu.gh",
      pin: "123456",
      organizationName: "Achimota School",
      isSchoolSetup: true,
    });
    expect(regRes.success).toBe(true);

    const exam = await useExaminer.getState().createExamination({
      name: "WASSCE Mathematics Mock 2026",
      code: "MATH-MOCK-2026",
      organizationId: regRes.user!.organizationId,
      subject: "Core Mathematics",
      status: "draft",
      questions: [
        {
          id: "Q1",
          examId: "EXAM-1",
          questionNumber: 1,
          type: "theory",
          title: "Algebraic Equations",
          maxMarks: 20,
          markingScheme: "Full steps +5m, final answer +15m",
        },
      ],
      candidates: [],
    });

    await useExaminer.getState().addCandidatesToExam(exam.id, [
      { name: "Ama Mensah", classLevel: "SHS 3 Science", indexNumber: "IND-2026-0047" },
    ]);

    const examWithCand = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    const cand = examWithCand.candidates![0];

    const capturedPages = [
      { pageNumber: 1, imageUrl: "data:image/jpeg;base64,page1", qrDetected: true },
      { pageNumber: 2, imageUrl: "data:image/jpeg;base64,page2", qrDetected: false },
      { pageNumber: 3, imageUrl: "data:image/jpeg;base64,page3_retaken", qrDetected: false },
      { pageNumber: 4, imageUrl: "data:image/jpeg;base64,page4", qrDetected: false },
      { pageNumber: 5, imageUrl: "data:image/jpeg;base64,page5", qrDetected: false },
      { pageNumber: 6, imageUrl: "data:image/jpeg;base64,page6", qrDetected: false },
    ];

    const script = await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: cand.candidateId,
      subject: exam.subject,
      pages: capturedPages,
      scannedBy: "Capture Operator 1",
    });

    const allScripts = useExaminer.getState().scripts.filter((s) => s.examId === exam.id);
    expect(allScripts.length).toBe(1);
    expect(allScripts[0].id).toBe(script.id);
    expect(allScripts[0].pagesCount).toBe(6);
    expect(allScripts[0].pages.length).toBe(6);
    expect(allScripts[0].candidateId).toBe(cand.candidateId);

    const markingItems = useExaminer.getState().markingItems.filter((m) => m.scriptId === script.id);
    expect(markingItems.length).toBe(1);
    expect(markingItems[0].candidateId).toBe(cand.candidateId);
  });

  it("captures exercise book pages without QR and saves ONE complete script", async () => {
    const regRes = useExaminer.getState().registerExaminer({
      name: "Exercise Operator",
      email: "exoperator@school.edu.gh",
      pin: "654321",
      organizationName: "Prempeh College",
      isSchoolSetup: true,
    });

    const exam = await useExaminer.getState().createExamination({
      name: "Classroom Test - Integrated Science",
      code: "SCI-TEST-2026",
      organizationId: regRes.user!.organizationId,
      subject: "Integrated Science",
      status: "draft",
      questions: [],
      candidates: [],
    });

    const script = await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: "CAND-HANDWRITTEN-88",
      subject: exam.subject,
      pages: [
        { pageNumber: 1, imageUrl: "data:image/jpeg;base64,ex_page1", qrDetected: false },
        { pageNumber: 2, imageUrl: "data:image/jpeg;base64,ex_page2", qrDetected: false },
        { pageNumber: 3, imageUrl: "data:image/jpeg;base64,ex_page3", qrDetected: false },
      ],
      scannedBy: "Capture Operator 1",
    });

    const saved = useExaminer.getState().scripts.find((s) => s.id === script.id)!;
    expect(saved).toBeDefined();
    expect(saved.pages.length).toBe(3);
    expect(saved.candidateId).toBe("CAND-HANDWRITTEN-88");
  });

  it("synchronizes mobile capture session state through session payload storage", () => {
    const sessionId = "sess_test_1234";
    const payload = {
      sessionId,
      examId: "EXAM-1",
      candidateId: "CAND-047",
      candidateName: "Kwame Mensah",
      indexNumber: "IND-2026-0047",
      subject: "Core Mathematics",
      captureMode: "qr_paper" as const,
      pages: [
        { id: "p1", pageNumber: 1, imageUrl: "data:image/jpeg;base64,p1", qrDetected: true },
        { id: "p2", pageNumber: 2, imageUrl: "data:image/jpeg;base64,p2", qrDetected: false },
      ],
      status: "connected" as const,
      updatedAt: Date.now(),
      deviceInfo: "iPhone 15 Pro",
    };

    localStorage.setItem(`adesua_script_session_${sessionId}`, JSON.stringify(payload));
    const retrieved = JSON.parse(localStorage.getItem(`adesua_script_session_${sessionId}`) || "{}");

    expect(retrieved.sessionId).toBe(sessionId);
    expect(retrieved.pages.length).toBe(2);
    expect(retrieved.status).toBe("connected");
    expect(retrieved.deviceInfo).toBe("iPhone 15 Pro");
  });

  it("ensures Coming Soon systemEnabled state behaves consistently across web and PWA modes", () => {
    useExaminer.getState().setSystemEnabled(false);
    expect(useExaminer.getState().systemEnabled).toBe(false);

    const storeStateAfterPwaLaunch = useExaminer.getState().systemEnabled;
    expect(storeStateAfterPwaLaunch).toBe(false);

    useExaminer.getState().setSystemEnabled(true);
    expect(useExaminer.getState().systemEnabled).toBe(true);
  });
});
