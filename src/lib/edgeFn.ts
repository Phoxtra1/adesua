import { appwrite } from "@/lib/appwrite";

/**
 * Direct transport to the edge functions using Appwrite.
 */
export async function callAdminFn<T = any>(
  name: string,
  body: Record<string, unknown>,
  attempts = 3,
): Promise<T> {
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

      if (res.status === 'completed' && payload && payload.error === undefined) return payload as T;

      if (res.status === 'failed') {
          lastMessage = payload?.error || res.responseBody || `${name} execution failed`;
          // 4xx errors are usually captured in responseBody or we can just break
          break;
      }

    } catch (e: any) {
      lastMessage = e?.message || lastMessage;
    }

    if (attempt < attempts) await new Promise((r) => setTimeout(r, 400 * attempt));
  }

  throw new Error(lastMessage);
}
