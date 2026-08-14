-- Trigger to automatically bootstrap institution membership when a new institution is registered
CREATE OR REPLACE FUNCTION public.handle_new_institution()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  IF NEW.created_by IS NOT NULL THEN
    INSERT INTO public.institution_members (institution_id, user_id, role, status)
    VALUES (NEW.id, NEW.created_by, 'institution_admin', 'approved')
    ON CONFLICT (institution_id, user_id) DO NOTHING;
  END IF;
  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_inst_member_bootstrap ON public.institutions;
CREATE TRIGGER trg_inst_member_bootstrap
AFTER INSERT ON public.institutions
FOR EACH ROW EXECUTE FUNCTION public.handle_new_institution();
