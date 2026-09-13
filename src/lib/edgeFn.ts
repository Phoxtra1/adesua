import { appwrite } from "@/lib/appwrite";

/**
 * Transport for privileged server actions executing via Appwrite Functions.
 */
export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 2,
): Promise<T> {
  if (name === "paystack-checkout") {
    name = "sikasem-checkout";
  }

  let lastMessage = `Request to ${name} failed`;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const res = await appwrite.functions.createExecution(name, JSON.stringify(body ?? {}));
      let payload: any = null;
      try {
        payload = res.responseBody ? JSON.parse(res.responseBody) : null;
      } catch {
        payload = null;
      }
      if (payload && payload.error) {
        throw new Error(payload.error);
      }
      if (res.status === "completed" && payload !== null) {
        return payload as T;
      }
      if (res.status === "failed") {
        lastMessage = payload?.error || res.responseBody || `${name} execution failed`;
      }
    } catch (e: any) {
      const msg = e?.message || "";
      lastMessage = msg || lastMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 250 * attempt));
  }

  throw new Error(lastMessage);
}
