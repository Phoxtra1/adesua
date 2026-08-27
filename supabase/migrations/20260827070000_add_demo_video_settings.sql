-- Migration: Add Demo Video settings to platform_settings table
-- Description: Adds demo_video_url, demo_video_enabled, demo_video_provider, and demo_video_title columns to platform_settings.

ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS demo_video_url TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS demo_video_enabled BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS demo_video_provider TEXT NOT NULL DEFAULT 'youtube',
  ADD COLUMN IF NOT EXISTS demo_video_title TEXT NOT NULL DEFAULT 'Adesua Platform Overview';

COMMENT ON COLUMN public.platform_settings.demo_video_url IS 'Saved active demo video URL (YouTube, Vimeo, or direct HTML5 video)';
COMMENT ON COLUMN public.platform_settings.demo_video_enabled IS 'Toggle state indicating whether the public demo video is currently active';
COMMENT ON COLUMN public.platform_settings.demo_video_provider IS 'Detected video provider (youtube, vimeo, direct, etc.)';
COMMENT ON COLUMN public.platform_settings.demo_video_title IS 'Title or label for the active demo video';
