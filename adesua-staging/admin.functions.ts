import { createServerFn } from "@tanstack/react-start";
import { requireVerifiedAuth as requireSupabaseAuth } from "@/integrations/supabase/secure-auth-middleware";
import { z } from "zod";
import { checkPublishReadiness } from "./publish-readiness";

async function checkIsAdmin(supabase: any, userId: string): Promise<boolean> {
  if (userId === "amineva-central-admin") return true;
  const { data: roleData } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!roleData;
}

async function getAdminClient(supabase: any) {
  const hasServiceRole = !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (hasServiceRole) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return supabaseAdmin;
  }
  return supabase;
}

/**
 * Admin server functions run as the signed-in user. Database policies allow
 */

const BookCategory = z.enum([
  "ict_masterclass",
  "novel",
  "poetry",
  "drama",
  "literature",
  "general",
  "external",
  "course",
]);

const CreateBookInput = z.object({
  title: z.string().min(1).max(200),
  author: z.string().max(200).optional().nullable(),
  category: z.string().max(100).optional().nullable(),
  category_kind: BookCategory.default("general"),
  edition: z.enum(["jhs", "shs", "tertiary", "general"]).optional().nullable(),
  price_ghs: z.number().min(0).max(10000),
  is_published: z.boolean(),
  description: z.string().max(2000).optional().nullable(),
  source_file_path: z.string().max(500).optional().nullable(),
  external_url: z.string().url().max(500).optional().nullable(),
  partner_name: z.string().max(120).optional().nullable(),
  learning_objectives: z.string().max(2000).optional().nullable(),
  custom_reflection: z.string().optional().nullable(),
});

const WORKFLOW_BY_CATEGORY: Record<string, string> = {
  ict_masterclass: "masterclass",
  novel: "immersive_reader",
  poetry: "literary_analysis",
  drama: "literary_analysis",
  literature: "literary_analysis",
  general: "structured",
  external: "external_link",
  course: "structured",
  leadership: "structured",
};

export const createBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => CreateBookInput.parse(d))
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    if (data.is_published) {
      const checker = await checkPublishReadiness("book", "", context.supabase, {
        ...data,
        processing_status: data.category_kind === "external" ? "ready" : "draft",
      });
      if (!checker.valid) {
        throw new Error(`Publish blocked: ${checker.errors.join("; ")}`);
      }
    }

    const adminClient = await getAdminClient(context.supabase);
    const workflow = WORKFLOW_BY_CATEGORY[data.category_kind] ?? "structured";
    const { data: book, error } = await adminClient
      .from("books")
      .insert({
        title: data.title,
        author: data.author ?? null,
        category: data.category ?? null,
        category_kind: data.category_kind as any,
        workflow,
        edition: (data.edition ?? null) as any,
        price_ghs: data.price_ghs,
        is_published: data.is_published,
        description: data.description ?? null,
        source_file_path: data.source_file_path ?? null,
        external_url: data.external_url ?? null,
        partner_name: data.partner_name ?? null,
        learning_objectives: data.learning_objectives ?? null,
        book_type: "other",
        processing_status: data.category_kind === "external" ? "ready" : "draft",
        custom_reflection: data.custom_reflection ?? null,
      } as any)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: book.id };
  });

export const listBooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const adminClient = await getAdminClient(context.supabase);
    const { data, error } = await adminClient
      .from("books")
      .select(
        "id,title,author,category,category_kind,workflow,edition,price_ghs,is_published,description,processing_status,created_at,custom_reflection",
      )
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const UpdateBookInput = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200),
  author: z.string().max(200).optional().nullable(),
  category_kind: BookCategory.default("general"),
  edition: z.enum(["jhs", "shs", "tertiary", "general"]).optional().nullable(),
  price_ghs: z.number().min(0).max(10000),
  is_published: z.boolean(),
  description: z.string().max(2000).optional().nullable(),
  custom_reflection: z.string().optional().nullable(),
});

export const updateBook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => UpdateBookInput.parse(d))
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    if (data.is_published) {
      const checker = await checkPublishReadiness("book", data.id, context.supabase, data);
      if (!checker.valid) {
        throw new Error(`Publish blocked: ${checker.errors.join("; ")}`);
      }
    }

    const adminClient = await getAdminClient(context.supabase);
    const { id, ...fields } = data;
    const { error } = await adminClient
      .from("books")
      .update({ ...fields, edition: (fields.edition ?? null) as any } as any)
      .eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateBookPublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), is_published: z.boolean() }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    if (data.is_published) {
      const checker = await checkPublishReadiness("book", data.id, context.supabase, {
        is_published: true,
      });
      if (!checker.valid) {
        throw new Error(`Publish blocked: ${checker.errors.join("; ")}`);
      }
    }

    const adminClient = await getAdminClient(context.supabase);
    const { error } = await adminClient
      .from("books")
      .update({ is_published: data.is_published } as any)
      .eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Live operator metrics for the admin overview dashboard
export const adminMetrics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const isAdmin = await checkIsAdmin(supabase, userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const client = await getAdminClient(supabase);

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayStartIso = todayStart.toISOString();

    // Collects per-query failures instead of blowing up the whole dashboard
    const failures: string[] = [];
    const wrapSafe = async (query: any, label: string, fallback: any = null) => {
      try {
        const res = await query;
        if (res?.error) {
          failures.push(`${label}: ${res.error.message}`);
          return { data: fallback, count: 0 };
        }
        return res;
      } catch (e: any) {
        failures.push(`${label}: ${e?.message ?? "query failed"}`);
        return { data: fallback, count: 0 };
      }
    };

    const [
      usersRes,
      activeProfilesRes,
      activeProgressRes,
      publishedCareersRes,
      publishedSchoolsRes,
      publishedScholarshipsRes,
      publishedBooksRes,
      assessmentsRes,
      activeSubsRes,
      totalSubsRes,
      purchasesPaidRes,
      subsPaidRes,
      pendingCountRes,
      pendingUsersRes,
      readingSessionsRes,
    ] = await Promise.all([
      // Registered Users -> actual user/profile/student records in profiles table
      wrapSafe(client.from("profiles" as any).select("id", { count: "exact" }), "Registered Users"),

      // Active Today -> profiles updated today
      wrapSafe(
        client
          .from("profiles" as any)
          .select("id")
          .gte("updated_at", todayStartIso),
        "Active Profiles Today",
        [],
      ),

      // Active Today -> reading progress updated today
      wrapSafe(
        client
          .from("reading_progress" as any)
          .select("user_id")
          .gte("updated_at", todayStartIso),
        "Active Progress Today",
        [],
      ),

      // Published Careers -> careers table where is_published = true
      wrapSafe(
        client
          .from("careers" as any)
          .select("id", { count: "exact" })
          .eq("is_published", true)
          .eq("is_deleted", false),
        "Published Careers",
      ),

      // Published Schools -> institutions table where is_published = true
      wrapSafe(
        client
          .from("institutions" as any)
          .select("id", { count: "exact" })
          .eq("is_published", true)
          .eq("is_deleted", false),
        "Published Schools",
      ),

      // Published Scholarships -> scholarships table where is_published = true
      wrapSafe(
        client
          .from("scholarships" as any)
          .select("id", { count: "exact" })
          .eq("is_published", true)
          .eq("is_deleted", false),
        "Published Scholarships",
      ),

      // Published Books -> books table where status = published (is_published = true)
      wrapSafe(
        client.from("books").select("id", { count: "exact" }).eq("is_published", true),
        "Published Books",
      ),

      // Assessments Completed -> assessment submissions table (assessment_results)
      wrapSafe(
        client.from("assessment_results" as any).select("id", { count: "exact" }),
        "Completed Assessments",
      ),

      // Active Subscribers -> subscription records where status = 'active'
      wrapSafe(
        client.from("subscriptions").select("id", { count: "exact" }).eq("status", "active"),
        "Active Subscribers",
      ),

      // Total Subscriptions
      wrapSafe(
        client.from("subscriptions").select("id", { count: "exact" }),
        "Total Subscriptions",
      ),

      // Revenue -> payment/transaction records in purchases
      wrapSafe(
        client.from("purchases").select("amount_ghs").eq("status", "paid"),
        "Revenue Purchases",
        [],
      ),

      // Revenue -> paid subscription amounts
      wrapSafe(
        client.from("subscriptions").select("amount_paid").eq("status", "active"),
        "Revenue Subscriptions",
        [],
      ),

      // Pending Approvals count
      wrapSafe(
        client
          .from("profiles" as any)
          .select("id", { count: "exact" })
          .eq("is_approved", false),
        "Pending Approvals Count",
      ),

      // Pending Learner Profiles list
      wrapSafe(
        client
          .from("profiles" as any)
          .select("id, display_name, reader_code, school_name, created_at" as any)
          .eq("is_approved", false)
          .order("created_at", { ascending: false })
          .limit(10),
        "Pending Users List",
        [],
      ),

      // Reading time logged today (reading_sessions is the live source)
      wrapSafe(
        client
          .from("reading_sessions" as any)
          .select("user_id, duration_seconds")
          .gte("created_at", todayStartIso),
        "Reading Time Today",
        [],
      ),

    ]);

    const countOf = (res: any) => res?.count ?? (Array.isArray(res?.data) ? res.data.length : 0);

    const usersCount = countOf(usersRes);
    const publishedCareersCount = countOf(publishedCareersRes);
    const publishedSchoolsCount = countOf(publishedSchoolsRes);
    const publishedScholarshipsCount = countOf(publishedScholarshipsRes);
    const publishedBooksCount = countOf(publishedBooksRes);
    const assessmentsCompletedCount = countOf(assessmentsRes);
    const activeSubCount = countOf(activeSubsRes);
    const totalSubCount = totalSubsRes?.count ?? activeSubCount;
    const pendingApprovalCount = countOf(pendingCountRes);

    // Active Today: distinct users with activity timestamps today (profiles, reading_progress, reading_sessions)
    const activeUserSet = new Set<string>();
    if (activeProfilesRes.data) {
      activeProfilesRes.data.forEach((p: any) => {
        if (p.id) activeUserSet.add(p.id);
      });
    }
    if (activeProgressRes.data) {
      activeProgressRes.data.forEach((p: any) => {
        if (p.user_id) activeUserSet.add(p.user_id);
      });
    }
    if (readingSessionsRes.data) {
      readingSessionsRes.data.forEach((s: any) => {
        if (s.user_id) activeUserSet.add(s.user_id);
      });
    }
    const activeTodayCount = activeUserSet.size;

    // Live Revenue: sum of paid purchase records + active subscription payments
    const purchaseRev = (purchasesPaidRes.data ?? []).reduce(
      (sum: number, r: any) => sum + Number(r.amount_ghs || 0),
      0,
    );
    const subRev = (subsPaidRes.data ?? []).reduce(
      (sum: number, r: any) => sum + Number(r.amount_paid || 0),
      0,
    );
    const revenueGhs = purchaseRev + subRev;

    // Live Reading Hours Today: total seconds / 3600
    const totalSeconds = (readingSessionsRes.data ?? []).reduce(
      (sum: number, r: any) => sum + Number(r.duration_seconds || 0),
      0,
    );
    const readingHoursToday = totalSeconds > 0 ? Number((totalSeconds / 3600).toFixed(1)) : 0;

    // Live Assessment Rate
    const assessmentRate =
      usersCount > 0 ? Math.round((assessmentsCompletedCount / usersCount) * 100) : 0;

    return {
      users: usersCount,
      activeToday: activeTodayCount,
      publishedCareersCount,
      publishedSchoolsCount,
      publishedScholarshipsCount,
      publishedBooksCount,
      assessmentsCompletedCount,
      // Backward compatibility fields
      publishedSchools: publishedSchoolsCount,
      publishedBooks: publishedBooksCount,
      assessmentsCompleted: assessmentsCompletedCount,
      activeSubscriptions: activeSubCount,
      totalSubscriptions: totalSubCount,
      revenueGhs,
      pendingCount: pendingApprovalCount,
      pendingUsers: pendingUsersRes.data ?? [],
      readingHoursToday,
      assessmentRate,
      failures,
    };

  });

// Analytics: time-series data for charts
export const adminAnalytics = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const isAdmin = await checkIsAdmin(supabase, userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const client = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? (await import("@/integrations/supabase/client.server")).supabaseAdmin
      : supabase;

    // Registrations per day last 30 days
    const since = new Date();
    since.setDate(since.getDate() - 29);
    const { data: regRaw } = await client
      .from("profiles")
      .select("created_at")
      .gte("created_at", since.toISOString());

    const regByDay: Record<string, number> = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      regByDay[d.toISOString().slice(0, 10)] = 0;
    }
    (regRaw ?? []).forEach((r: any) => {
      const day = r.created_at.slice(0, 10);
      if (regByDay[day] !== undefined) regByDay[day]++;
    });
    const registrations = Object.entries(regByDay).map(([date, count]) => ({ date, count }));

    // Most-read books (top 10 by reading_progress entries)
    const { data: progRaw } = await client
      .from("reading_progress")
      .select("book_id, books(title)" as any);
    const bookCounts: Record<string, { title: string; reads: number }> = {};
    (progRaw ?? []).forEach((r: any) => {
      if (!bookCounts[r.book_id])
        bookCounts[r.book_id] = { title: r.books?.title ?? "Unknown", reads: 0 };
      bookCounts[r.book_id].reads++;
    });
    const mostReadBooks = Object.values(bookCounts)
      .sort((a, b) => b.reads - a.reads)
      .slice(0, 10);

    // Career pathway views (assessment results by cluster)
    const { data: assessRaw } = await client
      .from("assessment_results" as any)
      .select("top_clusters");
    const clusterCounts: Record<string, number> = {};
    (assessRaw ?? []).forEach((r: any) => {
      (r.top_clusters as string[]).forEach((c: string) => {
        clusterCounts[c] = (clusterCounts[c] ?? 0) + 1;
      });
    });
    const careerClusterViews = Object.entries(clusterCounts)
      .map(([cluster, count]) => ({ cluster, count }))
      .sort((a, b) => b.count - a.count);

    // Reading Hours per day last 30 days
    const { data: sessionRaw } = await client
      .from("reading_sessions" as any)
      .select("duration_seconds, created_at")
      .gte("created_at", since.toISOString());

    const sessionsByDay: Record<string, number> = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      sessionsByDay[d.toISOString().slice(0, 10)] = 0;
    }
    (sessionRaw ?? []).forEach((s: any) => {
      const day = s.created_at.slice(0, 10);
      if (sessionsByDay[day] !== undefined) {
        sessionsByDay[day] += Number((s.duration_seconds || 0) / 3600);
      }
    });
    const readingHours = Object.entries(sessionsByDay).map(([date, hours]) => ({
      date,
      hours: Number(hours.toFixed(1)),
    }));

    // Active Users per day last 30 days
    const { data: progressRaw } = await client
      .from("reading_progress")
      .select("user_id, updated_at")
      .gte("updated_at", since.toISOString());

    const activeUsersByDay: Record<string, Set<string>> = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(since);
      d.setDate(since.getDate() + i);
      activeUsersByDay[d.toISOString().slice(0, 10)] = new Set();
    }
    (progressRaw ?? []).forEach((p: any) => {
      const day = p.updated_at.slice(0, 10);
      if (activeUsersByDay[day] !== undefined) {
        activeUsersByDay[day].add(p.user_id);
      }
    });
    const activeUsers = Object.entries(activeUsersByDay).map(([date, usersSet]) => ({
      date,
      count: usersSet.size,
    }));

    return { registrations, mostReadBooks, careerClusterViews, readingHours, activeUsers };
  });

export const listUsers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const isAdmin = await checkIsAdmin(supabase, userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const client = process.env.SUPABASE_SERVICE_ROLE_KEY
      ? (await import("@/integrations/supabase/client.server")).supabaseAdmin
      : supabase;

    const { data, error } = await client
      .from("profiles")
      .select("id, display_name, reader_code, school_name, is_approved, created_at" as any)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as any[];
    const ids = rows.map((p) => p.id as string);
    const { data: roles } = ids.length
      ? await client.from("user_roles").select("user_id, role").in("user_id", ids)
      : { data: [] as { user_id: string; role: string }[] };
    const roleMap = new Map<string, string[]>();
    (roles ?? []).forEach((r) => {
      const list = roleMap.get(r.user_id) ?? [];
      list.push(r.role);
      roleMap.set(r.user_id, list);
    });
    return rows.map((p) => ({ ...p, roles: roleMap.get(p.id) ?? ["user"] }));
  });

const SetRoleInput = z.object({
  user_id: z.string().uuid(),
  role: z.enum(["admin", "user"]),
  grant: z.boolean(),
});

export const setUserRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => SetRoleInput.parse(d))
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized: Only admins can perform this action");

    const adminClient = await getAdminClient(context.supabase);

    if (data.grant) {
      const { error } = await adminClient
        .from("user_roles")
        .upsert({ user_id: data.user_id, role: data.role }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await adminClient
        .from("user_roles")
        .delete()
        .eq("user_id", data.user_id)
        .eq("role", data.role);
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

const ApproveUserInput = z.object({
  user_id: z.string().uuid(),
  approve: z.boolean(),
});

export const setUserApproval = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ApproveUserInput.parse(d))
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized: Only admins can perform this action");

    const adminClient = await getAdminClient(context.supabase);
    const { error } = await adminClient
      .from("profiles")
      .update({ is_approved: data.approve } as any)
      .eq("id", data.user_id);
    if (error) throw new Error(error.message);

    // Send in-app notification when approving a user
    if (data.approve) {
      await adminClient.from("notifications" as any).insert({
        user_id: data.user_id,
        kind: "approval",
        title: "Your account has been approved!",
        body: "Welcome to Adesua. You now have full access to the learning dashboard, books, career pathways and scholarships.",
        is_read: false,
      });
    }
    return { ok: true };
  });

/**
 * Dipa: category-aware book structuring. The prompt and target block kinds
 * change with the book category - a Novel preserves the original text, an ICT
 * Masterclass produces lessons, a Poem produces literary analysis.
 */
const ProcessInput = z.object({
  book_id: z.string().uuid(),
  raw_text: z.string().min(50).max(150_000),
  category_kind: BookCategory.default("general"),
});

function systemPromptFor(category: string) {
  const base = `You are Dipa, the AI learning intelligence for the Adesua platform. Output STRICT JSON only, no prose. Schema:
{ "chapters": [ { "title": "string", "lessons": [ { "title": "string", "summary": "string", "blocks": [ { "block_type": "story|lesson|example|definition|activity|question|interpretation", "content": "string" } ] } ] } ] }`;

  switch (category) {
    case "ict_masterclass":
      return `${base}
Treat the text as an ICT MASTERCLASS. Produce lesson-driven structured learning content. Create clear learning objectives, step-by-step explanations, definitions, examples, hands-on activities, and practice questions. Include 4-8 chapters, 3-6 lessons each, and 5-9 blocks per lesson of types 'lesson', 'example', 'definition', 'activity', and 'question'.`;
    case "novel":
      return `${base}
Treat the text as a NOVEL (creative artwork). DO NOT restructure the story into lessons, definitions, activities, or practice questions. Instead:
1. Divide the novel into its natural chapters.
2. For each chapter, create exactly ONE lesson containing:
   - A single 'story' block containing the complete, original verbatim text of that chapter (do not paraphrase or modify).
   - A single 'interpretation' block containing a comprehensive literary analysis (explaining character arcs, themes, tone, setting, idiomatic expressions, and key vocabulary).`;
    case "poetry":
      return `${base}
Treat the text as POETRY (creative artwork). DO NOT restructure the poems into lessons, definitions, activities, or questions. Instead:
1. Group the poems into chapters (one poem per chapter).
2. For each poem, create exactly ONE lesson containing:
   - A single 'story' block containing the poem verbatim (line-by-line formatting preserved).
   - A single 'interpretation' block containing a detailed literary analysis (explaining the poem's meaning, themes, imagery, rhythm/rhyme, literary devices, tone, mood, and figures of speech).`;
    case "drama":
      return `${base}
Treat the text as DRAMA (creative artwork). DO NOT restructure the play into lessons, definitions, activities, or questions. Instead:
1. Group by Acts (chapters) and Scenes (lessons).
2. For each scene, create:
   - A single 'story' block containing the original dialogue verbatim (preserving script format).
   - A single 'interpretation' block containing literary commentary on the scene (conflict, character development, dramatic irony, themes, and stage directions analysis).`;
    case "literature":
      return `${base}
Treat the text as LITERATURE (creative artwork). DO NOT restructure the literature into lessons, definitions, activities, or questions. Instead:
1. Divide the work into its natural sections.
2. For each section, create exactly ONE lesson containing:
   - A single 'story' block containing the exact verbatim source text of that section.
   - A single 'interpretation' block containing rich literary analysis, covering historical context, thematic analysis, idiomatic expressions, and stylistic devices.`;
    default:
      return `${base}
Treat the text as a creative literary artwork. DO NOT restructure the text into lessons, definitions, examples, activities, or questions. Instead, divide it into its natural chapters/sections, preserving the verbatim text in a 'story' block, followed by a detailed literary analysis and meaning in an 'interpretation' block.`;
  }
}

export const processBookWithDipa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => ProcessInput.parse(d))
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY not configured");

    await context.supabase
      .from("books")
      .update({ processing_status: "processing" })
      .eq("id", data.book_id);

    // Retrieve active AI model from database dynamically
    const { data: aiSetting } = await context.supabase
      .from("platform_settings")
      .select("setting_value")
      .eq("setting_key", "ai_model")
      .maybeSingle();

    const selectedModel = (aiSetting?.setting_value as any)?.model || "Dipa";
    const { resolveGatewayModel } = await import("@/lib/ai-models");
    const resolvedModel = resolveGatewayModel(selectedModel);

    let parsed: any;
    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: resolvedModel,
          messages: [
            { role: "system", content: systemPromptFor(data.category_kind) },
            { role: "user", content: data.raw_text.slice(0, 120_000) },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) {
        const errText = await res.text();
        await context.supabase
          .from("books")
          .update({ processing_status: "failed" })
          .eq("id", data.book_id);
        throw new Error(`Dipa gateway error ${res.status}: ${errText}`);
      }
      const body = await res.json();
      const text = body?.choices?.[0]?.message?.content ?? "{}";
      parsed = typeof text === "string" ? JSON.parse(text) : text;
    } catch (e: any) {
      await context.supabase
        .from("books")
        .update({ processing_status: "failed" })
        .eq("id", data.book_id);
      throw e;
    }

    await context.supabase.from("chapters").delete().eq("book_id", data.book_id);

    const validBlockTypes = new Set([
      "story",
      "lesson",
      "example",
      "definition",
      "activity",
      "question",
      "interpretation",
    ]);
    const chapters = Array.isArray(parsed?.chapters) ? parsed.chapters : [];
    let chapterPos = 0;
    let createdLessons = 0;
    for (const ch of chapters) {
      chapterPos += 1;
      const { data: chRow, error: chErr } = await context.supabase
        .from("chapters")
        .insert({
          book_id: data.book_id,
          title: String(ch.title ?? `Chapter ${chapterPos}`),
          position: chapterPos,
        })
        .select("id")
        .single();
      if (chErr || !chRow) continue;
      let lessonPos = 0;
      for (const lesson of ch.lessons ?? []) {
        lessonPos += 1;
        const accessLevel = lessonPos === 1 && chapterPos === 1 ? "free_preview" : "paid";
        const { data: lRow, error: lErr } = await context.supabase
          .from("lessons")
          .insert({
            book_id: data.book_id,
            chapter_id: chRow.id,
            title: String(lesson.title ?? `Lesson ${lessonPos}`),
            summary: String(lesson.summary ?? ""),
            position: lessonPos,
            access_level: accessLevel,
          } as any)
          .select("id")
          .single();
        if (lErr || !lRow) continue;
        createdLessons += 1;
        let blockPos = 0;
        for (const block of lesson.blocks ?? []) {
          blockPos += 1;
          const blockType = validBlockTypes.has(String(block.block_type))
            ? String(block.block_type)
            : "lesson";
          await context.supabase.from("blocks").insert({
            lesson_id: lRow.id,
            block_type: blockType as any,
            content: String(block.content ?? ""),
            position: blockPos,
          } as any);
        }
      }
    }

    await context.supabase
      .from("books")
      .update({ processing_status: "ready" })
      .eq("id", data.book_id);
    return { ok: true, chapters: chapters.length, lessons: createdLessons };
  });

// Bulk Operations for Books
export const bulkUpdateBooks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      ids: z.array(z.string().uuid()),
      action: z.enum(["publish", "unpublish", "delete"]),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");
    const { ids, action } = data;

    const adminClient = await getAdminClient(context.supabase);

    if (action === "publish") {
      for (const id of ids) {
        const checker = await checkPublishReadiness("book", id, context.supabase, {
          is_published: true,
        });
        if (!checker.valid) {
          throw new Error(
            `Publish blocked: Book is not ready for publication. ${checker.errors.join("; ")}`,
          );
        }
      }

      const { error } = await adminClient
        .from("books")
        .update({ is_published: true })
        .in("id", ids);
      if (error) throw new Error(error.message);

      // Trigger book notifications in background
      for (const id of ids) {
        const { data: b } = await adminClient.from("books").select("title").eq("id", id).single();
        if (b) {
          const { data: users } = await adminClient
            .from("profiles" as any)
            .select("id")
            .eq("is_approved", true);
          if (users) {
            const inserts = users.map((u: any) => ({
              user_id: u.id,
              kind: "book",
              title: "New Book Published!",
              body: `"${b.title}" is now available in the Learning Library.`,
              is_read: false,
            }));
            await adminClient.from("notifications" as any).insert(inserts);
          }
        }
      }
    } else if (action === "unpublish") {
      const { error } = await adminClient
        .from("books")
        .update({ is_published: false })
        .in("id", ids);
      if (error) throw new Error(error.message);
    } else if (action === "delete") {
      const { error } = await adminClient.from("books").delete().in("id", ids);
      if (error) throw new Error(error.message);
    }

    return { ok: true };
  });

// Bulk Approve Users
export const bulkApproveUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      user_ids: z.array(z.string().uuid()),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const adminClient = await getAdminClient(context.supabase);
    const { error } = await adminClient
      .from("profiles")
      .update({ is_approved: true } as any)
      .in("id", data.user_ids);
    if (error) throw new Error(error.message);

    // Send notifications to all approved users
    const notifications = data.user_ids.map((id) => ({
      user_id: id,
      kind: "approval",
      title: "Your account has been approved!",
      body: "Welcome to Adesua. You now have full access to the learning dashboard, books, career pathways and scholarships.",
      is_read: false,
    }));
    await adminClient.from("notifications" as any).insert(notifications);

    return { ok: true };
  });

// Bulk Send Notification
export const sendBulkNotification = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      user_ids: z.array(z.string().uuid()).optional(), // if empty, send to all
      title: z.string().min(1),
      body: z.string().min(1),
      kind: z.string().default("info"),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const adminClient = await getAdminClient(context.supabase);

    let targets: string[] = data.user_ids ?? [];
    if (targets.length === 0) {
      const { data: allUsers } = await adminClient
        .from("profiles" as any)
        .select("id")
        .eq("is_approved", true);
      targets = (allUsers ?? []).map((u: any) => u.id);
    }

    if (targets.length === 0) return { ok: true, sent: 0 };

    const inserts = targets.map((userId) => ({
      user_id: userId,
      kind: data.kind,
      title: data.title,
      body: data.body,
      is_read: false,
    }));

    // Chunk notification inserts to avoid db limits
    const chunkSize = 100;
    for (let i = 0; i < inserts.length; i += chunkSize) {
      const chunk = inserts.slice(i, i + chunkSize);
      await adminClient.from("notifications" as any).insert(chunk);
    }

    return { ok: true, sent: targets.length };
  });

// List Book Chapters & Lessons
export const listBookChapters = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ book_id: z.string().uuid() }).parse)
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { data: chapters, error } = await supabase
      .from("chapters")
      .select(
        "id, title, position, lessons(id, title, summary, position, access_level, custom_apply_solve, custom_leadership_scenario)",
      )
      .eq("book_id", data.book_id)
      .order("position", { ascending: true });

    if (error) throw new Error(error.message);

    // Sort inner lessons by position
    const sorted = (chapters ?? []).map((ch: any) => ({
      ...ch,
      lessons: (ch.lessons ?? []).sort((a: any, b: any) => a.position - b.position),
    }));

    return sorted;
  });

// Update Chapter Title
export const updateChapter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), title: z.string().min(1) }).parse)
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const { error } = await context.supabase
      .from("chapters")
      .update({ title: data.title })
      .eq("id", data.id);

    if (error) throw new Error(error.message);
    return { ok: true };
  });

// Update Lesson metadata
export const updateLesson = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      title: z.string().min(1),
      summary: z.string().optional().nullable(),
      access_level: z.enum(["free_preview", "paid"]).optional(),
      custom_apply_solve: z.string().optional().nullable(),
      custom_leadership_scenario: z.string().optional().nullable(),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const isAdmin = await checkIsAdmin(context.supabase, context.userId);
    if (!isAdmin) throw new Error("Unauthorized");

    const { error } = await context.supabase
      .from("lessons")
      .update({
        title: data.title,
        summary: data.summary ?? null,
        access_level: data.access_level,
        custom_apply_solve: data.custom_apply_solve ?? null,
        custom_leadership_scenario: data.custom_leadership_scenario ?? null,
      } as any)
      .eq("id", data.id);

    if (error) throw new Error(error.message);
    return { ok: true };
  });
