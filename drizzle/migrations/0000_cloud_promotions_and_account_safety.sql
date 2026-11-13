CREATE TABLE public.promotions (id text PRIMARY KEY, data jsonb NOT NULL DEFAULT '{}'::jsonb, deleted_at timestamptz, updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.promotions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.promotions TO authenticated;
GRANT ALL ON public.promotions TO service_role;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
CREATE POLICY promotions_read ON public.promotions FOR SELECT USING (true);
CREATE POLICY promotions_admin ON public.promotions FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE TABLE public.account_tombstones (adesua_id text PRIMARY KEY, deleted_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.account_tombstones TO service_role;
ALTER TABLE public.account_tombstones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS device_registration_id text;
CREATE UNIQUE INDEX profiles_device_registration_unique ON public.profiles(device_registration_id) WHERE device_registration_id IS NOT NULL;
CREATE OR REPLACE FUNCTION public.guard_profile_changes() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN
 IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
 IF TG_OP='INSERT' AND (NEW.status <> 'pending' OR NEW.plan <> 'none' OR NEW.account_type <> 'individual') THEN RAISE EXCEPTION 'Account approval requires an administrator'; END IF;
 IF TG_OP='UPDATE' AND (NEW.status IS DISTINCT FROM OLD.status OR NEW.plan IS DISTINCT FROM OLD.plan OR NEW.account_type IS DISTINCT FROM OLD.account_type OR NEW.adesua_id IS DISTINCT FROM OLD.adesua_id OR NEW.recovery_code IS DISTINCT FROM OLD.recovery_code) THEN RAISE EXCEPTION 'Protected account fields require an administrator'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER guard_profile_changes BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.guard_profile_changes();
CREATE OR REPLACE FUNCTION public.generate_adesua_id() RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE candidate text; alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; token text; BEGIN LOOP token := ''; FOR i IN 1..7 LOOP token := token || substr(alphabet, 1 + floor(random()*length(alphabet))::integer, 1); END LOOP; candidate := 'AS-' || substr(token,1,3) || '-' || substr(token,4,4); EXIT WHEN NOT EXISTS(SELECT 1 FROM public.profiles WHERE adesua_id=candidate); END LOOP; RETURN candidate; END $$;
CREATE OR REPLACE FUNCTION public.record_promotion_redemption(_id text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ UPDATE public.promotions SET data=jsonb_set(data,'{current_redemptions}',to_jsonb(coalesce((data->>'current_redemptions')::integer,0)+1)),updated_at=now() WHERE id=_id AND deleted_at IS NULL; $$;
REVOKE ALL ON FUNCTION public.record_promotion_redemption(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_promotion_redemption(text) TO service_role;