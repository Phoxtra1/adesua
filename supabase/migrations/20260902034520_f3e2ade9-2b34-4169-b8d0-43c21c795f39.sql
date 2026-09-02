CREATE TABLE public.opportunities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  provider text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  location_mode text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  eligibility text NOT NULL DEFAULT '',
  requirements text NOT NULL DEFAULT '',
  required_skills text NOT NULL DEFAULT '',
  career_relevance text NOT NULL DEFAULT '',
  funding text NOT NULL DEFAULT '',
  duration text NOT NULL DEFAULT '',
  deadline text,
  status text NOT NULL DEFAULT 'draft',
  published boolean NOT NULL DEFAULT false,
  official_website text,
  official_application_url text,
  contact_email text,
  contact_page text,
  source_url text,
  date_discovered timestamptz,
  last_verified_date timestamptz,
  cover_url text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.opportunities TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.opportunities TO authenticated;
GRANT ALL ON public.opportunities TO service_role;

ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Published opportunities are viewable by everyone"
ON public.opportunities FOR SELECT
USING (published = true AND status = 'published');

CREATE POLICY "Admins can view all opportunities"
ON public.opportunities FOR SELECT TO authenticated
USING (public.is_admin());

CREATE POLICY "Admins can manage opportunities"
ON public.opportunities FOR ALL TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE TRIGGER set_opportunities_updated_at
BEFORE UPDATE ON public.opportunities
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();