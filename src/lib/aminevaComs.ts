/**
 * Amineva ComsSystem Integration Contract & Client Module for Adesua
 *
 * Adesua and Amineva are separate projects deployed on Phoxtra Cloud infrastructure.
 * This module defines the contract and client interface for calling the separate
 * Amineva ComsSystem for transactional email dispatch (Brevo engine) and delivery status.
 */

export interface ComsDeliveryJob {
  id: string;
  examId: string;
  candidateId: string;
  candidateName: string;
  recipientEmail: string;
  subject: string;
  accessLink: string;
  secureToken: string;
  status: "pending" | "processing" | "sent" | "delivered" | "failed" | "retrying";
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  providerMessageId?: string;
  queuedAt: string;
  processedAt?: string;
}

export interface ComsEmailPayload {
  app_id: "adesua_examiner";
  recipient: {
    email: string;
    name: string;
  };
  template_id?: string;
  subject: string;
  body_html?: string;
  body_text?: string;
  /** Plain message shown to the recipient; should contain the access link. */
  message?: string;
  variables: {
    student_name: string;
    exam_name: string;
    subject: string;
    grade?: string;
    score?: string;
    access_link: string;
    school_name?: string;
    token_expires_at?: string;
    [key: string]: any;
  };
  metadata: {
    job_id: string;
    exam_id: string;
    candidate_id: string;
    delivery_type: "script_release" | "result_release" | "notification";
  };
}

export interface ComsEmailResponse {
  ok: boolean;
  message_id?: string;
  status: "queued" | "sent" | "failed";
  error?: string;
}

import { callCloudFn } from "@/lib/edgeFn";

/**
 * Dispatches an email to the central Amineva ComsSystem (Appwrite project "amineva",
 * function "coms-system") via a server-side bridge, so the Amineva key never reaches the browser.
 */
export async function sendViaAminevaComs(payload: ComsEmailPayload): Promise<ComsEmailResponse> {
  try {
    const res = await callCloudFn<ComsEmailResponse>("coms-send", payload as unknown as Record<string, unknown>);
    if (res?.ok) return { ok: true, status: "sent", message_id: res.message_id };
    return { ok: false, status: "failed", error: clean(res?.error) || "The email could not be sent. Please try again." };
  } catch (err: any) {
    return { ok: false, status: "failed", error: clean(err?.message) || "The email service is unavailable. Please try again." };
  }
}

function clean(m?: string): string {
  if (!m) return "";
  return String(m).replace(/amineva\s*coms\s*system|coms[- ]?system|coms[- ]send|brevo|appwrite/gi, "Adesua email service");
}
