-- Migration: Add lesson_source, source_sections, and processing_manifests tables
-- Also add JSONB metadata columns to books table for fast cached lookup.

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS lesson_source JSONB,
  ADD COLUMN IF NOT EXISTS source_sections JSONB,
  ADD COLUMN IF NOT EXISTS manifest JSONB;

CREATE TABLE IF NOT EXISTS public.lesson_source (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  source_content TEXT NOT NULL,
  source_character_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.source_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES public.lesson_source(id) ON DELETE CASCADE,
  chapter_number INT NOT NULL DEFAULT 1,
  lesson_number INT NOT NULL DEFAULT 1,
  source_content TEXT NOT NULL,
  processing_status TEXT NOT NULL CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
  generated_lesson_id TEXT,
  processed_at TIMESTAMPTZ,
  error_message TEXT
);

CREATE TABLE IF NOT EXISTS public.processing_manifests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID REFERENCES public.lesson_source(id) ON DELETE CASCADE,
  total_sections INT NOT NULL DEFAULT 0,
  completed_sections INT NOT NULL DEFAULT 0,
  failed_sections INT NOT NULL DEFAULT 0,
  pending_sections INT NOT NULL DEFAULT 0,
  source_character_count INT NOT NULL DEFAULT 0,
  generated_character_count INT NOT NULL DEFAULT 0,
  processing_status TEXT NOT NULL DEFAULT 'pending',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_source_sections_source_id ON public.source_sections(source_id);
CREATE INDEX IF NOT EXISTS idx_source_sections_status ON public.source_sections(processing_status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_source TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.source_sections TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.processing_manifests TO authenticated;
GRANT SELECT ON public.lesson_source TO anon;
GRANT SELECT ON public.source_sections TO anon;
GRANT SELECT ON public.processing_manifests TO anon;
GRANT ALL ON public.lesson_source TO service_role;
GRANT ALL ON public.source_sections TO service_role;
GRANT ALL ON public.processing_manifests TO service_role;

ALTER TABLE public.lesson_source ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.source_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processing_manifests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "lesson_source admin write" ON public.lesson_source FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "lesson_source public read" ON public.lesson_source FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "source_sections admin write" ON public.source_sections FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "source_sections public read" ON public.source_sections FOR SELECT TO anon, authenticated USING (true);

CREATE POLICY "processing_manifests admin write" ON public.processing_manifests FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "processing_manifests public read" ON public.processing_manifests FOR SELECT TO anon, authenticated USING (true);
