# Adesua — Proposed Backend Structure (not yet connected)

Frontend is complete and runs entirely on a local persisted store (`src/lib/store.ts`).
When we enable Lovable Cloud, mirror it with these tables and functions.

## Tables
- `profiles` — id (auth uid), adesua_id (unique), recovery_hash, pin_hash, name, institution, level, account_type, status (pending/info_requested/approved/rejected/suspended), plan, photo_url, bio, skills[], goals[], career_interests[], created_at, last_seen.
- `user_roles` — user_id, role enum('admin','moderator','user'); checked by `has_role()` security-definer function. Never store role on profiles.
- `verification_docs` — user_id, file_path (storage), uploaded_at.
- `books` — title, author, kind(adesua/third_party/external), category, subject_tag, level, description, objectives, body, external_url, cover_path, access tier, status, versions jsonb.
- `careers`, `institutions`, `scholarships` — the field sets used in the admin forms, plus `published`.
- `announcements` — title, body, audience, status, scheduled_for.
- `notifications` — audience(user_id|'all'|'admin'), kind, title, body, read, needs_response, response jsonb.
- `progress` — user_id, reading jsonb, streak, completed_lessons, achievements[].
- `assessments` — user_id, section, answers jsonb, score, total, completed_at.
- `saved_items` — user_id, item_type, item_id.
- `audit_log` — actor_id, action, target, created_at.
- `subscriptions` — user_id, plan, provider_ref, status, period_end.

## RLS sketch
- Learners: read own profile/progress/saved/notifications; read published content only.
- Admins (`has_role(auth.uid(),'admin')`): full read/write on content, users, approvals, audit.
- Every table needs explicit GRANTs to `authenticated` (+ `anon` only for published content).

## Storage buckets
- `covers` (public) — book/career/institution/scholarship imagery.
- `materials` (private, signed URLs) — uploaded PDFs/DOCX.
- `verification` (private) — approval documents.

## Edge functions
- `dipa-chat` — Lovable AI gateway streaming tutor with lesson context.
- `ingest-material` — parse uploaded PDF/DOCX into lesson sections.
- `approve-user` — status transition + notification + audit entry.
- `payments-webhook` — subscription activation.

## Realtime
Subscribe to `notifications`, `profiles.status` and `announcements` so approval and broadcasts land instantly.
