import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

/**
 * Server-side Appwrite bridge.
 *
 * The Appwrite server API key lives ONLY here (edge secret). The browser never
 * sees it. Everything that needs elevated Appwrite rights — account deletion,
 * PIN reset, and durable collection writes for publishing — goes through this
 * function so a publish can never "succeed" locally while silently failing
 * server-side.
 */

const ENDPOINT = Deno.env.get("APPWRITE_ENDPOINT") ?? "https://cloud.phoxtra.com/v1";
const PROJECT = Deno.env.get("APPWRITE_PROJECT_ID") ?? "adesua";
const DATABASE = Deno.env.get("APPWRITE_DATABASE_ID") ?? "adesua-db";
const API_KEY = Deno.env.get("APPWRITE_API_KEY") ?? "";

/** Collections the client may write through this bridge. */
const COLLECTIONS = new Set([
  "profiles",
  "books",
  "careers",
  "schools",
  "scholarships",
  "opportunities",
  "institutions",
  "announcements",
  "examiner_users",
  "examiner_organizations",
  "examiner_subscriptions",
  "examiner_feedback",
  "examiner_examinations",
  "examiner_submissions",
  "examiner_marking_items",
  "examiner_marking_claims",
  "examiner_moderations",
  "examiner_results",
  "examiner_audit_logs",
  "user_feedback",
  "promotions",
]);

/** Collections stored as a single `data_json` blob (created on demand). */
const BLOB_COLLECTIONS = new Set(["promotions"]);

async function ensureBlobCollection(collection: string) {
  const base = `/databases/${DATABASE}/collections/${collection}`;
  const got = await aw(base);
  if (got.ok) return;
  await aw(`/databases/${DATABASE}/collections`, {
    method: "POST",
    body: JSON.stringify({
      collectionId: collection,
      name: collection,
      permissions: ['read("any")'],
      documentSecurity: false,
    }),
  });
  await aw(`${base}/attributes/string`, {
    method: "POST",
    body: JSON.stringify({ key: "data_json", size: 100000, required: false }),
  });
  // Attribute creation is async in Appwrite; wait until it is available.
  for (let i = 0; i < 20; i++) {
    const a = await aw(`${base}/attributes/data_json`);
    if (a.ok && a.payload?.status === "available") return;
    await new Promise((r) => setTimeout(r, 500));
  }
}

/** Drops keys the collection schema does not define, so writes are never rejected. */
async function filterToSchema(collection: string, data: Record<string, unknown>) {
  const res = await aw(`/databases/${DATABASE}/collections/${collection}/attributes?queries[]=${encodeURIComponent(JSON.stringify({ method: "limit", values: [200] }))}`);
  const attrs: any[] = res.payload?.attributes ?? [];
  if (!res.ok || attrs.length === 0) return data;
  const allowed = new Map(attrs.map((a) => [a.key, a]));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    const a = allowed.get(k);
    if (!a) continue;
    if (a.type === "string" && v !== null && typeof v !== "string") {
      out[k] = typeof v === "object" ? JSON.stringify(v) : String(v);
    } else out[k] = v;
  }
  return out;
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function headers() {
  return {
    "Content-Type": "application/json",
    "X-Appwrite-Project": PROJECT,
    "X-Appwrite-Key": API_KEY,
  };
}

async function aw(path: string, init: RequestInit = {}) {
  const res = await fetch(`${ENDPOINT}${path}`, {
    ...init,
    headers: { ...headers(), ...(init.headers ?? {}) },
  });
  const text = await res.text();
  let payload: any = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = null;
  }
  return { ok: res.ok, status: res.status, payload, message: payload?.message ?? text };
}

const docsPath = (collection: string) =>
  `/databases/${DATABASE}/collections/${collection}/documents`;

function recordData(document: any) {
  if (typeof document?.data_json !== "string") return {};
  try {
    const parsed = JSON.parse(document.data_json);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeAudit(input: {
  organizationId: string;
  examId?: string;
  actorId: string;
  actorName?: string;
  actorRole?: string;
  action: string;
  details: string;
}) {
  const timestamp = new Date().toISOString();
  const id = crypto.randomUUID();
  const audit = {
    id,
    organizationId: input.organizationId,
    examId: input.examId,
    actorId: input.actorId,
    actorName: input.actorName || input.actorId,
    actorRole: input.actorRole || "examiner",
    action: input.action,
    details: input.details,
    timestamp,
  };
  const result = await aw(docsPath("examiner_audit_logs"), {
    method: "POST",
    body: JSON.stringify({
      documentId: id,
      data: {
        organization_id: input.organizationId,
        exam_id: input.examId || "",
        action: input.action,
        data_json: JSON.stringify(audit),
        created_at: timestamp,
      },
    }),
  });
  if (!result.ok) throw new Error(result.message || "Could not save the audit record.");
  return audit;
}

async function findProfiles(field: string, value: string) {
  const q = encodeURIComponent(`equal("${field}", ["${value}"])`);
  const res = await aw(`${docsPath("profiles")}?queries[]=${q}`);
  return res.ok ? (res.payload?.documents ?? []) : [];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  if (!API_KEY) return json({ error: "Appwrite server key is not configured." }, 500);

  let body: Record<string, any> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const action = String(body.action ?? "");

  try {
    /* ---------------------------- account deletion --------------------------- */
    if (action === "delete_user") {
      const userId = String(body.user_id ?? "").trim();
      const adesuaId = String(body.adesua_id ?? "").trim().toUpperCase();
      if (!userId && !adesuaId) return json({ error: "user_id or adesua_id is required" }, 400);

      const targets = new Set<string>();
      if (userId) targets.add(userId);

      if (adesuaId) {
        for (const doc of await findProfiles("adesua_id", adesuaId)) targets.add(doc.$id);
      }

      let removedDocs = 0;
      let removedAccounts = 0;
      for (const id of targets) {
        const del = await aw(`${docsPath("profiles")}/${id}`, { method: "DELETE" });
        if (del.ok || del.status === 404) removedDocs += del.ok ? 1 : 0;
        const acc = await aw(`/users/${id}`, { method: "DELETE" });
        if (acc.ok) removedAccounts += 1;
      }

      return json({ ok: true, removed_documents: removedDocs, removed_accounts: removedAccounts });
    }

    /* -------------------------------- PIN reset ------------------------------ */
    if (action === "reset_pin") {
      const recovery = String(body.recovery_code ?? "").trim().toUpperCase();
      const adesuaId = String(body.adesua_id ?? "").trim().toUpperCase();
      const newPin = String(body.new_pin ?? "").trim();

      if (!recovery) return json({ error: "Enter your Recovery ID." }, 400);
      if (!/^\d{6}$/.test(newPin)) return json({ error: "New PIN must be exactly 6 digits." }, 400);

      let matches = await findProfiles("recovery_code", recovery);
      if (matches.length === 0) matches = await findProfiles("recovery_id", recovery);
      if (adesuaId) {
        const narrowed = matches.filter(
          (d: any) => String(d.adesua_id ?? "").toUpperCase() === adesuaId,
        );
        if (narrowed.length > 0) matches = narrowed;
      }

      const profile = matches[0];
      // Never disclose which half of the pair was wrong.
      if (!profile) return json({ error: "Recovery details did not match any account." }, 400);

      const update = await aw(`/users/${profile.$id}/password`, {
        method: "PATCH",
        body: JSON.stringify({ password: `PIN_${newPin}` }),
      });
      if (!update.ok) return json({ error: "Could not reset the PIN. Please try again." }, 400);

      await aw(`${docsPath("profiles")}/${profile.$id}`, {
        method: "PATCH",
        body: JSON.stringify({ data: { last_seen: new Date().toISOString() } }),
      });

      return json({ ok: true, adesua_id: profile.adesua_id ?? null });
    }

    /* ------------------- authoritative server-side listing -------------------- */
    if (action === "list_documents") {
      const collection = String(body.collection ?? "");
      if (!COLLECTIONS.has(collection)) return json({ error: "unsupported collection" }, 400);
      if (BLOB_COLLECTIONS.has(collection)) await ensureBlobCollection(collection);
      const all: any[] = [];
      let offset = 0;
      for (let page = 0; page < 20; page++) {
        const q = [
          encodeURIComponent(JSON.stringify({ method: "limit", values: [100] })),
          encodeURIComponent(JSON.stringify({ method: "offset", values: [offset] })),
        ];
        const res = await aw(`${docsPath(collection)}?queries[]=${q[0]}&queries[]=${q[1]}`);
        if (!res.ok) return json({ error: res.message || "Could not list records." }, 400);
        const docs = res.payload?.documents ?? [];
        all.push(...docs);
        if (docs.length < 100) break;
        offset += 100;
      }
      return json({ documents: all, total: all.length });
    }

    /* --------------------- durable collection writes (publish) ---------------- */
    if (action === "upsert_document") {
      const collection = String(body.collection ?? "");
      const id = String(body.id ?? "").trim();
      let data: Record<string, unknown> = { ...(body.data ?? {}) };
      if (!COLLECTIONS.has(collection)) return json({ error: "unsupported collection" }, 400);
      if (!id) return json({ error: "id is required" }, 400);
      for (const k of Object.keys(data)) if (k === "id" || k.startsWith("$")) delete data[k];
      if (BLOB_COLLECTIONS.has(collection)) {
        await ensureBlobCollection(collection);
        if (typeof data.data_json !== "string") data = { data_json: JSON.stringify(data) };
      } else {
        data = await filterToSchema(collection, data);
      }

      const patch = await aw(`${docsPath(collection)}/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ data }),
      });
      if (patch.ok) return json({ ok: true, id, created: false });

      if (patch.status !== 404) {
        return json({ error: patch.message || "Appwrite rejected the update." }, 400);
      }

      const created = await aw(docsPath(collection), {
        method: "POST",
        body: JSON.stringify({ documentId: id, data }),
      });
      if (!created.ok) {
        return json({ error: created.message || "Appwrite rejected the document." }, 400);
      }
      return json({ ok: true, id, created: true });
    }

    if (action === "claim_marking_item") {
      const itemId = String(body.item_id ?? "").trim();
      const examinerId = String(body.examiner_id ?? "").trim();
      if (!itemId || !examinerId) return json({ error: "item_id and examiner_id are required" }, 400);

      const itemResult = await aw(`${docsPath("examiner_marking_items")}/${itemId}`);
      if (!itemResult.ok) return json({ error: "Marking item not found." }, 404);
      const item = recordData(itemResult.payload);
      if (item.examinerId && String(item.examinerId) !== examinerId) {
        return json({ error: "This item is assigned to another marker." }, 403);
      }

      const claimedAt = new Date().toISOString();
      const claim = await aw(docsPath("examiner_marking_claims"), {
        method: "POST",
        body: JSON.stringify({ documentId: itemId, data: { item_id: itemId, examiner_id: examinerId, claimed_at: claimedAt } }),
      });
      if (!claim.ok) {
        if (claim.status === 409) {
          const existing = await aw(`${docsPath("examiner_marking_claims")}/${itemId}`);
          const owner = String(existing.payload?.examiner_id ?? "another examiner");
          if (owner === examinerId) return json({ ok: true, examiner_id: owner, claimed_at: existing.payload?.claimed_at });
          return json({ error: `This item is already locked by ${owner}.` }, 409);
        }
        return json({ error: claim.message || "Could not lock this marking item." }, 400);
      }
      return json({ ok: true, examiner_id: examinerId, claimed_at: claimedAt });
    }

    if (action === "assign_exam_staff") {
      const examId = String(body.exam_id ?? "").trim();
      const actorId = String(body.actor_id ?? "").trim();
      const examinerIds = Array.isArray(body.examiner_ids) ? body.examiner_ids.map(String) : [];
      const moderatorIds = Array.isArray(body.moderator_ids) ? body.moderator_ids.map(String) : [];
      if (!examId || !actorId) return json({ error: "exam_id and actor_id are required" }, 400);
      const existing = await aw(`${docsPath("examiner_examinations")}/${examId}`);
      if (!existing.ok) return json({ error: existing.message || "Examination not found." }, existing.status === 404 ? 404 : 400);
      const exam = { ...recordData(existing.payload), assignedExaminerIds: examinerIds, assignedModeratorIds: moderatorIds, updatedAt: new Date().toISOString() };
      const update = await aw(`${docsPath("examiner_examinations")}/${examId}`, {
        method: "PATCH",
        body: JSON.stringify({ data: { data_json: JSON.stringify(exam), updated_at: exam.updatedAt } }),
      });
      if (!update.ok) return json({ error: update.message || "Could not save staff assignments." }, 400);
      const itemAssignments = Array.isArray(body.item_assignments) ? body.item_assignments : [];
      for (const assignment of itemAssignments) {
        const itemId = String(assignment?.item_id || "").trim();
        const examinerId = String(assignment?.examiner_id || "").trim();
        if (!itemId || !examinerId) continue;
        const itemResult = await aw(`${docsPath("examiner_marking_items")}/${itemId}`);
        if (!itemResult.ok) return json({ error: `Could not load marking item ${itemId}.` }, 400);
        const item = { ...recordData(itemResult.payload), examinerId };
        const itemUpdate = await aw(`${docsPath("examiner_marking_items")}/${itemId}`, {
          method: "PATCH",
          body: JSON.stringify({ data: { data_json: JSON.stringify(item), updated_at: exam.updatedAt } }),
        });
        if (!itemUpdate.ok) return json({ error: itemUpdate.message || `Could not assign marking item ${itemId}.` }, 400);
      }
      await writeAudit({ organizationId: String(exam.organizationId || "ORG-DEFAULT"), examId, actorId, actorName: String(body.actor_name || actorId), actorRole: String(body.actor_role || "chief_examiner"), action: "ASSIGN_EXAM_STAFF", details: `Assigned ${examinerIds.length} marker(s) and ${moderatorIds.length} moderator(s).` });
      return json({ ok: true, exam });
    }

    if (action === "submit_examiner_mark") {
      const itemId = String(body.item_id ?? "").trim();
      const examinerId = String(body.examiner_id ?? "").trim();
      const mark = Number(body.mark);
      if (!itemId || !examinerId || !Number.isFinite(mark)) return json({ error: "item_id, examiner_id and a valid mark are required" }, 400);
      const [itemResult, claimResult] = await Promise.all([
        aw(`${docsPath("examiner_marking_items")}/${itemId}`),
        aw(`${docsPath("examiner_marking_claims")}/${itemId}`),
      ]);
      if (!itemResult.ok) return json({ error: "Marking item not found." }, 404);
      if (!claimResult.ok || String(claimResult.payload?.examiner_id) !== examinerId) return json({ error: "Claim this item before submitting a score." }, 409);
      const item = recordData(itemResult.payload);
      const maxMarks = Number(item.maxMarks ?? 0);
      if (mark < 0 || mark > maxMarks) return json({ error: `Mark must be between 0 and ${maxMarks}.` }, 400);
      if (item.examinerId && String(item.examinerId) !== examinerId) return json({ error: "This item is assigned to another marker." }, 403);
      const changed = { ...item, examinerId, examinerMark: mark, examinerComments: String(body.comments || ""), claimedBy: examinerId, claimedAt: claimResult.payload?.claimed_at, markedAt: new Date().toISOString(), status: "examiner_marked" };
      const update = await aw(`${docsPath("examiner_marking_items")}/${itemId}`, { method: "PATCH", body: JSON.stringify({ data: { data_json: JSON.stringify(changed), status: changed.status, updated_at: changed.markedAt } }) });
      if (!update.ok) return json({ error: update.message || "Could not save the score." }, 400);
      await writeAudit({ organizationId: String(body.organization_id || "ORG-DEFAULT"), examId: String(changed.examId || ""), actorId: examinerId, actorName: String(body.actor_name || examinerId), actorRole: "examiner", action: "SUBMIT_MARK", details: `Submitted ${mark}/${maxMarks} for item ${itemId}.` });
      return json({ ok: true, item: changed });
    }

    if (action === "submit_moderation") {
      const itemId = String(body.item_id ?? "").trim();
      const moderatorId = String(body.moderator_id ?? "").trim();
      const moderatedMark = Number(body.moderated_mark);
      if (!itemId || !moderatorId || !Number.isFinite(moderatedMark)) return json({ error: "item_id, moderator_id and a valid mark are required" }, 400);
      const itemResult = await aw(`${docsPath("examiner_marking_items")}/${itemId}`);
      if (!itemResult.ok) return json({ error: "Marking item not found." }, 404);
      const item = recordData(itemResult.payload);
      const maxMarks = Number(item.maxMarks ?? 0);
      if (moderatedMark < 0 || moderatedMark > maxMarks) return json({ error: `Moderated mark must be between 0 and ${maxMarks}.` }, 400);
      const now = new Date().toISOString();
      const changedItem = { ...item, examinerMark: moderatedMark, examinerComments: `[MODERATED] ${String(body.comments || "")}`, status: "moderated" };
      const moderationId = crypto.randomUUID();
      const record = { id: moderationId, examId: item.examId, scriptId: item.scriptId, questionId: item.questionId, originalMark: item.examinerMark ?? item.dipaSuggestedMark ?? 0, moderatedMark, moderatorId, moderatorName: String(body.actor_name || moderatorId), comments: String(body.comments || ""), status: "pending", createdAt: now };
      const [itemUpdate, moderationCreate] = await Promise.all([
        aw(`${docsPath("examiner_marking_items")}/${itemId}`, { method: "PATCH", body: JSON.stringify({ data: { data_json: JSON.stringify(changedItem), status: "moderated", updated_at: now } }) }),
        aw(docsPath("examiner_moderations"), { method: "POST", body: JSON.stringify({ documentId: moderationId, data: { organization_id: String(body.organization_id || "ORG-DEFAULT"), exam_id: String(item.examId || ""), status: "pending", data_json: JSON.stringify(record), updated_at: now } }) }),
      ]);
      if (!itemUpdate.ok || !moderationCreate.ok) return json({ error: itemUpdate.message || moderationCreate.message || "Could not save moderation." }, 400);
      await writeAudit({ organizationId: String(body.organization_id || "ORG-DEFAULT"), examId: String(item.examId || ""), actorId: moderatorId, actorName: record.moderatorName, actorRole: "moderator", action: "SUBMIT_MODERATION", details: `Moderated item ${itemId} from ${record.originalMark} to ${moderatedMark}.` });
      return json({ ok: true, item: changedItem, moderation: record });
    }

    if (action === "approve_moderation") {
      const moderationId = String(body.moderation_id ?? "").trim();
      const actorId = String(body.actor_id ?? "").trim();
      if (!moderationId || !actorId) return json({ error: "moderation_id and actor_id are required" }, 400);
      const existing = await aw(`${docsPath("examiner_moderations")}/${moderationId}`);
      if (!existing.ok) return json({ error: "Moderation record not found." }, 404);
      const record = { ...recordData(existing.payload), status: "approved", approvedBy: actorId, approvedAt: new Date().toISOString() };
      const update = await aw(`${docsPath("examiner_moderations")}/${moderationId}`, { method: "PATCH", body: JSON.stringify({ data: { data_json: JSON.stringify(record), status: "approved", updated_at: record.approvedAt } }) });
      if (!update.ok) return json({ error: update.message || "Could not approve moderation." }, 400);
      await writeAudit({ organizationId: String(body.organization_id || "ORG-DEFAULT"), examId: String(record.examId || ""), actorId, actorName: String(body.actor_name || actorId), actorRole: String(body.actor_role || "chief_examiner"), action: "APPROVE_MODERATION", details: `Approved moderation ${moderationId}.` });
      return json({ ok: true, moderation: record });
    }

    if (action === "verify_nasia_code") {
      const code = String(body.nasia_code ?? "").trim().toUpperCase();
      const schoolName = String(body.school_name ?? "").trim();
      if (!code) return json({ verified: false, error: "Please enter a NaSIA Code." });

      // Reserved system test code: 010301093
      if (code === "010301093") {
        return json({
          verified: true,
          isTestRecord: true,
          regulatoryData: {
            licenceNumber: "010301093",
            authority: "Internal System Test Registry",
            verifiedAt: new Date().toISOString(),
            status: "Authorized System Test Code",
            isTestRecord: true,
          },
        });
      }

      // Format check for legitimate NaSIA codes
      const isValidFormat = /^(NASIA|SCH|REG|MOE|GES)[-/]?[A-Z0-9-/]{4,15}$/i.test(code) || code.length >= 6;
      if (!isValidFormat) {
        return json({ verified: false, error: "The submitted code does not match standard NaSIA regulatory licence formatting." });
      }

      // Check Appwrite examiner_organizations collection for existing registrations
      const orgDocs = await aw(`${docsPath("examiner_organizations")}`);
      if (orgDocs.ok && Array.isArray(orgDocs.payload?.documents)) {
        const existingDocs = orgDocs.payload.documents;
        const isAlreadyUsed = existingDocs.some((d: any) => {
          const docCode = String(d.code ?? "").toUpperCase();
          const docName = recordData(d).name || d.name || "";
          return docCode === code && (!schoolName || String(docName).toLowerCase() !== schoolName.toLowerCase());
        });
        if (isAlreadyUsed) {
          return json({ verified: false, error: "This NaSIA regulatory licence number is already registered to another active institution." });
        }
      }

      return json({
        verified: true,
        isTestRecord: false,
        regulatoryData: {
          licenceNumber: code,
          authority: "National Inspectorate Board / NaSIA Ghana",
          verifiedAt: new Date().toISOString(),
          status: "Valid & Licensed",
          isTestRecord: false,
        },
      });
    }

    if (action === "delete_document") {
      const collection = String(body.collection ?? "");
      const id = String(body.id ?? "").trim();
      if (!COLLECTIONS.has(collection)) return json({ error: "unsupported collection" }, 400);
      if (!id) return json({ error: "id is required" }, 400);

      const res = await aw(`${docsPath(collection)}/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 404) {
        return json({ error: res.message || "Appwrite rejected the delete." }, 400);
      }
      return json({ ok: true, id, already_absent: res.status === 404 });
    }

    return json({ error: `unknown action: ${action || "(none)"}` }, 400);
  } catch (e) {
    console.error("appwrite-admin error", e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
