import { callAdminFn } from "./store";
import { normalizeAdesuaId, normalizeRecoveryCode } from "./id-generator";

/**
 * Privileged Appwrite operations. The Appwrite server API key is NEVER shipped
 * to the browser: every call below goes through the `appwrite-admin` edge
 * function, which holds the key as a server secret.
 */

/** Deletes the Appwrite auth account and profile document for a learner. */
export async function deleteAppwriteUserAccount(
  userId: string,
  adesuaId?: string,
): Promise<boolean> {
  try {
    await callAdminFn("appwrite-admin", {
      action: "delete_user",
      user_id: userId,
      adesua_id: adesuaId ? normalizeAdesuaId(adesuaId) : null,
    });
    return true;
  } catch (err) {
    console.error("Appwrite account deletion failed:", err);
    return false;
  }
}

/** Resets a learner PIN from their Recovery ID. */
export async function resetPinWithRecoveryCodeServer(
  recoveryCode: string,
  newPin: string,
  adesuaId?: string,
): Promise<{ ok: boolean; error?: string }> {
  const cleanRec = normalizeRecoveryCode(recoveryCode);
  if (!cleanRec) return { ok: false, error: "Please enter your Recovery ID." };
  if (!/^\d{6}$/.test(newPin)) return { ok: false, error: "New PIN must be 6 numeric digits." };

  try {
    await callAdminFn("appwrite-admin", {
      action: "reset_pin",
      recovery_code: cleanRec,
      adesua_id: adesuaId ? normalizeAdesuaId(adesuaId) : null,
      new_pin: newPin,
    });
    return { ok: true };
  } catch (err: any) {
    return { ok: false, error: err?.message || "Failed to reset PIN." };
  }
}

/** Durable, server-side document write used by every publish path. */
export async function appwriteUpsertDocument(
  collection: string,
  id: string,
  data: Record<string, unknown>,
): Promise<void> {
  await callAdminFn("appwrite-admin", {
    action: "upsert_document",
    collection,
    id,
    data,
  });
}

/** Durable, server-side document delete used by every unpublish/remove path. */
export async function appwriteDeleteDocument(collection: string, id: string): Promise<void> {
  await callAdminFn("appwrite-admin", {
    action: "delete_document",
    collection,
    id,
  });
}
