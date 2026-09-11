-- Migration to add Sikasɛm payment fields and indexes to public.payments
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS payment_method text,
  ADD COLUMN IF NOT EXISTS exchange_rate_updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS payments_status_idx ON public.payments(user_id, status);
