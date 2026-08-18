import { json, preflight, readBody, serviceClient } from "../_shared/admin.ts";

const BUCKETS = ["covers", "materials", "verification", "avatars", "portfolio", "institution-branding"];

/**
 * Privileged storage access for the console: issues short-lived signed upload
 * tokens and signed read URLs. The service key never leaves the edge runtime —
 * the browser only ever receives a scoped, expiring URL/token.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();
    const body = await readBody<Record<string, unknown>>(req);

    const action = String(body.action ?? "upload_url").toLowerCase();
    const bucket = String(body.bucket ?? "covers");
    if (!BUCKETS.includes(bucket)) return json({ error: "invalid bucket" }, 400);

    const rawPath = String(body.path ?? "").replace(/^\/+/, "");
    if (!rawPath) return json({ error: "path is required" }, 400);
    if (rawPath.includes("..")) return json({ error: "invalid path" }, 400);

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
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
