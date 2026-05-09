-- =================================================================
-- MarketLink — workflow correction migration
-- Migration-safe: all changes use IF NOT EXISTS / additive ALTERs.
-- Run inside the AgroClimate Supabase project.
-- =================================================================

-- 1. Supplier listings — augment with pricing engine + ownership fields.
ALTER TABLE public.farmer_inputs
  ADD COLUMN IF NOT EXISTS owner_id        uuid,
  ADD COLUMN IF NOT EXISTS estimated_price numeric,
  ADD COLUMN IF NOT EXISTS demand_level    text,
  ADD COLUMN IF NOT EXISTS listing_status  text DEFAULT 'active';

-- Backfill owner_id from existing user_id if needed.
UPDATE public.farmer_inputs SET owner_id = user_id WHERE owner_id IS NULL;

-- 2. Buyer orders — add explicit lifecycle fields.
ALTER TABLE public.buyer_orders
  ADD COLUMN IF NOT EXISTS order_status        text DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS negotiation_status  text DEFAULT 'pending';

-- 3. Negotiations table — one row per (buyer, supplier, listing|order) thread.
CREATE TABLE IF NOT EXISTS public.negotiations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id      uuid REFERENCES public.farmer_inputs(id) ON DELETE CASCADE,
  order_id        uuid REFERENCES public.buyer_orders(id)   ON DELETE CASCADE,
  buyer_id        uuid NOT NULL,
  supplier_id     uuid NOT NULL,
  status          text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','negotiating','accepted','declined','completed')),
  agreed_price    numeric,
  agreed_quantity numeric,
  unit            text,
  last_message_at timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT negotiation_target_required CHECK (listing_id IS NOT NULL OR order_id IS NOT NULL),
  CONSTRAINT negotiation_distinct_parties CHECK (buyer_id <> supplier_id)
);

CREATE INDEX IF NOT EXISTS negotiations_listing_idx ON public.negotiations(listing_id);
CREATE INDEX IF NOT EXISTS negotiations_order_idx   ON public.negotiations(order_id);
CREATE INDEX IF NOT EXISTS negotiations_buyer_idx   ON public.negotiations(buyer_id);
CREATE INDEX IF NOT EXISTS negotiations_supplier_idx ON public.negotiations(supplier_id);

-- 4. Agreements table — created by acceptNegotiation().
CREATE TABLE IF NOT EXISTS public.agreements (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  negotiation_id      uuid NOT NULL REFERENCES public.negotiations(id) ON DELETE CASCADE,
  listing_id          uuid REFERENCES public.farmer_inputs(id) ON DELETE SET NULL,
  order_id            uuid REFERENCES public.buyer_orders(id)   ON DELETE SET NULL,
  buyer_id            uuid NOT NULL,
  supplier_id         uuid NOT NULL,
  buyer_name          text,
  supplier_name       text,
  product             text,
  agreed_price        numeric NOT NULL,
  agreed_quantity     numeric NOT NULL,
  unit                text NOT NULL,
  delivery_terms      text,
  negotiation_summary text,
  agreement_status    text NOT NULL DEFAULT 'active'
                      CHECK (agreement_status IN ('active','fulfilled','cancelled')),
  created_at          timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS agreements_buyer_idx    ON public.agreements(buyer_id);
CREATE INDEX IF NOT EXISTS agreements_supplier_idx ON public.agreements(supplier_id);

-- 5. RLS — keep existing policies intact, add minimal ones for the new tables.
ALTER TABLE public.negotiations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agreements   ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='negotiations' AND policyname='negotiations_select_party') THEN
    CREATE POLICY negotiations_select_party ON public.negotiations
      FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = supplier_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='negotiations' AND policyname='negotiations_insert_party') THEN
    CREATE POLICY negotiations_insert_party ON public.negotiations
      FOR INSERT WITH CHECK (auth.uid() = buyer_id OR auth.uid() = supplier_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='negotiations' AND policyname='negotiations_update_party') THEN
    CREATE POLICY negotiations_update_party ON public.negotiations
      FOR UPDATE USING (auth.uid() = buyer_id OR auth.uid() = supplier_id);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='agreements' AND policyname='agreements_select_party') THEN
    CREATE POLICY agreements_select_party ON public.agreements
      FOR SELECT USING (auth.uid() = buyer_id OR auth.uid() = supplier_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='agreements' AND policyname='agreements_insert_party') THEN
    CREATE POLICY agreements_insert_party ON public.agreements
      FOR INSERT WITH CHECK (auth.uid() = buyer_id OR auth.uid() = supplier_id);
  END IF;
END $$;
