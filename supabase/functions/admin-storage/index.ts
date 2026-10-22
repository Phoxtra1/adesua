import { json, preflight, readBody, serviceClient, corsHeaders } from "../_shared/admin.ts";

const BUCKETS = new Set(["covers", "materials"]);
const LEGACY_BUCKETS = ["covers", "materials", "verification", "avatars", "portfolio", "institution-branding"];
const CHUNK_SIZE = 5 * 1024 * 1024;
const MAX_FILE_SIZE = 200 * 1024 * 1024;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function appwriteHeaders() {
  const endpoint = Deno.env.get("APPWRITE_ENDPOINT") ?? "https://cloud.phoxtra.com/v1";
  const project = Deno.env.get("APPWRITE_PROJECT_ID") ?? "adesua";
  const apiKey = Deno.env.get("APPWRITE_API_KEY") ?? "";
  if (!apiKey) throw new Error("Appwrite server key is not configured.");
  return { endpoint, project, apiKey };
}

async function appwriteRequest(url: string, headers: Record<string, string>, init: RequestInit = {}) {
  const response = await fetch(url, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
  const text = await response.text();
  let payload: any = null;
  try { payload = text ? JSON.parse(text) : null; } catch { payload = null; }
  return { response, payload, message: payload?.message || payload?.error || text || response.statusText };
}

async function verifyAdmin(jwt: string, endpoint: string, project: string, apiKey: string) {
  if (!jwt) throw new Error("Your Appwrite session is missing. Sign in again while online.");
  const identity = await appwriteRequest(
    `${endpoint}/account`,
    { "X-Appwrite-Project": project, "X-Appwrite-JWT": jwt },
  );
  if (!identity.response.ok || !identity.payload?.$id) {
    throw new Error("Your Appwrite session is invalid or expired. Sign in again while online.");
  }

  const headers = { "X-Appwrite-Project": project, "X-Appwrite-Key": apiKey };
  const database = Deno.env.get("APPWRITE_DATABASE_ID") ?? "adesua-db";
  const userId = String(identity.payload.$id);
  const profile = await appwriteRequest(
    `${endpoint}/databases/${encodeURIComponent(database)}/collections/profiles/documents/${encodeURIComponent(userId)}`,
    headers,
  );
  const profileData = profile.response.ok ? profile.payload : {};
  const role = String(profileData?.account_type ?? profileData?.role ?? profileData?.user_type ?? "").toLowerCase();
  const status = String(profileData?.status ?? "active").toLowerCase();
  if (["admin", "super_admin", "superadmin"].includes(role) && !["disabled", "suspended", "rejected"].includes(status)) {
    return { userId, email: identity.payload.email ?? "" };
  }

  // Some legacy administrators are stored in admin_credentials rather than profiles.
  const query = encodeURIComponent(JSON.stringify({
    method: "equal",
    attribute: "user_id",
    values: [userId],
  }));
  const credentials = await appwriteRequest(
    `${endpoint}/databases/${encodeURIComponent(database)}/collections/admin_credentials/documents?queries[]=${query}`,
    headers,
  );
  const docs = credentials.response.ok ? credentials.payload?.documents ?? [] : [];
  const adminRecord = docs.find((doc: any) =>
    String(doc?.status ?? "active").toLowerCase() === "active" &&
    String(doc?.role ?? "admin").toLowerCase().includes("admin")
  );
  if (!adminRecord) throw new Error("Only an active Adesua administrator can upload learning materials.");
  return { userId, email: identity.payload.email ?? "" };
}

async function uploadToAppwrite(
  endpoint: string,
  project: string,
  apiKey: string,
  bucket: string,
  fileId: string,
  file: File,
  totalSize: number,
  start: number,
  chunkNumber: number,
) {
  const url = `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files`;
  const headers = { "X-Appwrite-Project": project, "X-Appwrite-Key": apiKey };
  const endExclusive = start + file.size;
  const form = new FormData();
  form.append("fileId", fileId);
  form.append("file", file, file.name);
  if (chunkNumber === 0) form.append("permissions[]", 'read("any")');

  const requestHeaders: Record<string, string> = { ...headers };
  if (totalSize > CHUNK_SIZE) {
    requestHeaders["X-Appwrite-ID"] = fileId;
    requestHeaders["X-Appwrite-Chunk-Number"] = String(chunkNumber);
    requestHeaders["Content-Range"] = `bytes ${start}-${endExclusive - 1}/${totalSize}`;
  }

  const result = await appwriteRequest(url, requestHeaders, { method: "POST", body: form });
  if (!result.response.ok) {
    throw new Error(`Appwrite Storage rejected chunk ${chunkNumber + 1} (${result.response.status}): ${result.message}`);
  }
  return result.payload;
}

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  try {
    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("multipart/form-data")) {
      // Preserve the existing signed URL and delete actions used by other
      // storage consumers. Only the new upload_appwrite action uses the
      // Appwrite-admin upload path below.
      const admin = serviceClient();
      const body = await readBody<Record<string, unknown>>(req);
      const action = String(body.action ?? "upload_url").toLowerCase();
      const bucket = String(body.bucket ?? "covers");
      if (!LEGACY_BUCKETS.includes(bucket)) return json({ error: "invalid bucket" }, 400);
      const rawPath = String(body.path ?? "").replace(/^\\/+/, "");
      if (!rawPath || rawPath.includes("..")) return json({ error: "invalid path" }, 400);

      if (action === "upload_url") {
        const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(rawPath);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, bucket, path: rawPath, signedUrl: data.signedUrl, token: data.token });
      }
      if (action === "read_url") {
        const expiresIn = Number(body.expires_in ?? 60 * 60 * 24 * 365);
        const { data, error } = await admin.storage.from(bucket).createSignedUrl(rawPath, expiresIn);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, bucket, path: rawPath, url: data.signedUrl });
      }
      if (action === "delete") {
        const { error } = await admin.storage.from(bucket).remove([rawPath]);
        if (error) return json({ error: error.message }, 400);
        return json({ ok: true, deleted: rawPath });
      }
      return json({ error: "invalid action" }, 400);
    }

    const incoming = await req.formData();
    const action = String(incoming.get("action") ?? "").toLowerCase();
    const bucket = String(incoming.get("bucket") ?? "materials");
    const fileId = String(incoming.get("fileId") ?? "").trim();
    const jwt = String(incoming.get("appwriteJwt") ?? "");
    const file = incoming.get("file");
    const totalSize = Number(incoming.get("totalSize") ?? (file instanceof File ? file.size : 0));
    const start = Number(incoming.get("start") ?? 0);
    const chunkNumber = Number(incoming.get("chunkNumber") ?? 0);

    if (action !== "upload_appwrite") return json({ error: "Invalid storage action." }, 400);
    if (!BUCKETS.has(bucket)) return json({ error: "Invalid storage bucket." }, 400);
    if (!fileId || fileId.length > 36 || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(fileId)) {
      return json({ error: "Invalid file ID." }, 400);
    }
    if (!(file instanceof File) || file.size <= 0) return json({ error: "Choose a non-empty file chunk." }, 400);
    if (!Number.isSafeInteger(totalSize) || totalSize < file.size || totalSize > MAX_FILE_SIZE) {
      return json({ error: "Files must be 200 MB or smaller." }, 413);
    }
    if (!Number.isSafeInteger(start) || start < 0 || start + file.size > totalSize ||
        !Number.isSafeInteger(chunkNumber) || chunkNumber < 0) {
      return json({ error: "Invalid upload chunk range." }, 400);
    }
    if ((totalSize <= CHUNK_SIZE && (start !== 0 || file.size !== totalSize || chunkNumber !== 0)) ||
        (totalSize > CHUNK_SIZE && (file.size > CHUNK_SIZE || start !== chunkNumber * CHUNK_SIZE))) {
      return json({ error: "Upload chunk sequence is invalid." }, 400);
    }

    const { endpoint, project, apiKey } = appwriteHeaders();
    const admin = await verifyAdmin(jwt, endpoint, project, apiKey);
    const stored = await uploadToAppwrite(endpoint, project, apiKey, bucket, fileId, file, totalSize, start, chunkNumber);
    if (start + file.size < totalSize) {
      return json({ ok: true, $id: fileId, bucketId: bucket, uploadedBytes: start + file.size, totalSize });
    }
    if (!stored?.$id) throw new Error("Appwrite completed without returning a file ID.");

    const url = `${endpoint}/storage/buckets/${encodeURIComponent(bucket)}/files/${encodeURIComponent(stored.$id)}/view?project=${encodeURIComponent(project)}`;
    console.log(`Admin ${admin.userId} uploaded ${bucket}/${stored.$id} (${totalSize} bytes)`);
    return json({ $id: stored.$id, bucketId: bucket, name: stored.name || file.name, size: stored.sizeOriginal ?? totalSize, url });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Unexpected storage upload failure.";
    console.error("Admin Appwrite upload failed:", message);
    return json({ error: message }, 400);
  }
});
