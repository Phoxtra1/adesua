REVOKE EXECUTE ON FUNCTION public.institution_seat_usage(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.institution_license_state(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.accept_institution_invitation(text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_institution_member(uuid, institution_role, uuid, uuid, uuid, user_status) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.remove_institution_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.set_institution_license(uuid, institution_status, plan_tier, integer, timestamptz) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.enforce_institution_seats() FROM PUBLIC, anon;