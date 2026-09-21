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

async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body: body ?? {} });
  if (error) throw new Error(error.message || `${name} failed`);
  if (data && typeof data === "object" && "error" in (data as any) && (data as any).error) {
    throw new Error(String((data as any).error));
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
  const cloudName = NAME_ALIASES[name] ?? name;
  const appwriteName = name;

  let cloudMessage = "";
  let fallbackMessage = "";

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await callCloudFn<T>(cloudName, body);
    } catch (e: any) {
      cloudMessage = e?.message || cloudMessage;
    }

    try {
      return await callAppwriteFn<T>(appwriteName, body);
    } catch (e: any) {
      fallbackMessage = e?.message || fallbackMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 250 * attempt));
  }

  // The self-host has no built deployments for most functions, so its 404
  // ("Function with the requested ID could not be found") is never the real
  // cause — it would hide the actual failure from the managed runtime.
  const fallbackIsMissingFunction = /could not be found|not found|404/i.test(fallbackMessage);
  const message = cloudMessage
    ? cloudMessage
    : fallbackIsMissingFunction
      ? `Request to ${cloudName} failed`
      : fallbackMessage || `Request to ${cloudName} failed`;

  throw new Error(message);
}
