ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS custom_apply_solve text,
  ADD COLUMN IF NOT EXISTS custom_reflection text,
  ADD COLUMN IF NOT EXISTS custom_leadership_scenario text;