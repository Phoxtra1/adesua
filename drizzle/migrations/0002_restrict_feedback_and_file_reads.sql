DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.user_feedback;
DROP POLICY IF EXISTS "Feedback is readable" ON public.user_feedback;
DROP POLICY IF EXISTS "Authenticated can update feedback" ON public.user_feedback;
DROP POLICY IF EXISTS "Authenticated can delete feedback" ON public.user_feedback;

CREATE POLICY "Learners submit own feedback"
ON public.user_feedback
FOR INSERT
TO authenticated
WITH CHECK (
  user_id = (select auth.uid())::text
  OR user_id = (
    select p.adesua_id
    from public.profiles p
    where p.id = (select auth.uid())
  )
);

CREATE POLICY "Feedback read own or admin"
ON public.user_feedback
FOR SELECT
TO authenticated
USING (
  public.is_admin()
  OR user_id = (select auth.uid())::text
  OR user_id = (
    select p.adesua_id
    from public.profiles p
    where p.id = (select auth.uid())
  )
);

CREATE POLICY "Admins update feedback"
ON public.user_feedback
FOR UPDATE
TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete feedback"
ON public.user_feedback
FOR DELETE
TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "avatars read" ON storage.objects;
CREATE POLICY "avatars read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND (
    owner_id = (select auth.uid())::text
    OR (storage.foldername(name))[1] = (select auth.uid())::text
    OR public.is_admin()
  )
);

DROP POLICY IF EXISTS "covers read" ON storage.objects;
CREATE POLICY "covers read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'covers'
  AND (
    public.is_approved()
    OR public.is_admin()
    OR owner_id = (select auth.uid())::text
  )
);

DROP POLICY IF EXISTS "branding read" ON storage.objects;
CREATE POLICY "branding read"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'institution-branding'
  AND (
    public.is_approved()
    OR public.is_admin()
    OR owner_id = (select auth.uid())::text
  )
);