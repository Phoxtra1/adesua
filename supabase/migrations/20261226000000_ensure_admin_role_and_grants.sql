-- Ensure every profile marked account_type = 'admin' has a matching admin role
-- in public.user_roles and that authenticated callers can execute RLS helper
-- and administrator RPC functions.

INSERT INTO public.user_roles (user_id, role)
SELECT p.id, 'admin'::public.app_role
FROM public.profiles p
WHERE p.account_type = 'admin'
ON CONFLICT (user_id, role) DO NOTHING;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_approved() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_user_status(uuid, public.user_status, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.request_user_info(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.set_user_role(uuid, public.app_role, boolean) TO authenticated, service_role;
