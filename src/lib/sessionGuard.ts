import { supabase } from "@/integrations/supabase/client";

/**
 * Single active session enforcement.
 *
 * Every browser tab gets a durable session id. On sign-in the id is written to
 * `active_sessions`, overwriting whatever device held the account before. All
 * other devices watch their row over realtime and sign themselves out as soon
 * as the stored id stops matching their own.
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

/** Take ownership of the account for this device. */
export async function claimSession(userId: string) {
  try {
    await supabase.from("active_sessions").upsert(
      {
        user_id: userId,
        session_id: deviceSessionId(),
        device: deviceLabel(),
        last_seen: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );
  } catch {
    /* offline — enforcement resumes on next successful write */
  }
}

/** Returns true when another device currently owns the account. */
export async function isEvicted(userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from("active_sessions")
    .select("session_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return false;
  return data.session_id !== deviceSessionId();
}

/** Watch for another device claiming the account. Returns a disposer. */
export function watchSession(userId: string, onEvicted: () => void) {
  const mine = deviceSessionId();

  const channel = supabase
    .channel(`adesua-session-${userId}-${mine}`)
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "active_sessions", filter: `user_id=eq.${userId}` },
      (payload: any) => {
        const row = payload.new as { session_id?: string } | null;
        if (row?.session_id && row.session_id !== mine) onEvicted();
      },
    )
    .subscribe();

  // Safety net for missed events (sleep, offline, socket drop).
  const poll = window.setInterval(async () => {
    if (await isEvicted(userId)) onEvicted();
  }, 60_000);

  return () => {
    window.clearInterval(poll);
    void supabase.removeChannel(channel);
  };
}
