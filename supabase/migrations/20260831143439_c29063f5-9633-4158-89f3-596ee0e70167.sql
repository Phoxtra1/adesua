CREATE TABLE IF NOT EXISTS public.referrers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  full_name TEXT NOT NULL,
  phone_number TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL DEFAULT 'adesua_main_auth',
  referral_code TEXT UNIQUE NOT NULL,
  referral_link TEXT NOT NULL,
  passkey_credential_id TEXT,
  passkey_public_key TEXT,
  pending_balance NUMERIC NOT NULL DEFAULT 0,
  available_balance NUMERIC NOT NULL DEFAULT 0,
  reserved_balance NUMERIC NOT NULL DEFAULT 0,
  total_earned NUMERIC NOT NULL DEFAULT 0,
  total_paid_out NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID REFERENCES public.referrers(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL,
  referral_code_used TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'registered',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (referrer_id, learner_id)
);

CREATE TABLE IF NOT EXISTS public.referral_commissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID REFERENCES public.referrers(id) ON DELETE CASCADE,
  learner_id UUID NOT NULL,
  payment_reference TEXT UNIQUE NOT NULL,
  subscription_plan TEXT NOT NULL,
  qualifying_amount NUMERIC NOT NULL,
  commission_rate NUMERIC NOT NULL DEFAULT 0.10,
  commission_amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  settled_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.referrer_payout_details (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID UNIQUE REFERENCES public.referrers(id) ON DELETE CASCADE,
  payout_type TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  bank_or_network_code TEXT NOT NULL,
  bank_or_network_name TEXT NOT NULL,
  paystack_recipient_code TEXT NOT NULL,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.referral_withdrawals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  withdrawal_reference TEXT UNIQUE NOT NULL,
  referrer_id UUID REFERENCES public.referrers(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL,
  currency TEXT NOT NULL DEFAULT 'GHS',
  payout_type TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  bank_or_network_name TEXT NOT NULL,
  paystack_recipient_code TEXT NOT NULL,
  paystack_transfer_code TEXT,
  status TEXT NOT NULL DEFAULT 'processing',
  failure_reason TEXT,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_learner ON public.referrals(learner_id);
CREATE INDEX IF NOT EXISTS idx_commissions_referrer ON public.referral_commissions(referrer_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_referrer ON public.referral_withdrawals(referrer_id);

GRANT ALL ON public.referrers TO service_role;
GRANT ALL ON public.referrals TO service_role;
GRANT ALL ON public.referral_commissions TO service_role;
GRANT ALL ON public.referrer_payout_details TO service_role;
GRANT ALL ON public.referral_withdrawals TO service_role;

ALTER TABLE public.referrers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrer_payout_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_withdrawals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read referrers" ON public.referrers;
CREATE POLICY "Admins read referrers" ON public.referrers FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins read referrals" ON public.referrals;
CREATE POLICY "Admins read referrals" ON public.referrals FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins read commissions" ON public.referral_commissions;
CREATE POLICY "Admins read commissions" ON public.referral_commissions FOR SELECT TO authenticated USING (public.is_admin());
DROP POLICY IF EXISTS "Admins read withdrawals" ON public.referral_withdrawals;
CREATE POLICY "Admins read withdrawals" ON public.referral_withdrawals FOR SELECT TO authenticated USING (public.is_admin());

GRANT SELECT ON public.referrers TO authenticated;
GRANT SELECT ON public.referrals TO authenticated;
GRANT SELECT ON public.referral_commissions TO authenticated;
GRANT SELECT ON public.referral_withdrawals TO authenticated;