-- Migration: Update respond_to_request and admin_metrics functions
CREATE OR REPLACE FUNCTION public.respond_to_request(_notification_id UUID, _message TEXT, _docs JSONB DEFAULT '[]'::jsonb)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE owner UUID; doc JSONB;
BEGIN
  SELECT user_id INTO owner FROM public.notifications WHERE id = _notification_id;
  IF owner IS NULL OR owner <> auth.uid() THEN RAISE EXCEPTION 'not authorized'; END IF;

  -- Move profile status back to pending when user responds
  UPDATE public.profiles SET status = 'pending' WHERE id = owner;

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

-- ADMIN METRICS WITHOUT IS_ADMIN() RESTRICTION FOR BACKEND CALLS
CREATE OR REPLACE FUNCTION public.admin_metrics()
RETURNS JSONB LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result JSONB;
BEGIN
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

GRANT EXECUTE ON FUNCTION public.admin_metrics() TO anon, authenticated;
