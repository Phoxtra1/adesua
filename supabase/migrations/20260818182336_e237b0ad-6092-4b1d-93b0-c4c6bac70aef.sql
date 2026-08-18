-- de-duplicate memberships, then enforce one membership per user per institution
DELETE FROM public.institution_members a
USING public.institution_members b
WHERE a.institution_id = b.institution_id
  AND a.user_id = b.user_id
  AND a.ctid > b.ctid;

CREATE UNIQUE INDEX IF NOT EXISTS institution_members_inst_user_key
  ON public.institution_members (institution_id, user_id);

-- ---------------------------------------------------------------- licensing
CREATE OR REPLACE FUNCTION public.institution_seat_usage(_institution_id uuid)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)::int
  FROM public.institution_members
  WHERE institution_id = _institution_id
    AND role = 'institution_learner'
    AND status IN ('approved', 'pending', 'info_requested');
$$;

CREATE OR REPLACE FUNCTION public.institution_license_state(_institution_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
DECLARE inst public.institutions; used int;
BEGIN
  IF NOT (public.is_admin() OR public.is_institution_member(_institution_id)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  SELECT * INTO inst FROM public.institutions WHERE id = _institution_id;
  IF inst.id IS NULL THEN RAISE EXCEPTION 'institution not found'; END IF;

  used := public.institution_seat_usage(_institution_id);

  RETURN jsonb_build_object(
    'institution_id', inst.id,
    'plan', inst.plan,
    'status', inst.status,
    'seats', inst.license_seats,
    'seats_used', used,
    'seats_remaining', GREATEST(inst.license_seats - used, 0),
    'unlimited', inst.license_seats = 0,
    'expires_at', inst.license_expires_at,
    'expired', inst.license_expires_at IS NOT NULL AND inst.license_expires_at < now(),
    'active', inst.status = 'approved'
      AND (inst.license_expires_at IS NULL OR inst.license_expires_at > now())
      AND (inst.license_seats = 0 OR used < inst.license_seats),
    'admins', (SELECT count(*) FROM public.institution_members m WHERE m.institution_id = inst.id AND m.role = 'institution_admin'),
    'staff', (SELECT count(*) FROM public.institution_members m WHERE m.institution_id = inst.id AND m.role = 'institution_staff'),
    'learners', (SELECT count(*) FROM public.institution_members m WHERE m.institution_id = inst.id AND m.role = 'institution_learner'),
    'campuses', (SELECT count(*) FROM public.institution_campuses c WHERE c.institution_id = inst.id),
    'departments', (SELECT count(*) FROM public.institution_departments d WHERE d.institution_id = inst.id),
    'cohorts', (SELECT count(*) FROM public.institution_cohorts c WHERE c.institution_id = inst.id)
  );
END; $$;

-- seat + licence guard on new learner memberships
CREATE OR REPLACE FUNCTION public.enforce_institution_seats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE inst public.institutions; used int;
BEGIN
  IF NEW.role <> 'institution_learner' THEN RETURN NEW; END IF;
  IF TG_OP = 'UPDATE' AND OLD.role = 'institution_learner' THEN RETURN NEW; END IF;

  SELECT * INTO inst FROM public.institutions WHERE id = NEW.institution_id;
  IF inst.id IS NULL THEN RAISE EXCEPTION 'institution not found'; END IF;

  IF inst.license_expires_at IS NOT NULL AND inst.license_expires_at < now() THEN
    RAISE EXCEPTION 'institution licence expired on %', inst.license_expires_at::date;
  END IF;

  IF inst.license_seats > 0 THEN
    used := public.institution_seat_usage(NEW.institution_id);
    IF used >= inst.license_seats THEN
      RAISE EXCEPTION 'no learner seats remaining (% of % used)', used, inst.license_seats;
    END IF;
  END IF;

  RETURN NEW;
END; $$;

DROP TRIGGER IF EXISTS trg_institution_seats ON public.institution_members;
CREATE TRIGGER trg_institution_seats
BEFORE INSERT OR UPDATE OF role ON public.institution_members
FOR EACH ROW EXECUTE FUNCTION public.enforce_institution_seats();

-- ---------------------------------------------------------------- invitations
CREATE OR REPLACE FUNCTION public.accept_institution_invitation(_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE inv public.institution_invitations; inst public.institutions; uid uuid := auth.uid(); member_id uuid;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;

  SELECT * INTO inv FROM public.institution_invitations WHERE token = _token;
  IF inv.id IS NULL THEN RAISE EXCEPTION 'invitation not found'; END IF;
  IF inv.accepted_at IS NOT NULL THEN RAISE EXCEPTION 'invitation already used'; END IF;
  IF inv.expires_at < now() THEN RAISE EXCEPTION 'invitation expired'; END IF;

  SELECT * INTO inst FROM public.institutions WHERE id = inv.institution_id;
  IF inst.status <> 'approved' THEN RAISE EXCEPTION 'institution is not active'; END IF;

  INSERT INTO public.institution_members (institution_id, user_id, role, cohort_id, status)
  VALUES (inv.institution_id, uid, inv.role, inv.cohort_id, 'approved')
  ON CONFLICT (institution_id, user_id)
  DO UPDATE SET role = EXCLUDED.role,
                cohort_id = COALESCE(EXCLUDED.cohort_id, public.institution_members.cohort_id),
                status = 'approved'
  RETURNING id INTO member_id;

  UPDATE public.institution_invitations SET accepted_at = now() WHERE id = inv.id;

  UPDATE public.profiles
  SET account_type = 'institution',
      institution_name = COALESCE(NULLIF(institution_name,''), inst.name),
      status = CASE WHEN status = 'approved' THEN status ELSE 'approved' END,
      updated_at = now()
  WHERE id = uid;

  PERFORM public.write_audit('accept_institution_invitation', inst.name,
    jsonb_build_object('institution_id', inst.id, 'role', inv.role));

  RETURN jsonb_build_object('member_id', member_id, 'institution_id', inst.id,
                            'institution_name', inst.name, 'role', inv.role);
END; $$;

-- ---------------------------------------------------------------- membership admin
CREATE OR REPLACE FUNCTION public.set_institution_member(
  _member_id uuid,
  _role institution_role DEFAULT NULL,
  _campus_id uuid DEFAULT NULL,
  _department_id uuid DEFAULT NULL,
  _cohort_id uuid DEFAULT NULL,
  _status user_status DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE m public.institution_members; admins int;
BEGIN
  SELECT * INTO m FROM public.institution_members WHERE id = _member_id;
  IF m.id IS NULL THEN RAISE EXCEPTION 'member not found'; END IF;
  IF NOT (public.is_admin() OR public.is_institution_admin(m.institution_id)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF _role IS NOT NULL AND m.role = 'institution_admin' AND _role <> 'institution_admin' THEN
    SELECT count(*) INTO admins FROM public.institution_members
      WHERE institution_id = m.institution_id AND role = 'institution_admin';
    IF admins <= 1 THEN RAISE EXCEPTION 'an institution must keep at least one administrator'; END IF;
  END IF;

  UPDATE public.institution_members
  SET role = COALESCE(_role, role),
      campus_id = COALESCE(_campus_id, campus_id),
      department_id = COALESCE(_department_id, department_id),
      cohort_id = COALESCE(_cohort_id, cohort_id),
      status = COALESCE(_status, status)
  WHERE id = _member_id
  RETURNING * INTO m;

  PERFORM public.write_audit('update_institution_member', _member_id::text, to_jsonb(m));
  RETURN to_jsonb(m);
END; $$;

CREATE OR REPLACE FUNCTION public.remove_institution_member(_member_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE m public.institution_members; admins int;
BEGIN
  SELECT * INTO m FROM public.institution_members WHERE id = _member_id;
  IF m.id IS NULL THEN RAISE EXCEPTION 'member not found'; END IF;
  IF NOT (public.is_admin() OR public.is_institution_admin(m.institution_id)) THEN
    RAISE EXCEPTION 'not authorized';
  END IF;

  IF m.role = 'institution_admin' THEN
    SELECT count(*) INTO admins FROM public.institution_members
      WHERE institution_id = m.institution_id AND role = 'institution_admin';
    IF admins <= 1 THEN RAISE EXCEPTION 'an institution must keep at least one administrator'; END IF;
  END IF;

  DELETE FROM public.institution_members WHERE id = _member_id;
  PERFORM public.write_audit('remove_institution_member', _member_id::text,
    jsonb_build_object('institution_id', m.institution_id, 'user_id', m.user_id));
END; $$;

-- ---------------------------------------------------------------- platform admin licensing
CREATE OR REPLACE FUNCTION public.set_institution_license(
  _institution_id uuid,
  _status institution_status DEFAULT NULL,
  _plan plan_tier DEFAULT NULL,
  _seats integer DEFAULT NULL,
  _expires_at timestamptz DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE inst public.institutions;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;

  UPDATE public.institutions
  SET status = COALESCE(_status, status),
      plan = COALESCE(_plan, plan),
      license_seats = COALESCE(_seats, license_seats),
      license_expires_at = COALESCE(_expires_at, license_expires_at),
      updated_at = now()
  WHERE id = _institution_id
  RETURNING * INTO inst;

  IF inst.id IS NULL THEN RAISE EXCEPTION 'institution not found'; END IF;

  PERFORM public.write_audit('set_institution_license', inst.name, to_jsonb(inst));
  RETURN to_jsonb(inst);
END; $$;

GRANT EXECUTE ON FUNCTION public.institution_seat_usage(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.institution_license_state(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.accept_institution_invitation(text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_institution_member(uuid, institution_role, uuid, uuid, uuid, user_status) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.remove_institution_member(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_institution_license(uuid, institution_status, plan_tier, integer, timestamptz) TO authenticated, service_role;