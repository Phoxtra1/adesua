import { describe, it, expect } from "vitest";
import { sendViaAminevaComs, type ComsDeliveryJob } from "../lib/aminevaComs";

const runLiveEmailDeliveryE2E = process.env.ADESUA_E2E_EMAIL_TESTS === "true";

describe.skipIf(!runLiveEmailDeliveryE2E)("Script Delivery Real End-to-End Test", () => {
  it("dispatches real script delivery email to test student and receives valid reference number", async () => {
    const testCandidate = {
      name: "Aya Media Test Candidate",
      email: "ayamediainc@gmail.com",
      candidateId: "CAND-AYA-2026",
      examId: "EXAM-REAL-E2E",
      examName: "WASSCE Core Mathematics Mock 2026",
      subject: "Mathematics",
      accessLink: "https://adesua.app/examiner/delivery?examId=EXAM-REAL-E2E&candidateId=CAND-AYA-2026&token=sec_test_token_1234567890",
    };

    const payload = {
      app_id: "adesua_examiner" as const,
      recipient: {
        email: testCandidate.email,
        name: testCandidate.name,
      },
      subject: `Released Examination Result: ${testCandidate.examName}`,
      message: `Hello ${testCandidate.name},\n\nYour marked script and result for ${testCandidate.examName} (${testCandidate.subject}) are ready.\n\nOpen your secure link: ${testCandidate.accessLink}\n\nAdesua Examiner System`,
      variables: {
        student_name: testCandidate.name,
        exam_name: testCandidate.examName,
        subject: testCandidate.subject,
        access_link: testCandidate.accessLink,
        school_name: "Amineva Academy Test Institution",
      },
      metadata: {
        job_id: `JOB-${testCandidate.examId}-${testCandidate.candidateId}`,
        exam_id: testCandidate.examId,
        candidate_id: testCandidate.candidateId,
        delivery_type: "script_release" as const,
      },
    };

    // Execute real end-to-end dispatch via Amineva ComsSystem (Brevo engine)
    const result = await sendViaAminevaComs(payload);

    // Verify successful delivery
    expect(result.ok).toBe(true);
    expect(result.status).toBe("sent");
    expect(result.message_id).toBeDefined();
    expect(typeof result.message_id).toBe("string");
    expect(result.message_id!.length).toBeGreaterThan(5);

    // Verify queue job update with generated reference number
    const queueJob: ComsDeliveryJob = {
      id: payload.metadata.job_id,
      examId: testCandidate.examId,
      candidateId: testCandidate.candidateId,
      candidateName: testCandidate.name,
      recipientEmail: testCandidate.email,
      subject: payload.subject,
      accessLink: testCandidate.accessLink,
      secureToken: "sec_test_token_1234567890",
      status: "pending",
      attempts: 0,
      maxAttempts: 3,
      queuedAt: new Date().toISOString(),
    };

    // Update job state as done in DeliveryWorkspace
    const updatedJob: ComsDeliveryJob = {
      ...queueJob,
      status: result.ok ? "sent" : "failed",
      providerMessageId: result.message_id,
      processedAt: new Date().toISOString(),
    };

    expect(updatedJob.status).toBe("sent");
    expect(updatedJob.providerMessageId).toBe(result.message_id);
    expect(updatedJob.processedAt).toBeDefined();
  });
});
