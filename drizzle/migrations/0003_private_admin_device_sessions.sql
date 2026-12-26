CREATE TABLE public.admin_device_sessions (token_hash text PRIMARY KEY, key_version text NOT NULL, expires_at timestamptz NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.admin_device_sessions TO service_role;
REVOKE ALL ON public.admin_device_sessions FROM anon, authenticated;
ALTER TABLE public.admin_device_sessions ENABLE ROW LEVEL SECURITY;
CREATE INDEX admin_device_sessions_expiry_idx ON public.admin_device_sessions(expires_at);
CREATE TABLE public.admin_link_attempts (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.admin_link_attempts TO service_role;
REVOKE ALL ON public.admin_link_attempts FROM anon, authenticated;
ALTER TABLE public.admin_link_attempts ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.take_admin_link_attempt(_key text, _limit integer, _window interval) RETURNS boolean LANGUAGE sql SET search_path = '' AS $$
 INSERT INTO public.admin_link_attempts AS a (key, attempts) VALUES (_key, 1)
 ON CONFLICT (key) DO UPDATE SET attempts = CASE WHEN a.window_start < now() - _window THEN 1 ELSE least(a.attempts + 1, 100000) END, window_start = CASE WHEN a.window_start < now() - _window THEN now() ELSE a.window_start END
 RETURNING a.attempts <= _limit;
$$;
REVOKE EXECUTE ON FUNCTION public.take_admin_link_attempt(text,integer,interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.take_admin_link_attempt(text,integer,interval) TO service_role;
CREATE FUNCTION public.return_admin_link_attempt(_key text) RETURNS void LANGUAGE sql SET search_path = '' AS $$ UPDATE public.admin_link_attempts SET attempts = greatest(attempts - 1, 0) WHERE key = _key; $$;
REVOKE EXECUTE ON FUNCTION public.return_admin_link_attempt(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.return_admin_link_attempt(text) TO service_role;