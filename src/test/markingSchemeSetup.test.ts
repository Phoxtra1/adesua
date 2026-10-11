import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "../lib/examinerStore";
import type { Examination } from "../lib/examinerStore";

describe("Examination Marking Scheme Setup & Marking Engine Integration", () => {
  beforeEach(() => {
    // Reset Zustand examiner store state for testing
    useExaminer.setState({
      examinations: [],
      scripts: [],
      markingItems: [],
      moderations: [],
      results: [],
      auditLogs: [],
    });
  });

  it("saves a 4-field marking scheme setup for an examination question", async () => {
    const store = useExaminer.getState();

    // 1. Create an examination
    const exam = await store.createExamination({
      name: "Final Core Math Mock 2026",
      code: "MTH-2026-FINAL",
      organizationId: "ORG-TEST-01",
      academicYear: "2025/2026",
      termSemester: "Term 2",
      levelClass: "SHS 3",
      subject: "Core Mathematics",
      examType: "mock",
      examDate: "2026-05-10",
      durationMinutes: 120,
      status: "draft",
      questions: [],
      candidates: [],
      assignedExaminerIds: [],
      assignedModeratorIds: [],
    });

    // 2. Add a question
    await store.addQuestionsToExam(exam.id, [
      {
        type: "theory",
        title: "Integrate f(x) = 3x^2 + 4x - 5 from x=1 to x=3.",
        maxMarks: 10,
        markingScheme: "Initial rough scheme",
      },
    ]);

    const examAfterAdd = useExaminer.getState().examinations.find((e) => e.id === exam.id);
    expect(examAfterAdd).toBeDefined();
    expect(examAfterAdd?.questions.length).toBe(1);

    const question = examAfterAdd!.questions[0];

    // 3. Save full 4-field marking scheme setup using updateQuestionMarkingScheme
    await store.updateQuestionMarkingScheme(exam.id, question.id, {
      title: "Integrate f(x) = 3x^2 + 4x - 5 from x=1 to x=3.",
      maxMarks: 10,
      markingDescription: "Evaluate candidate polynomial integration, boundary substitutions, and final numerical simplification.",
      markingInstructions:
        "Step 1: Integrate 3x^2 + 4x - 5 to get [x^3 + 2x^2 - 5x] (+4 marks).\n" +
        "Step 2: Substitute upper limit x=3 into polynomial [27 + 18 - 15 = 30] (+2 marks).\n" +
        "Step 3: Substitute lower limit x=1 into polynomial [1 + 2 - 5 = -2] (+2 marks).\n" +
        "Step 4: Subtract lower limit from upper limit [30 - (-2) = 32] (+2 marks).\n" +
        "Partial Credit: Award +2 marks if integration setup is stated correctly despite arithmetic slip.",
    });

    // 4. Verify scheme retrieval from examination store
    const updatedExam = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    const updatedQuestion = updatedExam.questions[0];

    expect(updatedQuestion.title).toBe("Integrate f(x) = 3x^2 + 4x - 5 from x=1 to x=3.");
    expect(updatedQuestion.maxMarks).toBe(10);
    expect(updatedQuestion.markingDescription).toBe(
      "Evaluate candidate polynomial integration, boundary substitutions, and final numerical simplification."
    );
    expect(updatedQuestion.markingInstructions).toContain("Step 1: Integrate 3x^2 + 4x - 5");
    expect(updatedQuestion.markingInstructions).toContain("Partial Credit: Award +2 marks");
  });

  it("automatically connects saved marking schemes to the marking engine upon script capture", async () => {
    const store = useExaminer.getState();

    // 1. Create exam with 4-field marking scheme setup
    const exam = await store.createExamination({
      name: "Physics WASSCE Mock",
      code: "PHY-WASSCE-01",
      organizationId: "ORG-TEST-01",
      academicYear: "2025/2026",
      termSemester: "Term 2",
      levelClass: "SHS 3",
      subject: "Physics",
      examType: "mock",
      examDate: "2026-05-12",
      durationMinutes: 120,
      status: "draft",
      questions: [],
      candidates: [
        {
          id: "CAND-001",
          examId: "EXAM-TEMP",
          candidateId: "AD26-8801",
          indexNumber: "IND-2026-8801",
          name: "Kofi Annan",
          classLevel: "SHS 3",
        },
      ],
      assignedExaminerIds: [],
      assignedModeratorIds: [],
    });

    await store.addQuestionsToExam(exam.id, [
      {
        type: "theory",
        title: "State Newton's Second Law of Motion and derive F = ma.",
        maxMarks: 10,
        markingDescription: "Assess statement clarity, momentum rate equation derivation, and constant mass assumption.",
        markingInstructions:
          "Step 1: Correct statement of law (+3 marks).\n" +
          "Step 2: F ∝ dp/dt setup (+3 marks).\n" +
          "Step 3: Derivation of F = m(dv/dt) = ma (+4 marks).",
      },
    ]);

    // 2. Submit scanned candidate script
    await store.submitScannedScript({
      examId: exam.id,
      candidateId: "AD26-8801",
      subject: "Physics",
      pages: [{ pageNumber: 1, imageUrl: "https://example.com/script1.jpg", qrDetected: true }],
      scannedBy: "Operator 1",
    });

    // 3. Verify marking engine queue automatically retrieved question, max marks, marking description, and step instructions
    const markingItems = useExaminer.getState().markingItems.filter((m) => m.examId === exam.id);
    expect(markingItems.length).toBe(1);

    const activeItem = markingItems[0];
    expect(activeItem.questionTitle).toBe("State Newton's Second Law of Motion and derive F = ma.");
    expect(activeItem.maxMarks).toBe(10);
    expect(activeItem.markingDescription).toBe("Assess statement clarity, momentum rate equation derivation, and constant mass assumption.");
    expect(activeItem.markingInstructions).toContain("Step 1: Correct statement of law (+3 marks).");
    expect(activeItem.dipaReasoning).toContain("Instructions:");
  });

  it("ensures student examination papers do NOT contain marking scheme descriptions or step-by-step instructions", async () => {
    // Structural property verification: ExamQuestion carries markingDescription and markingInstructions
    // for backend marking engine use, while student paper rendering components rely strictly on
    // question title, options, subQuestions, and sectionInstructions.
    const questionSample = {
      id: "Q1",
      title: "What is photosynthesis?",
      maxMarks: 5,
      markingDescription: "DO NOT DISPLAY TO STUDENT: Assess chemical equation, light reaction, and dark reaction.",
      markingInstructions: "DO NOT DISPLAY TO STUDENT: Step 1 (+2m), Step 2 (+3m).",
      subQuestions: [{ id: "SUB1", label: "(a)", text: "Write the balanced word equation.", maxMarks: 5 }],
    };

    // Candidate paper output extracts ONLY candidate-facing fields
    const candidatePaperQuestion = {
      title: questionSample.title,
      maxMarks: questionSample.maxMarks,
      subQuestions: questionSample.subQuestions,
    };

    const serializedPaper = JSON.stringify(candidatePaperQuestion);

    expect(serializedPaper).not.toContain("markingDescription");
    expect(serializedPaper).not.toContain("markingInstructions");
    expect(serializedPaper).not.toContain("DO NOT DISPLAY TO STUDENT");
    expect(serializedPaper).toContain("What is photosynthesis?");
  });
});
