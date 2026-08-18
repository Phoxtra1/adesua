CREATE OR REPLACE FUNCTION public.respond_to_request(_notification_id uuid, _message text, _docs jsonb DEFAULT '[]'::jsonb)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE owner UUID; doc JSONB;
BEGIN
  SELECT user_id INTO owner FROM public.notifications WHERE id = _notification_id;
  IF owner IS NULL OR owner <> auth.uid() THEN RAISE EXCEPTION 'not authorized'; END IF;

  UPDATE public.notifications
  SET needs_response = false,
      read = true,
      response = jsonb_build_object('message', _message, 'docs', _docs, 'at', now())
  WHERE id = _notification_id;

  FOR doc IN SELECT * FROM jsonb_array_elements(_docs) LOOP
    INSERT INTO public.verification_docs (user_id, file_path, file_name)
    VALUES (owner, doc->>'path', COALESCE(doc->>'name',''));
  END LOOP;

  -- Learner has responded: move the application back into the review queue.
  UPDATE public.profiles
  SET status = 'pending', updated_at = now()
  WHERE id = owner AND status = 'info_requested';

  INSERT INTO public.notifications (user_id, to_admin, kind, title, body, from_user_id)
  VALUES (NULL, true, 'reply', 'Verification response received', _message, owner);

  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (owner, 'system', 'Response submitted', 'Your information was sent to the review team. Your application is back under review.');

  PERFORM public.write_audit('verification_response', owner::text, jsonb_build_object('notification_id', _notification_id));
END; $function$;

CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles (status);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);