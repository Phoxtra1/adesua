-- Compulsory Career Center assessment for newly registered JHS/SHS learners.
-- DEFAULT FALSE deliberately exempts all profiles that existed before this rollout.
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS career_assessment_required boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.profiles.career_assessment_required IS
  'True only for JHS/SHS learner accounts registered after the compulsory Career Center assessment rollout.';
