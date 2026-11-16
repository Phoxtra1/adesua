import { callerId, json, preflight, serviceClient } from "../_shared/admin.ts";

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
    const actor = await callerId(req);
    if (!actor) return json({ error: "Administrator sign-in required." }, 401);
    const { data: adminRole, error: roleError } = await admin
      .from("user_roles")
      .select("id")
      .eq("user_id", actor)
      .eq("role", "admin")
      .maybeSingle();
    if (roleError) return json({ error: "Administrator permissions could not be verified." }, 500);
    if (!adminRole) return json({ error: "Administrator sign-in required." }, 403);

    const body = await req.json().catch(() => ({} as Record<string, unknown>));

    // ---- Billing / webhook observability view (admin console) ----
    if (body?.action === "billing") {
      const [events, payments, subs, profs] = await Promise.all([
        admin
          .from("paystack_webhook_events")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        admin
          .from("payments")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(100),
        admin
          .from("subscriptions")
          .select("id, user_id, plan, status, provider, provider_ref, period_start, period_end, updated_at")
          .order("updated_at", { ascending: false })
          .limit(100),
        admin.from("profiles").select("id, name, email"),
      ]);

      const who = new Map<string, { name: string; email: string | null }>(
        (profs.data ?? []).map((p: { id: string; name: string; email: string | null }) => [
          p.id,
          { name: p.name, email: p.email },
        ]),
      );

      const named = <T extends { user_id?: string | null }>(rows: T[]) =>
        rows.map((r) => ({
          ...r,
          learner_name: r.user_id ? (who.get(r.user_id)?.name ?? "Unknown learner") : "—",
          learner_email: r.user_id ? (who.get(r.user_id)?.email ?? null) : null,
        }));

      const eventRows = named((events.data ?? []) as any[]);
      return json({
        ok: true,
        events: eventRows,
        payments: named((payments.data ?? []) as any[]),
        subscriptions: named((subs.data ?? []) as any[]),
        summary: {
          events: eventRows.length,
          invalid_signatures: eventRows.filter((e: any) => !e.signature_valid).length,
          subscriptions_updated: eventRows.filter((e: any) => e.subscription_updated).length,
          successful_payments: (payments.data ?? []).filter((p: any) => p.status === "success").length,
          pending_payments: (payments.data ?? []).filter((p: any) => p.status === "pending").length,
          active_subscriptions: (subs.data ?? []).filter((s: any) => s.status === "active").length,
        },
      });
    }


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

    // ---- Real competency analytics (Dipa Challenge / Apply It) ----
    type Sub = {
      id: string;
      user_id: string;
      category: string;
      category_label: string;
      level: string;
      activity_type: string;
      topic: string;
      case_incident: string;
      evaluation: string;
      score: number | null;
      created_at: string;
    };
    const subsRows = (submissions.data ?? []) as Sub[];
    const nameById = new Map<string, string>(
      (profiles.data ?? []).map((r: { id: string; name: string }) => [r.id, r.name]),
    );

    const avg = (xs: number[]) =>
      xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;

    const catMap = new Map<string, Sub[]>();
    for (const s of subsRows) (catMap.get(s.category) ?? catMap.set(s.category, []).get(s.category)!).push(s);

    const competencyCategories = [...catMap.entries()].map(([key, list]) => {
      const scored = list.filter((s) => typeof s.score === "number").map((s) => s.score as number);
      const clues = new Map<string, number>();
      for (const s of list) {
        const c = (s.case_incident || s.topic || "").trim();
        if (c) clues.set(c, (clues.get(c) ?? 0) + 1);
      }
      const topClue = [...clues.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      return {
        key,
        label: list[0]?.category_label || key,
        accuracy: avg(scored),
        submissions: list.length,
        graded: scored.length,
        topClue,
      };
    }).sort((a, b) => b.submissions - a.submissions);

    const levelMap = new Map<string, Sub[]>();
    for (const s of subsRows) (levelMap.get(s.level) ?? levelMap.set(s.level, []).get(s.level)!).push(s);
    const competencyLevels = [...levelMap.entries()].map(([level, list]) => ({
      level,
      learners: new Set(list.map((s) => s.user_id)).size,
      submissions: list.length,
      avgScore: avg(list.filter((s) => typeof s.score === "number").map((s) => s.score as number)),
    })).sort((a, b) => b.submissions - a.submissions);

    const allScores = subsRows
      .filter((s) => typeof s.score === "number")
      .map((s) => s.score as number);

    const recentSubmissions = subsRows.slice(0, 12).map((s) => ({
      id: s.id,
      learner: nameById.get(s.user_id) ?? "Learner",
      level: s.level,
      category: s.category_label || s.category,
      activityType: s.activity_type,
      topic: s.topic || s.case_incident,
      score: s.score,
      evaluation: (s.evaluation || "").slice(0, 220),
      at: s.created_at,
    }));

    return json({
      ok: true,
      profiles: profiles.data ?? [],
      roles: roles.data ?? [],
      audit: audit.data ?? [],
      notifications: notifications.data ?? [],
      announcements: announcements.data ?? [],
      documents: signedDocs,
      competency: {
        categories: competencyCategories,
        levels: competencyLevels,
        recent: recentSubmissions,
        totalSubmissions: subsRows.length,
        gradedSubmissions: allScores.length,
        averageAccuracy: avg(allScores),
        activeLearners: new Set(subsRows.map((s) => s.user_id)).size,
      },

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
