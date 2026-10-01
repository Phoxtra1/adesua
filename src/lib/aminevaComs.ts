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
    delivery_type: "script_release" | "notification";
  };
}

export interface ComsEmailResponse {
  ok: boolean;
  message_id?: string;
  status: "queued" | "sent" | "failed";
  error?: string;
}

/**
 * Resolves configuration from environment variables (supporting both Vite and Node environments).
 */
function getComsConfig(): { endpoint: string; apiKey: string } {
  let endpoint = "";
  let apiKey = "";

  if (typeof import.meta !== "undefined" && import.meta.env) {
    endpoint = import.meta.env.VITE_AMINEVA_COMS_ENDPOINT || "";
    apiKey = import.meta.env.VITE_AMINEVA_COMS_API_KEY || "";
  }

  if (!endpoint && typeof process !== "undefined" && process.env) {
    endpoint = process.env.AMINEVA_COMS_ENDPOINT || process.env.VITE_AMINEVA_COMS_ENDPOINT || "";
    apiKey = process.env.AMINEVA_COMS_API_KEY || process.env.VITE_AMINEVA_COMS_API_KEY || "";
  }

  return { endpoint, apiKey };
}

/**
 * Dispatches an email job to the Amineva ComsSystem endpoint.
 * Validates endpoint and credentials before dispatch.
 */
export async function sendViaAminevaComs(
  payload: ComsEmailPayload
): Promise<ComsEmailResponse> {
  const { endpoint, apiKey } = getComsConfig();

  if (!endpoint) {
    return {
      ok: false,
      status: "failed",
      error: "Amineva ComsSystem endpoint configuration missing (AMINEVA_COMS_ENDPOINT / VITE_AMINEVA_COMS_ENDPOINT).",
    };
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(apiKey ? { "X-Amineva-Coms-Key": apiKey } : {}),
        "X-App-ID": "adesua_examiner",
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      return {
        ok: true,
        message_id: data.message_id || `coms-msg-${Date.now()}`,
        status: "sent",
      };
    } else {
      const errText = await res.text().catch(() => "HTTP Error " + res.status);
      return {
        ok: false,
        status: "failed",
        error: `Amineva ComsSystem error (${res.status}): ${errText}`,
      };
    }
  } catch (err: any) {
    return {
      ok: false,
      status: "failed",
      error: err?.message || "Failed to reach Amineva ComsSystem endpoint",
    };
  }
}
