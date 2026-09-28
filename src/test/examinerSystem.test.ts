import { describe, it, expect, beforeEach } from "vitest";
import { useExaminer, isDummyExam, isExemptedExam } from "@/lib/examinerStore";
import { useApp } from "@/lib/store";

describe("Examiner Subsystem & Admin Management Tests", () => {
  beforeEach(() => {
    localStorage.clear();
    useExaminer.setState({
      systemEnabled: false,
      currentExaminer: null,
      currentOrganization: null,
      users: [
        {
          id: "EXM-101",
          name: "Dr. Kofi Mensah",
          email: "kofi.mensah@exam.gh",
          role: "chief_examiner",
          status: "active",
          examinerId: "EX-101",
          pin: "1234",
          pinHash: "1234",
          recoveryCode: "REC-0001",
          organizationId: "ORG-001",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      organizations: [
        {
          id: "ORG-001",
          name: "Ghana Education Service Center",
          code: "GES-ACCRA",
          country: "Ghana",
          chiefExaminerId: "EXM-101",
          subscriptionPlan: "term_standard",
          subscriptionStatus: "active",
          status: "active",
          plan: "pro",
          licenseSeats: 50,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      subscriptions: [],
      examinations: [],
      scripts: [],
      auditLogs: [],
    });
  });

  it("toggles systemEnabled state correctly for Go-Live activation", () => {
    expect(useExaminer.getState().systemEnabled).toBe(false);

    useExaminer.getState().setSystemEnabled(true);
    expect(useExaminer.getState().systemEnabled).toBe(true);
  });

  it("handles examiner registration and authentication flow", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Akosua Addo",
      email: "akosua@school.edu.gh",
      pin: "123456",
      organizationName: "Achimota School",
      isSchoolSetup: true,
    });

    expect(reg.success).toBe(true);
    expect(reg.user).toBeDefined();
    expect(reg.user?.role).toBe("chief_examiner");

    // Verify alphanumeric format for Examiner ID, Recovery Code, and Org ID
    expect(reg.user?.examinerId).toMatch(/^AS-[A-Z0-9]{3}-[A-Z0-9]{4}$/);
    expect(reg.user?.recoveryCode).toMatch(/^RC-[A-Z0-9]{3}-[A-Z0-9]{4}$/);
    expect(reg.user?.organizationId).toMatch(/^ORG-[A-Z0-9]{3}-[A-Z0-9]{4}$/);

    // Login with new examiner using exact ID
    const loginExact = useExaminer.getState().loginExaminer(reg.user!.examinerId, "123456");
    expect(loginExact.success).toBe(true);
    expect(useExaminer.getState().currentExaminer?.id).toBe(reg.user!.id);
  });

  it("authenticates correctly with space, hyphen, and casing variations in Examiner ID", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Kwame Nkrumah",
      email: "kwame@school.edu.gh",
      pin: "654321",
      organizationName: "Flagstaff House",
      isSchoolSetup: true,
    });

    expect(reg.success).toBe(true);
    const rawId = reg.user!.examinerId; // e.g. AS-X9K-3M8P
    const idParts = rawId.split("-");

    // Test with spaces around hyphens (e.g. "AS - X9K - 3M8P")
    const loginSpaced = useExaminer
      .getState()
      .loginExaminer(`${idParts[0]} - ${idParts[1]} - ${idParts[2]}`, "654321");
    expect(loginSpaced.success).toBe(true);

    // Test lowercase without hyphen (e.g. "asx9k3m8")
    const loginLowerNoHyphen = useExaminer.getState().loginExaminer(rawId.toLowerCase().replace(/-/g, ""), "654321");
    expect(loginLowerNoHyphen.success).toBe(true);

    // Test with extra leading and trailing whitespace
    const loginExtraWhitespace = useExaminer.getState().loginExaminer(`   ${idParts[0]}   -   ${idParts[1]}   -   ${idParts[2]}   `, "654321");
    expect(loginExtraWhitespace.success).toBe(true);
  });

  it("persists registered accounts and login sessions to localStorage", () => {
    const reg = useExaminer.getState().registerExaminer({
      name: "Esi Mansa",
      email: "esi@school.edu.gh",
      pin: "112233",
      organizationName: "Holy Child School",
      isSchoolSetup: true,
    });
    expect(reg.success).toBe(true);

    // Verify localStorage has stored users
    const storedUsersRaw = localStorage.getItem("adesua_examiner_users");
    expect(storedUsersRaw).not.toBeNull();
    const storedUsers = JSON.parse(storedUsersRaw!);
    expect(storedUsers.some((u: any) => u.examinerId === reg.user!.examinerId)).toBe(true);
  });

  it("suspends and restores examiner account access", () => {
    const store = useExaminer.getState();
    const targetId = "EXM-101";

    // Suspend
    useExaminer.setState({
      users: store.users.map((u) => (u.id === targetId ? { ...u, status: "suspended" } : u)),
    });
    expect(useExaminer.getState().users.find((u) => u.id === targetId)?.status).toBe("suspended");

    // Restore
    useExaminer.setState({
      users: useExaminer.getState().users.map((u) => (u.id === targetId ? { ...u, status: "active" } : u)),
    });
    expect(useExaminer.getState().users.find((u) => u.id === targetId)?.status).toBe("active");
  });

  it("updates subscriber organization license seats and plan tier", () => {
    const orgId = "ORG-001";
    useExaminer.setState({
      organizations: useExaminer.getState().organizations.map((o) =>
        o.id === orgId ? { ...o, plan: "enterprise", licenseSeats: 150 } : o
      ),
    });

    const updated = useExaminer.getState().organizations.find((o) => o.id === orgId);
    expect(updated?.plan).toBe("enterprise");
    expect(updated?.licenseSeats).toBe(150);
  });

  it("distinguishes Subscribed Institutional Accounts from invited supportive staff", () => {
    const users = useExaminer.getState().users;
    const orgs = useExaminer.getState().organizations;

    // Filter institutional accounts (Chief Examiners / Account Holders)
    const subscriberAccounts = users.filter((u) => {
      const isSupportiveStaff =
        u.role === "scanner_operator" ||
        u.role === "moderator" ||
        u.role === "marker" ||
        u.role === "results_officer" ||
        u.role === "senior_examiner" ||
        (u.role === "examiner" && !orgs.some((o) => o.chiefExaminerId === u.examinerId || o.chiefExaminerId === u.id));
      return !isSupportiveStaff;
    });

    // Scanner operators and markers must be excluded
    expect(subscriberAccounts.some((u) => u.role === "scanner_operator")).toBe(false);
    expect(subscriberAccounts.some((u) => u.role === "examiner" && u.id === "usr-ex-102")).toBe(false);
    // Chief Examiners must be included
    expect(subscriberAccounts.some((u) => u.role === "chief_examiner")).toBe(true);
  });

  it("executes the complete marker portal walkthrough: sign in, assign, lock, score, moderate & background Dipa marking against marking scheme", async () => {
    // 1. Register Chief Examiner & Sign In
    const regRes = useExaminer.getState().registerExaminer({
      name: "Prof. Ama Serwaa",
      email: "ama.serwaa@wasc.edu.gh",
      pin: "987654",
      organizationName: "WASSCE Regional Board",
      isSchoolSetup: true,
    });
    expect(regRes.success).toBe(true);
    const chiefUser = regRes.user!;

    const loginRes = useExaminer.getState().loginExaminer(chiefUser.examinerId, "987654");
    expect(loginRes.success).toBe(true);

    // 2. Create Examination with Examiner-Defined Marking Scheme & Rubrics
    const exam = await useExaminer.getState().createExamination({
      name: "WASSCE Core Maths Final 2026",
      code: "WMATH-2026",
      organizationId: chiefUser.organizationId,
      subject: "Core Mathematics",
      status: "ready",
      questions: [
        {
          id: "Q1-WMATH",
          title: "Quadratic Equation Factorization",
          maxMarks: 10,
          markingScheme: "Step 1: Formula expansion (+3m). Step 2: Mid-term split (+3m). Step 3: Roots (+4m).",
          rubrics: ["Formula expansion (+3m)", "Mid-term split (+3m)", "Roots (+4m)"],
        },
      ],
      candidates: [],
    });
    expect(exam.id).toBeDefined();

    // 3. Add Candidate & Staff Assignments
    await useExaminer.getState().addCandidatesToExam(exam.id, [
      { name: "Kofi Annan", classLevel: "SHS 3", seatNumber: "A01" },
    ]);
    const updatedExam = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    const cand = updatedExam.candidates![0];

    // Invite marker staff
    const inviteRes = await useExaminer.getState().inviteStaff("Kwadwo Baah", "examiner");
    expect(inviteRes.success).toBe(true);
    const markerUser = inviteRes.user!;

    await useExaminer.getState().assignExamStaff(exam.id, [markerUser.examinerId], [chiefUser.examinerId]);

    // 4. Submit Scanned Script -> Background Dipa Marking against Examiner Scheme
    const script = await useExaminer.getState().submitScannedScript({
      examId: exam.id,
      candidateId: cand.candidateId,
      subject: "Core Mathematics",
      pages: [{ pageNumber: 1, imageUrl: "https://example.com/script.jpg", qrDetected: true }],
    });
    expect(script.id).toBeDefined();

    const markingItem = useExaminer.getState().markingItems.find((m) => m.scriptId === script.id)!;
    expect(markingItem).toBeDefined();
    expect(markingItem.dipaSuggestedMark).toBeGreaterThan(0);
    expect(markingItem.dipaReasoning).toContain("Quadratic Equation Factorization");

    // 5. Sign In as Marker, Claim & Lock Item, Submit Final Score
    useExaminer.getState().logoutExaminer();
    const markerLogin = useExaminer.getState().loginExaminer(markerUser.examinerId, markerUser.pin);
    expect(markerLogin.success).toBe(true);

    const claimRes = await useExaminer.getState().claimMarkingItem(markingItem.id);
    expect(claimRes.success).toBe(true);

    // Verify item is locked to marker
    const lockedItem = useExaminer.getState().markingItems.find((m) => m.id === markingItem.id)!;
    expect(lockedItem.claimedBy).toBe(markerUser.examinerId);

    // Submit examiner mark
    await useExaminer.getState().submitExaminerMark(markingItem.id, 9, "Well attempted mid-term split.");
    const markedItem = useExaminer.getState().markingItems.find((m) => m.id === markingItem.id)!;
    expect(markedItem.examinerMark).toBe(9);
    expect(markedItem.status).toBe("examiner_marked");

    // 6. Senior Moderation & Score Approval
    useExaminer.getState().logoutExaminer();
    useExaminer.getState().loginExaminer(chiefUser.examinerId, "987654");

    await useExaminer.getState().submitModeration(markingItem.id, 10, "Full marks awarded for flawless steps.");
    const modRecord = useExaminer.getState().moderations.find((m) => m.questionId === markingItem.questionId)!;
    expect(modRecord).toBeDefined();
    expect(modRecord.moderatedMark).toBe(10);

    await useExaminer.getState().approveModeration(modRecord.id);
    const approvedMod = useExaminer.getState().moderations.find((m) => m.id === modRecord.id)!;
    expect(approvedMod.status).toBe("approved");

    // 7. Verify Candidate Total Score Automatically Calculated
    const finalExam = useExaminer.getState().examinations.find((e) => e.id === exam.id)!;
    const finalCand = finalExam.candidates?.find((c) => c.id === cand.id || c.candidateId === cand.candidateId);
    expect(finalCand?.totalScore).toBeGreaterThan(0);
  });

  it("resolves default ORG-DEFAULT organizationId to the active examiner's organization on createExamination", async () => {
    // 1. Register & login examiner
    const regRes = useExaminer.getState().registerExaminer({
      name: "Teacher Mensah",
      email: "mensah@prempeh.edu.gh",
      pin: "123456",
      organizationName: "Prempeh College",
      isSchoolSetup: true,
    });
    expect(regRes.success).toBe(true);
    const user = regRes.user!;

    useExaminer.getState().loginExaminer(user.examinerId, "123456");

    // 2. Call createExamination with "ORG-DEFAULT"
    const exam = await useExaminer.getState().createExamination({
      name: "Prempeh SHS 2 Physics Mid-Term",
      code: "PHYS-2026",
      organizationId: "ORG-DEFAULT",
      subject: "Physics",
      status: "draft",
      questions: [],
      candidates: [],
    });

    // 3. Verify organizationId was resolved to the user's active org ID (not "ORG-DEFAULT")
    expect(exam.organizationId).toBe(user.organizationId);
    expect(exam.organizationId).not.toBe("ORG-DEFAULT");

    // 4. Verify created examination is stored in examinations array
    const storedExams = useExaminer.getState().examinations;
    expect(storedExams.some((e) => e.id === exam.id)).toBe(true);
  });

  it("preserves local examinations across background initAppwriteSync polling via mergeByDocId", async () => {
    // 1. Register & login examiner
    const regRes = useExaminer.getState().registerExaminer({
      name: "Mrs. Addo",
      email: "mrs.addo@mfantsipim.edu.gh",
      pin: "654321",
      organizationName: "Mfantsipim School",
      isSchoolSetup: true,
    });
    const user = regRes.user!;
    useExaminer.getState().loginExaminer(user.examinerId, "654321");

    // 2. Create examination
    const exam = await useExaminer.getState().createExamination({
      name: "Mfantsipim Chemistry Mock 2026",
      code: "CHEM-2026",
      organizationId: user.organizationId,
      subject: "Chemistry",
      status: "draft",
      questions: [],
      candidates: [],
    });

    expect(useExaminer.getState().examinations.some((e) => e.id === exam.id)).toBe(true);

    // 3. Trigger initAppwriteSync
    await useExaminer.getState().initAppwriteSync();

    // 4. Verify created examination is NOT wiped out
    expect(useExaminer.getState().examinations.some((e) => e.id === exam.id)).toBe(true);
  });

  it("removes dummy examinations while preserving manually created 'SHS Two First Term Exams-Core Mathematics (Y2-MTH1) Core Mathematics'", () => {
    const dummyExam = {
      id: "EXAM-DEMO-001",
      code: "MATH-2026-MOCK",
      name: "WASSCE 2026 Core Mathematics Mock Examination",
      subject: "Core Mathematics",
      createdBy: "EX-CHIEF",
    };

    const exemptedExam = {
      id: "EXAM-USER-MANUAL-001",
      code: "Y2-MTH1",
      name: "SHS Two First Term Exams-Core Mathematics (Y2-MTH1) Core Mathematics",
      subject: "Core Mathematics",
      createdBy: "usr-test-account",
    };

    const userExam = {
      id: "EXAM-[#982]-CUSTOM",
      code: "PHYS-2026",
      name: "Custom School Physics Exam",
      subject: "Physics",
      createdBy: "usr-[#982]",
    };

    expect(isDummyExam(dummyExam)).toBe(true);
    expect(isExemptedExam(exemptedExam)).toBe(true);
    expect(isDummyExam(exemptedExam)).toBe(false);
    expect(isDummyExam(userExam)).toBe(false);

    // Verify state filtering
    useExaminer.setState({
      examinations: [dummyExam as any, exemptedExam as any, userExam as any],
    });

    const filteredExams = useExaminer.getState().examinations.filter((e) => !isDummyExam(e));
    expect(filteredExams.some((e) => e.id === dummyExam.id)).toBe(false);
    expect(filteredExams.some((e) => e.name.includes("SHS Two First Term Exams-Core Mathematics"))).toBe(true);
    expect(filteredExams.some((e) => e.id === userExam.id)).toBe(true);
  });
});
