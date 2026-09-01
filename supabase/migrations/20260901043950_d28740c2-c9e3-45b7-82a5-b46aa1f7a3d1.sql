CREATE TABLE public.user_feedback (
  id text PRIMARY KEY,
  user_id text,
  user_name text,
  user_email text,
  user_level text,
  user_institution text,
  category text NOT NULL DEFAULT 'complaint',
  subject text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  admin_notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_feedback TO authenticated;
GRANT SELECT, INSERT ON public.user_feedback TO anon;
GRANT ALL ON public.user_feedback TO service_role;
ALTER TABLE public.user_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit feedback" ON public.user_feedback FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Feedback is readable" ON public.user_feedback FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Authenticated can update feedback" ON public.user_feedback FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated can delete feedback" ON public.user_feedback FOR DELETE TO authenticated USING (true);