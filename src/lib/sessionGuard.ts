import { supabase } from "@/integrations/supabase/client";

/**
 * Single active session enforcement.
 *
 * Rule: the NEWEST sign-in always wins. When a device signs in it claims the
 * account by writing its own session id into `active_sessions`. Only devices
 * that previously held a successful claim and then see the row change to a
 * different session id are signed out.
 *
 * Deliberate safeguards against wrongful self sign-out:
 *  - never evict before this device has claimed the account
 *  - never evict when the claim write failed (offline / RLS / transient error)
 *  - never evict on a row whose `last_seen` is not newer than our own claim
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
    const { error } = await supabase.from("active_sessions").upsert(
      {
        user_id: userId,
        session_id: sessionId,
        device: deviceLabel(),
        last_seen: new Date(at).toISOString(),
      },
      { onConflict: "user_id" },
    );
    // A failed claim means enforcement stays off for this device: better to
    // stay signed in than to sign out a legitimate user.
    return { ok: !error, at, sessionId };
  } catch {
    return { ok: false, at, sessionId };
  }
}

/**
 * Returns true only when a *different* device took the account after our claim.
 */
export async function isEvicted(userId: string, claim: Claim): Promise<boolean> {
  if (!claim.ok) return false;
  const { data, error } = await supabase
    .from("active_sessions")
    .select("session_id,last_seen")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return false;
  if (data.session_id === claim.sessionId) return false;
  const rowAt = data.last_seen ? new Date(data.last_seen).getTime() : 0;
  // Tolerate small clock skew between this browser and the server.
  return rowAt > claim.at + 2000;
}

/** Watch for another device claiming the account. Returns a disposer. */
export function watchSession(userId: string, claim: Claim, onEvicted: () => void) {
  if (!claim.ok) return () => {};

  const channel = supabase
    .channel(`adesua-session-${userId}-${claim.sessionId}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "active_sessions", filter: `user_id=eq.${userId}` },
      (payload: any) => {
        const row = payload.new as { session_id?: string; last_seen?: string } | null;
        if (!row?.session_id || row.session_id === claim.sessionId) return;
        const rowAt = row.last_seen ? new Date(row.last_seen).getTime() : Date.now();
        if (rowAt > claim.at + 2000) onEvicted();
      },
    )
    .subscribe();

  // Safety net for missed events (sleep, offline, socket drop).
  const poll = window.setInterval(async () => {
    if (await isEvicted(userId, claim)) onEvicted();
  }, 60_000);

  return () => {
    window.clearInterval(poll);
    void supabase.removeChannel(channel);
  };
}
