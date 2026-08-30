ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS demo_video_url TEXT,
  ADD COLUMN IF NOT EXISTS demo_video_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS demo_video_provider TEXT,
  ADD COLUMN IF NOT EXISTS demo_video_title TEXT;