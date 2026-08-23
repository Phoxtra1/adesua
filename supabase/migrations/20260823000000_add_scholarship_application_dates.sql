-- Migration: Add application scheduling fields to scholarships catalog
-- Author: Antigravity
-- Description: Adds opening_at and closing_at timezone-aware timestamps (TIMESTAMPTZ) to scholarships table.

ALTER TABLE public.scholarships
  ADD COLUMN IF NOT EXISTS opening_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS closing_at TIMESTAMPTZ;

-- Add comments for documentation
COMMENT ON COLUMN public.scholarships.opening_at IS 'Application opening date and time in timezone-aware timestamp (default Ghana UTC+0)';
COMMENT ON COLUMN public.scholarships.closing_at IS 'Application closing date and time in timezone-aware timestamp (default Ghana UTC+0)';
