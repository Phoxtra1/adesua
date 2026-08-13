-- Lock down helper functions
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_approved() FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_institution_member(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.is_institution_admin(uuid) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.generate_adesua_id() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.generate_institution_id() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.set_institution_id() FROM anon, authenticated, public;
REVOKE EXECUTE ON FUNCTION public.set_updated_at() FROM anon, authenticated, public;

-- AUDIT HELPER
CREATE OR REPLACE FUNCTION public.write_audit(_action TEXT, _target TEXT, _metadata JSONB DEFAULT '{}'::jsonb)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.audit_log (actor_id, action, target, metadata)
  VALUES (auth.uid(), _action, _target, _metadata);
END; $$;
REVOKE EXECUTE ON FUNCTION public.write_audit(TEXT, TEXT, JSONB) FROM anon, public;

-- ADMIN METRICS
CREATE OR REPLACE FUNCTION public.admin_metrics()
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result JSONB;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized';
  END IF;
  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles),
    'pending_users', (SELECT count(*) FROM public.profiles WHERE status = 'pending'),
    'info_requested', (SELECT count(*) FROM public.profiles WHERE status = 'info_requested'),
    'approved_users', (SELECT count(*) FROM public.profiles WHERE status = 'approved'),
    'suspended_users', (SELECT count(*) FROM public.profiles WHERE status = 'suspended'),
    'online_users', (SELECT count(*) FROM public.profiles WHERE online),
    'new_users_7d', (SELECT count(*) FROM public.profiles WHERE created_at > now() - interval '7 days'),
    'books_total', (SELECT count(*) FROM public.books),
    'books_published', (SELECT count(*) FROM public.books WHERE status = 'published'),
    'careers_published', (SELECT count(*) FROM public.careers WHERE published),
    'schools_published', (SELECT count(*) FROM public.schools WHERE published),
    'scholarships_published', (SELECT count(*) FROM public.scholarships WHERE published),
    'announcements_published', (SELECT count(*) FROM public.announcements WHERE status = 'published'),
    'unread_admin_notifications', (SELECT count(*) FROM public.notifications WHERE to_admin AND NOT read),
    'assessments_taken', (SELECT count(*) FROM public.assessments),
    'lessons_completed', (SELECT COALESCE(sum(completed_lessons),0) FROM public.progress),
    'institutions_total', (SELECT count(*) FROM public.institutions),
    'active_subscriptions', (SELECT count(*) FROM public.subscriptions WHERE status = 'active')
  ) INTO result;
  RETURN result;
END; $$;
REVOKE EXECUTE ON FUNCTION public.admin_metrics() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.admin_metrics() TO authenticated;

-- APPROVAL WORKFLOW
CREATE OR REPLACE FUNCTION public.set_user_status(_user_id UUID, _status public.user_status, _note TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target_name TEXT;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  UPDATE public.profiles SET status = _status WHERE id = _user_id RETURNING name INTO target_name;
  IF target_name IS NULL THEN RAISE EXCEPTION 'user not found'; END IF;
  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (
    _user_id, 'system',
    CASE _status
      WHEN 'approved' THEN 'Account approved'
      WHEN 'rejected' THEN 'Account rejected'
      WHEN 'suspended' THEN 'Account suspended'
      ELSE 'Account status updated' END,
    COALESCE(_note, CASE _status
      WHEN 'approved' THEN 'Your account has been approved. Your dashboard is now open.'
      ELSE 'Your account status is now ' || _status::text || '.' END)
  );
  PERFORM public.write_audit('set_status_' || _status::text, target_name, jsonb_build_object('user_id', _user_id));
END; $$;
REVOKE EXECUTE ON FUNCTION public.set_user_status(UUID, public.user_status, TEXT) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.set_user_status(UUID, public.user_status, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.request_user_info(_user_id UUID, _message TEXT)
RETURNS UUID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE new_id UUID;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  UPDATE public.profiles SET status = 'info_requested' WHERE id = _user_id;
  INSERT INTO public.notifications (user_id, kind, title, body, needs_response)
  VALUES (_user_id, 'verification', 'Additional information required', _message, true)
  RETURNING id INTO new_id;
  PERFORM public.write_audit('request_info', _user_id::text, jsonb_build_object('message', _message));
  RETURN new_id;
END; $$;
REVOKE EXECUTE ON FUNCTION public.request_user_info(UUID, TEXT) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.request_user_info(UUID, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.respond_to_request(_notification_id UUID, _message TEXT, _docs JSONB DEFAULT '[]'::jsonb)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner UUID; doc JSONB;
BEGIN
  SELECT user_id INTO owner FROM public.notifications WHERE id = _notification_id;
  IF owner IS NULL OR owner <> auth.uid() THEN RAISE EXCEPTION 'not authorized'; END IF;
  UPDATE public.notifications
  SET needs_response = false,
      response = jsonb_build_object('message', _message, 'docs', _docs, 'at', now())
  WHERE id = _notification_id;
  FOR doc IN SELECT * FROM jsonb_array_elements(_docs) LOOP
    INSERT INTO public.verification_docs (user_id, file_path, file_name)
    VALUES (owner, doc->>'path', COALESCE(doc->>'name',''));
  END LOOP;
  INSERT INTO public.notifications (to_admin, kind, title, body, from_user_id)
  VALUES (true, 'reply', 'Verification response received', _message, owner);
  PERFORM public.write_audit('verification_response', owner::text, '{}'::jsonb);
END; $$;
REVOKE EXECUTE ON FUNCTION public.respond_to_request(UUID, TEXT, JSONB) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.respond_to_request(UUID, TEXT, JSONB) TO authenticated;

-- ROLE MANAGEMENT
CREATE OR REPLACE FUNCTION public.set_user_role(_user_id UUID, _role public.app_role, _grant BOOLEAN DEFAULT true)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'not authorized'; END IF;
  IF _grant THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
  END IF;
  PERFORM public.write_audit(CASE WHEN _grant THEN 'grant_role' ELSE 'revoke_role' END, _user_id::text, jsonb_build_object('role', _role));
END; $$;
REVOKE EXECUTE ON FUNCTION public.set_user_role(UUID, public.app_role, BOOLEAN) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.set_user_role(UUID, public.app_role, BOOLEAN) TO authenticated;

-- STREAK
CREATE OR REPLACE FUNCTION public.touch_progress()
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE rec public.progress;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not authenticated'; END IF;
  INSERT INTO public.progress (user_id, last_active_date, streak)
  VALUES (auth.uid(), current_date, 1)
  ON CONFLICT (user_id) DO UPDATE
    SET streak = CASE
          WHEN public.progress.last_active_date = current_date THEN public.progress.streak
          WHEN public.progress.last_active_date = current_date - 1 THEN public.progress.streak + 1
          ELSE 1 END,
        last_active_date = current_date
  RETURNING * INTO rec;
  UPDATE public.profiles SET last_seen = now(), online = true WHERE id = auth.uid();
  RETURN to_jsonb(rec);
END; $$;
REVOKE EXECUTE ON FUNCTION public.touch_progress() FROM anon, public;
GRANT EXECUTE ON FUNCTION public.touch_progress() TO authenticated;