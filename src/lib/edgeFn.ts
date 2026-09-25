import { appwrite } from "@/lib/appwrite";
import { supabase } from "@/integrations/supabase/client";

/**
 * Server-action transport.
 *
 * Appwrite self-host currently has no successfully built Function deployments,
 * so every privileged action is executed on the managed Cloud function runtime
 * first (it holds the live payment secret and is deployed). Appwrite Functions
 * are still tried as a fallback so the app keeps working the moment the
 * self-host build pipeline is repaired.
 */

/** Appwrite function id -> managed cloud function name. */
const NAME_ALIASES: Record<string, string> = {
  "sikasem-checkout": "paystack-checkout",
};

export async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: body ?? {} });
  if (error) {
    let serverMessage = "";
    try {
      if ((error as any).context && typeof (error as any).context.json === "function") {
        const json = await (error as any).context.json();
        serverMessage = json?.error || json?.message || "";
      }
    } catch {
      /* ignore context parsing failure */
    }
    throw new Error(serverMessage || error.message || `${name} failed`);
  }
  if (data && typeof data === "object" && "error" in (data as any) && (data as any).error) {
    throw new Error(String((data as any).error));
  }
  if (data && typeof data === "object" && "message" in (data as any) && (data as any).message) {
    throw new Error(String((data as any).message));
  }
  return data as T;
}

async function callAppwriteFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const res = await appwrite.functions.createExecution(name, JSON.stringify(body ?? {}));
  let payload: any = null;
  try {
    payload = res.responseBody ? JSON.parse(res.responseBody) : null;
  } catch {
    payload = null;
  }
  if (payload && payload.error) throw new Error(payload.error);
  if (res.status === "completed" && payload !== null) return payload as T;
  throw new Error(payload?.error || res.responseBody || `${name} execution failed`);
}

export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 2,
): Promise<T> {
  const appwriteName = name;
  const cloudName = NAME_ALIASES[name] ?? name;

  let appwriteMessage = "";
  let cloudMessage = "";

  for (let attempt = 1; attempt <= attempts; attempt++) {
    // Primary execution: Appwrite backend functions
    try {
      return await callAppwriteFn<T>(appwriteName, body);
    } catch (e: any) {
      appwriteMessage = e?.message || appwriteMessage;
    }

    // Secondary execution fallback: Cloud functions
    try {
      return await callCloudFn<T>(cloudName, body);
    } catch (e: any) {
      cloudMessage = e?.message || cloudMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 200 * attempt));
  }

  const message = cloudMessage || appwriteMessage || `Request to ${name} service failed`;
  throw new Error(message);
}
