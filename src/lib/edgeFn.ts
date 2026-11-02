import { appwrite } from "@/lib/appwrite";

/**
 * Server-action transport for Adesua.
 *
 * Appwrite Functions are the only backend execution path. This module does not
 * fall back to any third-party function runtime or data service.
 */
async function callAppwriteFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const res = await appwrite.functions.createExecution(name, JSON.stringify(body ?? {}));
  let payload: any = null;
  try {
    payload = res.responseBody ? JSON.parse(res.responseBody) : null;
  } catch {
    payload = null;
  }
  if (payload && payload.error) throw new Error(String(payload.error));
  if (res.status === "completed" && payload !== null) return payload as T;
  throw new Error(payload?.error || res.responseBody || `Appwrite function ${name} execution failed`);
}

export async function callCloudFn<T>(name: string, body: Record<string, unknown>): Promise<T> {
  // Kept as a compatibility export for callers; it still executes Appwrite only.
  return callAppwriteFn<T>(name, body);
}

export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 2,
): Promise<T> {
  let lastMessage = "";
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await callAppwriteFn<T>(name, body);
    } catch (error: any) {
      lastMessage = error?.message || String(error);
    }
    if (attempt < attempts) await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
  }
  throw new Error(lastMessage || `Request to Appwrite function ${name} failed`);
}
