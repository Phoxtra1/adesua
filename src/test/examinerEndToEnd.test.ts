import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "@/lib/examinerStore";

describe("Adesua Examiner End-to-End Workflow Test", () => {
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

  it("executes complete lifecycle: Set Questions -> Create Exam -> Paper Customization & QR -> Multi-Page Script Capture -> Objective & Theory Marking -> Moderation -> Release -> Delivery -> Script View", async () => {
    // 1. REGISTER SCHOOL & CHIEF EXAMINER
    const regRes = useExaminer.getState().registerExaminer({
      name: "Mr. Kwesi Appiah",
      email: "kwesi.appiah@aDISADEL.edu.gh",
      pin: "888999",
      organizationName: "Adisadel College",
      isSchoolSetup: true,
    });
    expect(regRes.success).toBe(true);
    const chiefUser = regRes.user!;

    const loginRes = useExaminer.getState().loginExaminer(chiefUser.examinerId, "888999");
    expect(loginRes.success).toBe(true);

    // 2. CREATE EXAMINATION
    const exam = await useExaminer.getState().createExamination({
      name: "Adisadel SHS 3 Final Mock",
      code: "ADIS-MOCK-2026",
      organizationId: chiefUser.organizationId,
      academicYear: "2025/2026",
      termSemester: "Term 2",
      levelClass: "SHS 3 Science",
      subject: "Elective Mathematics",
      examType: "mock",
      status: "draft",
      questions: [],
      candidates: [],
    });
    expect(exam.id).toBeDefined();

    // 3. SET QUESTIONS (OBJECTIVE & THEORY)
    // Add Objective Question
    await useExaminer.getState().addQuestionsToExam(exam.id, [
      {
        type: "objective",
        title: "What is the derivative of f(x) = x^2 + 3x?",
        maxMarks: 5,
        markingScheme: "Correct Option: B",
        options: [
          { key: "A", text: "2x" },
          { key: "B", text: "2x + 3" },
          { key: "C", text: "x + 3" },
          { key: "D", text: "3x" },
        ],
        correctOption: "B",
        sectionInstructions: "Answer all objective questions.",
      },
    ]);

    // Add Theory Question with Sub-Questions
    await useExaminer.getState().addQuestionsToExam(exam.id, [
      {
        type: "theory",
        title: "Calculus Limits & Integration",
        maxMarks: 15,
        markingScheme: "Step 1: Integration expansion (+5m). Step 2: Boundary limits (+5m). Step 3: Final value (+5m).",
        rubrics: ["Integration expansion (+5m)", "Boundary limits (+5m)", "Final value (+5m)"],
        subQuestions: [
          { id: "SUB-1", label: "(a)", text: "Find integral of 2x dx", maxMarks: 5 },
          { id: "SUB-2", label: "(b)", text: "Evaluate integral from 0 to 3", maxMarks: 10 },
        ],
        sectionInstructions: "Show all working in answer spaces provided.",
      },
    ]);

    const examWithQuestions = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    expect(examWithQuestions.questions.length).toBe(2);
    expect(examWithQuestions.totalMarks).toBe(20);
    expect(examWithQuestions.objectiveMarks).toBe(5);
    expect(examWithQuestions.theoryMarks).toBe(15);

    // 4. CUSTOMIZE PAPER & REGISTER CANDIDATE WITH INDEX NUMBER
    await useExaminer.getState().updateExaminationPaperConfig(exam.id, {
      schoolName: "Adisadel College, Cape Coast",
      examTitle: "SHS 3 Mock Examination",
      includeCoverPage: true,
      instructions: ["Answer all questions.", "Write Index Number clearly."],
    });

    await useExaminer.getState().addCandidatesToExam(exam.id, [
      { name: "Kofi Ofori", classLevel: "SHS 3 Science A", indexNumber: "IND-2026-0047", seatNumber: "A-01" },
    ]);

    const examWithCandidates = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    const candidate = examWithCandidates.candidates![0];
    expect(candidate.indexNumber).toBe("IND-2026-0047");
    expect(candidate.qrCodeData).toContain("IND:IND-2026-0047");

    // 5. SCRIPT CAPTURE: MULTI-PAGE BOOKLET CAPTURE AS ONE SCRIPT RECORD
    const capturedScript = await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: candidate.candidateId,
      subject: exam.subject,
      pages: [
        { pageNumber: 1, imageUrl: "https://example.com/cover_page1.jpg", qrDetected: true },
        { pageNumber: 2, imageUrl: "https://example.com/sectionA_page2.jpg", qrDetected: false },
        { pageNumber: 3, imageUrl: "https://example.com/sectionB_page3.jpg", qrDetected: false },
      ],
      scannedBy: "Scanner Operator 1",
    });

    expect(capturedScript.id).toBeDefined();
    expect(capturedScript.pages.length).toBe(3); // 3 pages captured as ONE script record
    expect(capturedScript.candidateId).toBe(candidate.candidateId);

    // Verify marking items generated for both questions
    const examMarkingItems = useExaminer.getState().markingItems.filter((m) => m.scriptId === capturedScript.id);
    expect(examMarkingItems.length).toBe(2);

    // 6. OBJECTIVE & THEORY MARKING
    const objItem = examMarkingItems.find((m) => m.questionId === "Q1") || examMarkingItems[0];
    const theoryItem = examMarkingItems.find((m) => m.questionId === "Q2") || examMarkingItems[1];

    // Award objective marks
    await useExaminer.getState().submitExaminerMark(objItem.id, 5, "Objective option B verified correct.");
    // Award theory marks
    await useExaminer.getState().submitExaminerMark(theoryItem.id, 12, "Good integration steps.");

    const markedObj = useExaminer.getState().markingItems.find((m) => m.id === objItem.id)!;
    const markedTheory = useExaminer.getState().markingItems.find((m) => m.id === theoryItem.id)!;
    expect(markedObj.examinerMark).toBe(5);
    expect(markedTheory.examinerMark).toBe(12);

    // 7. MODERATION
    await useExaminer.getState().submitModeration(theoryItem.id, 13, "Moderated +1 mark for clear boundary steps.");
    const modRecord = useExaminer.getState().moderations.find((m) => m.questionId === theoryItem.questionId)!;
    expect(modRecord.moderatedMark).toBe(13);

    await useExaminer.getState().approveModeration(modRecord.id);

    // 8. GENERATE RESULTS & RELEASE EXAM
    const results = await useExaminer.getState().generateExamResults(exam.id);
    expect(results.length).toBe(1);
    expect(results[0].candidateName).toBe("Kofi Ofori");

    await useExaminer.getState().approveResultsRelease(exam.id);

    const releasedExam = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    expect(releasedExam.status).toBe("released");

    // 9. DELIVERY VERIFICATION
    const releasedResults = useExaminer.getState().results.filter((r) => r.examId === exam.id);
    expect(releasedResults[0].status).toBe("released");

    // 10. REMOVE TEST EXAMINATION DATA AFTER TESTING
    const finalExams = useExaminer.getState().examinations.filter((e) => e.id !== exam.id);
    useExaminer.setState({ examinations: finalExams });
    expect(useExaminer.getState().examinations.some((e) => e.id === exam.id)).toBe(false);
  });
});
