-- Migration for Reusable Discount & Promotion System
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE,
  title TEXT NOT NULL,
  product TEXT NOT NULL, -- 'EXAMINER' or 'CAREER_DEVELOPMENT'
  is_active BOOLEAN NOT NULL DEFAULT true,
  discount_percent NUMERIC NOT NULL DEFAULT 0,
  eligibility_type TEXT NOT NULL DEFAULT 'everyone', -- 'everyone', 'selected_institutions', 'selected_users'
  target_institution_ids TEXT[] DEFAULT '{}',
  target_user_ids TEXT[] DEFAULT '{}',
  start_date TIMESTAMPTZ,
  end_date TIMESTAMPTZ,
  max_redemptions INTEGER,
  current_redemptions INTEGER NOT NULL DEFAULT 0,
  first_period_only BOOLEAN NOT NULL DEFAULT true,
  renewal_behavior TEXT NOT NULL DEFAULT 'normal_price',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.promotion_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id UUID REFERENCES public.promotions(id) ON DELETE SET NULL,
  promotion_name TEXT,
  product TEXT NOT NULL,
  user_id TEXT,
  school_id TEXT,
  eligibility_type TEXT,
  original_price NUMERIC NOT NULL,
  discount_percent NUMERIC NOT NULL,
  discount_amount NUMERIC NOT NULL,
  final_amount NUMERIC NOT NULL,
  payment_provider TEXT,
  redemption_status TEXT DEFAULT 'completed',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- RLS & Grants
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_redemptions ENABLE ROW LEVEL SECURITY;

GRANT ALL ON public.promotions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promotions TO authenticated, anon;

GRANT ALL ON public.promotion_redemptions TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.promotion_redemptions TO authenticated, anon;

DROP POLICY IF EXISTS "Public read promotions" ON public.promotions;
CREATE POLICY "Public read promotions" ON public.promotions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public manage promotions" ON public.promotions;
CREATE POLICY "Public manage promotions" ON public.promotions
  FOR ALL USING (true);

DROP POLICY IF EXISTS "Public read redemptions" ON public.promotion_redemptions;
CREATE POLICY "Public read redemptions" ON public.promotion_redemptions
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public manage redemptions" ON public.promotion_redemptions;
CREATE POLICY "Public manage redemptions" ON public.promotion_redemptions
  FOR ALL USING (true);

-- Seed Initial Default Promotions
INSERT INTO public.promotions (
  code,
  title,
  product,
  is_active,
  discount_percent,
  eligibility_type,
  first_period_only,
  renewal_behavior
) VALUES
(
  'EXAMINER_INITIAL',
  'Examiner Launch Promotion',
  'EXAMINER',
  true,
  34,
  'everyone',
  true,
  'normal_price'
),
(
  'CAREER_INITIAL',
  'Career Development Launch Promotion',
  'CAREER_DEVELOPMENT',
  true,
  50,
  'everyone',
  true,
  'normal_price'
)
ON CONFLICT (code) DO NOTHING;
