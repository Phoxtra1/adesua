CREATE TABLE IF NOT EXISTS public.paystack_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL DEFAULT '',
  reference text NOT NULL DEFAULT '',
  signature_valid boolean NOT NULL DEFAULT false,
  payment_status text NOT NULL DEFAULT '',
  user_id uuid,
  plan text,
  amount_local numeric,
  currency text,
  subscription_updated boolean NOT NULL DEFAULT false,
  outcome text NOT NULL DEFAULT '',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.paystack_webhook_events TO service_role;
GRANT SELECT ON public.paystack_webhook_events TO authenticated;

ALTER TABLE public.paystack_webhook_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins read webhook events" ON public.paystack_webhook_events;
CREATE POLICY "admins read webhook events"
ON public.paystack_webhook_events
FOR SELECT
TO authenticated
USING (public.is_admin());

CREATE INDEX IF NOT EXISTS paystack_webhook_events_created_idx
  ON public.paystack_webhook_events (created_at DESC);