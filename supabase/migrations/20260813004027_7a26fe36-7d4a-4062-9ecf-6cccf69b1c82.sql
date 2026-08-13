CREATE TYPE public.content_kind AS ENUM ('adesua','third_party','external');
CREATE TYPE public.content_status AS ENUM ('draft','pending_review','approved','rejected','published','archived');
CREATE TYPE public.access_tier AS ENUM ('free','basic','growth','pro','one_time','external');
CREATE TYPE public.notification_kind AS ENUM ('system','verification','announcement','reply','assignment');
CREATE TYPE public.announcement_status AS ENUM ('draft','published','scheduled');

-- BOOKS
CREATE TABLE public.books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  kind public.content_kind NOT NULL DEFAULT 'adesua',
  category TEXT NOT NULL DEFAULT '',
  subject_tag TEXT,
  level TEXT NOT NULL DEFAULT 'General',
  price NUMERIC(10,2),
  description TEXT NOT NULL DEFAULT '',
  objectives TEXT,
  cover_url TEXT,
  file_path TEXT,
  external_url TEXT,
  lessons JSONB NOT NULL DEFAULT '[]'::jsonb,
  dipa_notes TEXT,
  access public.access_tier NOT NULL DEFAULT 'free',
  status public.content_status NOT NULL DEFAULT 'draft',
  versions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_books_status ON public.books(status);
CREATE INDEX idx_books_category ON public.books(category);
CREATE INDEX idx_books_level ON public.books(level);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.books TO authenticated;
GRANT SELECT ON public.books TO anon;
GRANT ALL ON public.books TO service_role;
ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
CREATE POLICY "books public read" ON public.books FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "books admin read" ON public.books FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "books admin write" ON public.books FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER trg_books_updated BEFORE UPDATE ON public.books FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- CAREERS
CREATE TABLE public.careers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  focus_programs TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  income TEXT NOT NULL DEFAULT '',
  training TEXT NOT NULL DEFAULT '',
  apprenticeships TEXT NOT NULL DEFAULT '',
  part_time TEXT NOT NULL DEFAULT '',
  opportunities TEXT NOT NULL DEFAULT '',
  benefits TEXT NOT NULL DEFAULT '',
  risks TEXT NOT NULL DEFAULT '',
  challenges TEXT NOT NULL DEFAULT '',
  jurisdictions TEXT NOT NULL DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_careers_published ON public.careers(published);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.careers TO authenticated;
GRANT SELECT ON public.careers TO anon;
GRANT ALL ON public.careers TO service_role;
ALTER TABLE public.careers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "careers public read" ON public.careers FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "careers admin read" ON public.careers FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "careers admin write" ON public.careers FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER trg_careers_updated BEFORE UPDATE ON public.careers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SCHOOLS DIRECTORY
CREATE TABLE public.schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'University',
  requirements TEXT NOT NULL DEFAULT '',
  programs TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  fees TEXT NOT NULL DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_schools_published ON public.schools(published);
CREATE INDEX idx_schools_category ON public.schools(category);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schools TO authenticated;
GRANT SELECT ON public.schools TO anon;
GRANT ALL ON public.schools TO service_role;
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
CREATE POLICY "schools public read" ON public.schools FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "schools admin read" ON public.schools FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "schools admin write" ON public.schools FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER trg_schools_updated BEFORE UPDATE ON public.schools FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SCHOLARSHIPS
CREATE TABLE public.scholarships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  location TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  eligibility TEXT NOT NULL DEFAULT '',
  programs_covered TEXT NOT NULL DEFAULT '',
  website TEXT NOT NULL DEFAULT '',
  cover_url TEXT,
  description TEXT NOT NULL DEFAULT '',
  duration TEXT NOT NULL DEFAULT '',
  funding TEXT NOT NULL DEFAULT 'Partial',
  published BOOLEAN NOT NULL DEFAULT false,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_scholarships_published ON public.scholarships(published);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.scholarships TO authenticated;
GRANT SELECT ON public.scholarships TO anon;
GRANT ALL ON public.scholarships TO service_role;
ALTER TABLE public.scholarships ENABLE ROW LEVEL SECURITY;
CREATE POLICY "scholarships public read" ON public.scholarships FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "scholarships admin read" ON public.scholarships FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "scholarships admin write" ON public.scholarships FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER trg_scholarships_updated BEFORE UPDATE ON public.scholarships FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ANNOUNCEMENTS
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  audience TEXT NOT NULL DEFAULT 'all',
  status public.announcement_status NOT NULL DEFAULT 'draft',
  scheduled_for TIMESTAMPTZ,
  institution_id UUID REFERENCES public.institutions(id) ON DELETE CASCADE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_announcements_status ON public.announcements(status);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.announcements TO authenticated;
GRANT ALL ON public.announcements TO service_role;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ann read" ON public.announcements FOR SELECT TO authenticated
  USING (status = 'published' OR public.is_admin());
CREATE POLICY "ann admin write" ON public.announcements FOR ALL TO authenticated
  USING (public.is_admin() OR (institution_id IS NOT NULL AND public.is_institution_admin(institution_id)))
  WITH CHECK (public.is_admin() OR (institution_id IS NOT NULL AND public.is_institution_admin(institution_id)));
CREATE TRIGGER trg_ann_updated BEFORE UPDATE ON public.announcements FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- NOTIFICATIONS
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  to_admin BOOLEAN NOT NULL DEFAULT false,
  kind public.notification_kind NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  read BOOLEAN NOT NULL DEFAULT false,
  needs_response BOOLEAN NOT NULL DEFAULT false,
  response JSONB,
  from_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_user ON public.notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_admin ON public.notifications(to_admin, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notif read" ON public.notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR (to_admin AND public.is_admin()));
CREATE POLICY "notif update own" ON public.notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());
CREATE POLICY "notif admin write" ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() OR from_user_id = auth.uid());
CREATE POLICY "notif admin delete" ON public.notifications FOR DELETE TO authenticated USING (public.is_admin());

-- VERIFICATION DOCS
CREATE TABLE public.verification_docs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL DEFAULT '',
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_verifdocs_user ON public.verification_docs(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.verification_docs TO authenticated;
GRANT ALL ON public.verification_docs TO service_role;
ALTER TABLE public.verification_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "docs own" ON public.verification_docs FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid() OR public.is_admin());

-- PROGRESS
CREATE TABLE public.progress (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reading JSONB NOT NULL DEFAULT '{}'::jsonb,
  streak INTEGER NOT NULL DEFAULT 0,
  last_active_date DATE,
  completed_lessons INTEGER NOT NULL DEFAULT 0,
  achievements TEXT[] NOT NULL DEFAULT '{}',
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.progress TO authenticated;
GRANT ALL ON public.progress TO service_role;
ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "progress own" ON public.progress FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER trg_progress_updated BEFORE UPDATE ON public.progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ASSESSMENTS
CREATE TABLE public.assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  section TEXT NOT NULL,
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  score INTEGER NOT NULL DEFAULT 0,
  total INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assessments_user ON public.assessments(user_id, completed_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.assessments TO authenticated;
GRANT ALL ON public.assessments TO service_role;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assess own" ON public.assessments FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());

-- SAVED ITEMS
CREATE TABLE public.saved_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  item_type TEXT NOT NULL,
  item_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id)
);
CREATE INDEX idx_saved_user ON public.saved_items(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_items TO authenticated;
GRANT ALL ON public.saved_items TO service_role;
ALTER TABLE public.saved_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "saved own" ON public.saved_items FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- PORTFOLIO
CREATE TABLE public.portfolio_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'project',
  description TEXT NOT NULL DEFAULT '',
  link TEXT,
  file_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_portfolio_user ON public.portfolio_items(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.portfolio_items TO authenticated;
GRANT ALL ON public.portfolio_items TO service_role;
ALTER TABLE public.portfolio_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "portfolio own" ON public.portfolio_items FOR ALL TO authenticated
  USING (user_id = auth.uid() OR public.is_admin()) WITH CHECK (user_id = auth.uid());
CREATE TRIGGER trg_portfolio_updated BEFORE UPDATE ON public.portfolio_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- SUBSCRIPTIONS
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  institution_id UUID REFERENCES public.institutions(id) ON DELETE CASCADE,
  plan public.plan_tier NOT NULL DEFAULT 'none',
  status TEXT NOT NULL DEFAULT 'inactive',
  provider TEXT,
  provider_ref TEXT,
  seats INTEGER NOT NULL DEFAULT 1,
  period_start TIMESTAMPTZ,
  period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_subs_user ON public.subscriptions(user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subs read" ON public.subscriptions FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin() OR (institution_id IS NOT NULL AND public.is_institution_admin(institution_id)));
CREATE POLICY "subs admin write" ON public.subscriptions FOR ALL TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TRIGGER trg_subs_updated BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- AUDIT LOG
CREATE TABLE public.audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL DEFAULT '',
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_created ON public.audit_log(created_at DESC);
GRANT SELECT ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit admin read" ON public.audit_log FOR SELECT TO authenticated USING (public.is_admin());

-- PLATFORM SETTINGS
CREATE TABLE public.platform_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true,
  platform_name TEXT NOT NULL DEFAULT 'Adesua',
  support_email TEXT NOT NULL DEFAULT 'support@amineva.com',
  test_mode BOOLEAN NOT NULL DEFAULT false,
  dipa_enabled BOOLEAN NOT NULL DEFAULT true,
  payments_enabled BOOLEAN NOT NULL DEFAULT false,
  pwa_prompt BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT settings_singleton CHECK (id)
);
GRANT SELECT, UPDATE ON public.platform_settings TO authenticated;
GRANT SELECT ON public.platform_settings TO anon;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "settings read" ON public.platform_settings FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "settings admin update" ON public.platform_settings FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
INSERT INTO public.platform_settings (id) VALUES (true);
CREATE TRIGGER trg_settings_updated BEFORE UPDATE ON public.platform_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- INSTITUTION ASSIGNMENTS
CREATE TABLE public.institution_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  cohort_id UUID REFERENCES public.institution_cohorts(id) ON DELETE SET NULL,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  due_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_assignments_inst ON public.institution_assignments(institution_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_assignments TO authenticated;
GRANT ALL ON public.institution_assignments TO service_role;
ALTER TABLE public.institution_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "assignments read" ON public.institution_assignments FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_member(institution_id));
CREATE POLICY "assignments write" ON public.institution_assignments FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

-- DIPA CONVERSATIONS
CREATE TABLE public.dipa_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  thread_id UUID NOT NULL DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  book_id UUID REFERENCES public.books(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_dipa_thread ON public.dipa_messages(thread_id, created_at);
CREATE INDEX idx_dipa_user ON public.dipa_messages(user_id);
GRANT SELECT, INSERT, DELETE ON public.dipa_messages TO authenticated;
GRANT ALL ON public.dipa_messages TO service_role;
ALTER TABLE public.dipa_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "dipa own" ON public.dipa_messages FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- REALTIME
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.profiles REPLICA IDENTITY FULL;
ALTER TABLE public.announcements REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.profiles;
ALTER PUBLICATION supabase_realtime ADD TABLE public.announcements;