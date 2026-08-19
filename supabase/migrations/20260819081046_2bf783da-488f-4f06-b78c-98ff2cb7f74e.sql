CREATE TABLE public.activity_submissions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id uuid REFERENCES public.books(id) ON DELETE SET NULL,
  category text NOT NULL DEFAULT 'general',
  category_label text NOT NULL DEFAULT 'General',
  level text NOT NULL DEFAULT 'General',
  activity_type text NOT NULL,
  topic text NOT NULL DEFAULT '',
  case_incident text NOT NULL DEFAULT '',
  response text NOT NULL DEFAULT '',
  evaluation text NOT NULL DEFAULT '',
  score integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.activity_submissions TO authenticated;
GRANT ALL ON public.activity_submissions TO service_role;

ALTER TABLE public.activity_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Learners read their own submissions"
ON public.activity_submissions FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins read all submissions"
ON public.activity_submissions FOR SELECT TO authenticated
USING (public.is_admin());

CREATE INDEX activity_submissions_created_idx ON public.activity_submissions (created_at DESC);
CREATE INDEX activity_submissions_category_idx ON public.activity_submissions (category);

ALTER TABLE public.activity_submissions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_submissions;