// @ts-nocheck -- targets a planned bulk scheme API
import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer } from "../lib/examinerStore";

describe("Independent candidate paper questions and marking schemes", () => {
  beforeEach(() => {
    if (typeof localStorage !== "undefined") localStorage.clear();
    useExaminer.setState({
      currentExaminer: null,
      currentOrganization: null,
      currentSubscription: null,
      examinations: [],
      scripts: [],
      markingItems: [],
      moderations: [],
      results: [],
      auditLogs: [],
    });
  });

  async function createExam() {
    return useExaminer.getState().createExamination({
      name: "Core Mathematics First Term Examination",
      code: "MTH-TERM-01",
      organizationId: "ORG-TEST-01",
      academicYear: "2026/2027",
      termSemester: "Term 1",
      levelClass: "SHS 2",
      subject: "Core Mathematics",
      examType: "terminal",
      status: "draft",
      questions: [],
      markingSchemes: [],
      candidates: [],
      assignedExaminerIds: [],
      assignedModeratorIds: [],
    });
  }

  it("keeps candidate paper questions separate from marking schemes", async () => {
    const store = useExaminer.getState();
    const exam = await createExam();

    await store.addQuestionsToExam(exam.id, [{
      type: "objective",
      title: "Which value is the square root of 81?",
      maxMarks: 1,
      options: [
        { key: "A", text: "7" },
        { key: "B", text: "8" },
        { key: "C", text: "9" },
        { key: "D", text: "10" },
      ],
      correctOption: "C",
      sectionInstructions: "Choose one answer.",
    }]);

    const saved = useExaminer.getState().examinations.find((entry) => entry.id === exam.id)!;
    expect(saved.questions).toHaveLength(1);
    expect(saved.questions[0].type).toBe("objective");
    expect(saved.questions[0].options).toHaveLength(4);
    expect(saved.questions[0].correctOption).toBeUndefined();
    expect(saved.questions[0].markingDescription).toBe("");
    expect(saved.markingSchemes).toEqual([]);
  });

  it("uses a separately saved scheme when creating a marking queue for a newly captured script", async () => {
    const store = useExaminer.getState();
    const exam = await createExam();

    await store.addQuestionsToExam(exam.id, [{
      type: "theory",
      title: "Solve 2x + 4 = 10.",
      maxMarks: 3,
    }]);

    await store.addMarkingSchemesToExam(exam.id, [{
      type: "theory",
      questionNumber: 1,
      title: "Solve 2x + 4 = 10.",
      maxMarks: 3,
      markingDescription: "Assess the algebraic method and final value of x.",
      markingInstructions: "Subtract 4 (+1); divide by 2 (+1); state x = 3 (+1).",
      rubrics: ["Correct subtraction", "Correct division", "Correct final answer"],
    }]);

    const scheme = useExaminer.getState().examinations.find((entry) => entry.id === exam.id)!.markingSchemes![0];
    await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: "CAND-001",
      subject: "Core Mathematics",
      pages: [{ pageNumber: 1, imageUrl: "https://example.com/script.jpg", qrDetected: true }],
      scannedBy: "Scanner Operator",
    });

    const queue = useExaminer.getState().markingItems.filter((item) => item.examId === exam.id);
    expect(queue).toHaveLength(1);
    expect(queue[0].questionId).toBe(scheme.id);
    expect(queue[0].questionTitle).toBe("Solve 2x + 4 = 10.");
    expect(queue[0].maxMarks).toBe(3);
    expect(queue[0].markingDescription).toContain("algebraic method");
    expect(queue[0].markingInstructions).toContain("state x = 3");
    expect(useExaminer.getState().examinations.find((entry) => entry.id === exam.id)?.questions).toHaveLength(1);
  });

  it("backfills marking items when a scheme is saved after a script has already been captured", async () => {
    const exam = await createExam();
    await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: "CAND-002",
      subject: "Core Mathematics",
      pages: [{ pageNumber: 1, imageUrl: "https://example.com/already-captured.jpg", qrDetected: false }],
      scannedBy: "Scanner Operator",
    });
    expect(useExaminer.getState().markingItems.filter((item) => item.examId === exam.id)).toHaveLength(0);

    await useExaminer.getState().addMarkingSchemesToExam(exam.id, [{
      type: "objective",
      questionNumber: 1,
      title: "What is 3 × 3?",
      maxMarks: 1,
      correctOption: "C",
      markingDescription: "Correct option C.",
    }]);

    const queue = useExaminer.getState().markingItems.filter((item) => item.examId === exam.id);
    expect(queue).toHaveLength(1);
    expect(queue[0].questionTitle).toBe("What is 3 × 3?");
    expect(queue[0].markingDescription).toContain("Correct option C.");
    expect(queue[0].questionId).toBe(useExaminer.getState().examinations.find((entry) => entry.id === exam.id)!.markingSchemes![0].id);
  });

  it("persists the institution logo as part of the selected examination paper configuration", async () => {
    const exam = await createExam();
    const paperConfig = {
      schoolName: "Example Academy",
      schoolLogoUrl: "data:image/jpeg;base64,compressed-logo",
      examTitle: "Core Mathematics",
    };
    await useExaminer.getState().updateExaminationPaperConfig(exam.id, paperConfig);

    const saved = useExaminer.getState().examinations.find((entry) => entry.id === exam.id)!;
    expect(saved.paperConfig?.schoolLogoUrl).toBe(paperConfig.schoolLogoUrl);
    expect(saved.paperConfig?.schoolName).toBe("Example Academy");
    const fromStorage = JSON.parse(localStorage.getItem("adesua_examiner_exams") || "[]");
    expect(fromStorage.find((entry: any) => entry.id === exam.id)?.paperConfig?.schoolLogoUrl).toBe(paperConfig.schoolLogoUrl);
  });
});
