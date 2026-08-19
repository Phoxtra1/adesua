import { json, preflight, serviceClient } from "../_shared/admin.ts";

/**
 * Read-only administrative dataset. RLS keeps these rows invisible to learners
 * on the client; the console reads them through this privileged endpoint instead
 * of relying on an is_admin(auth.uid()) session.
 */
Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;

  try {
    const admin = serviceClient();

    const [profiles, roles, audit, notifications, announcements, docs, submissions, counts] = await Promise.all([
      admin.from("profiles").select("*").order("created_at", { ascending: false }),
      admin.from("user_roles").select("user_id, role"),
      admin.from("audit_log").select("*").order("created_at", { ascending: false }).limit(200),
      admin.from("notifications").select("*").order("created_at", { ascending: false }).limit(300),
      admin.from("announcements").select("*").order("created_at", { ascending: false }),
      admin.from("verification_docs").select("*").order("uploaded_at", { ascending: false }),
      admin
        .from("activity_submissions")
        .select("id, user_id, book_id, category, category_label, level, activity_type, topic, case_incident, evaluation, score, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      Promise.all([
        admin.from("profiles").select("id, status, online, created_at"),
        admin.from("books").select("id, status"),
        admin.from("careers").select("id, published"),
        admin.from("schools").select("id, published"),
        admin.from("scholarships").select("id, published"),
        admin.from("announcements").select("id, status"),
        admin.from("assessments").select("id"),
        admin.from("progress").select("completed_lessons"),
        admin.from("institutions").select("id"),
        admin.from("subscriptions").select("id, status"),
      ]),
    ]);

    const [p, books, careers, schools, scholarships, anns, assess, progress, insts, subs] = counts;

    const rows = p.data ?? [];
    const since = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const by = (s: string) => rows.filter((r: { status: string }) => r.status === s).length;

    // Signed URLs so admins can open private verification uploads.
    const signedDocs: Record<string, { id: string; name: string; path: string; url: string | null; uploadedAt: string }[]> = {};
    for (const d of docs.data ?? []) {
      const { data: signed } = await admin.storage
        .from("verification")
        .createSignedUrl(d.file_path, 60 * 60);
      (signedDocs[d.user_id] ??= []).push({
        id: d.id,
        name: d.file_name || d.file_path,
        path: d.file_path,
        url: signed?.signedUrl ?? null,
        uploadedAt: d.uploaded_at,
      });
    }

    return json({
      ok: true,
      profiles: profiles.data ?? [],
      roles: roles.data ?? [],
      audit: audit.data ?? [],
      notifications: notifications.data ?? [],
      announcements: announcements.data ?? [],
      documents: signedDocs,
      metrics: {
        total_users: rows.length,
        pending_users: by("pending"),
        info_requested: by("info_requested"),
        approved_users: by("approved"),
        suspended_users: by("suspended"),
        online_users: rows.filter((r: { online: boolean }) => r.online).length,
        new_users_7d: rows.filter((r: { created_at: string }) => Date.parse(r.created_at) > since).length,
        books_total: (books.data ?? []).length,
        books_published: (books.data ?? []).filter((b: { status: string }) => b.status === "published").length,
        careers_published: (careers.data ?? []).filter((c: { published: boolean }) => c.published).length,
        schools_published: (schools.data ?? []).filter((c: { published: boolean }) => c.published).length,
        scholarships_published: (scholarships.data ?? []).filter((c: { published: boolean }) => c.published).length,
        announcements_published: (anns.data ?? []).filter((a: { status: string }) => a.status === "published").length,
        unread_admin_notifications: (notifications.data ?? []).filter(
          (n: { to_admin: boolean; read: boolean }) => n.to_admin && !n.read,
        ).length,
        assessments_taken: (assess.data ?? []).length,
        lessons_completed: (progress.data ?? []).reduce(
          (sum: number, r: { completed_lessons: number }) => sum + (r.completed_lessons ?? 0),
          0,
        ),
        institutions_total: (insts.data ?? []).length,
        active_subscriptions: (subs.data ?? []).filter((s: { status: string }) => s.status === "active").length,
      },
    });
  } catch (e) {
    console.error(e);
    return json({ error: e instanceof Error ? e.message : "unexpected error" }, 500);
  }
});
