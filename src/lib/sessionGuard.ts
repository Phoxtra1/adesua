import { appwrite, Query } from "@/lib/appwrite";

/**
 * Single active session enforcement.
 */

const KEY = "adesua_device_session_id";

export function deviceSessionId(): string {
  try {
    let id = localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    return "ephemeral";
  }
}

function deviceLabel(): string {
  if (typeof navigator === "undefined") return "unknown device";
  return navigator.userAgent.slice(0, 120);
}

export type Claim = { ok: boolean; at: number; sessionId: string };

/** Take ownership of the account for this device. */
export async function claimSession(userId: string): Promise<Claim> {
  const sessionId = deviceSessionId();
  const at = Date.now();
  try {
    const listRes = await appwrite.listDocuments("active_sessions", [Query.equal("user_id", userId)]);
    if (listRes.documents.length > 0) {
      await appwrite.updateDocument("active_sessions", listRes.documents[0].$id, {
        session_id: sessionId,
        device: deviceLabel(),
        last_seen: new Date(at).toISOString(),
      });
    } else {
      await appwrite.createDocument("active_sessions", {
        user_id: userId,
        session_id: sessionId,
        device: deviceLabel(),
        last_seen: new Date(at).toISOString(),
      });
    }
    return { ok: true, at, sessionId };
  } catch {
    return { ok: false, at, sessionId };
  }
}

/**
 * Returns true only when a *different* device took the account after our claim.
 */
export async function isEvicted(userId: string, claim: Claim): Promise<boolean> {
  if (!claim.ok) return false;
  try {
    const listRes = await appwrite.listDocuments("active_sessions", [Query.equal("user_id", userId)]);
    const data = listRes.documents[0];
    if (!data) return false;
    if (data.session_id === claim.sessionId) return false;
    const rowAt = data.last_seen ? new Date(data.last_seen).getTime() : 0;
    return rowAt >= claim.at - 2000;
  } catch {
    return false;
  }
}

/** Watch for another device claiming the account. Returns a disposer. */
export function watchSession(userId: string, claim: Claim, onEvicted: () => void) {
  if (!claim.ok) return () => {};

  const unsubscribe = appwrite.client.subscribe(
    `databases.${appwrite.databaseId}.collections.active_sessions.documents`,
    (response: any) => {
      const row = response.payload;
      if (row.user_id !== userId) return;
      if (!row?.session_id || row.session_id === claim.sessionId) return;
      const rowAt = row.last_seen ? new Date(row.last_seen).getTime() : Date.now();
      if (rowAt >= claim.at - 2000) onEvicted();
    }
  );

  const poll = window.setInterval(async () => {
    if (await isEvicted(userId, claim)) onEvicted();
  }, 5_000);

  return () => {
    window.clearInterval(poll);
    unsubscribe();
  };
}
