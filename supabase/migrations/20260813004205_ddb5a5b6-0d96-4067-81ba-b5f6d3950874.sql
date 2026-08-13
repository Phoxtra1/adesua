-- COVERS (public read)
CREATE POLICY "covers read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'covers');
CREATE POLICY "covers admin write" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'covers' AND public.is_admin());
CREATE POLICY "covers admin update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'covers' AND public.is_admin());
CREATE POLICY "covers admin delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'covers' AND public.is_admin());

-- INSTITUTION BRANDING
CREATE POLICY "branding read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'institution-branding');
CREATE POLICY "branding write" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'institution-branding' AND public.is_admin())
  WITH CHECK (bucket_id = 'institution-branding' AND public.is_admin());

-- MATERIALS (approved learners read)
CREATE POLICY "materials read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'materials' AND (public.is_approved() OR public.is_admin()));
CREATE POLICY "materials admin write" ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'materials' AND public.is_admin())
  WITH CHECK (bucket_id = 'materials' AND public.is_admin());

-- VERIFICATION (own folder + admin)
CREATE POLICY "verification own read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'verification' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
CREATE POLICY "verification own write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'verification' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "verification own delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'verification' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));

-- AVATARS
CREATE POLICY "avatars read" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'avatars');
CREATE POLICY "avatars own write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars own update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "avatars own delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

-- PORTFOLIO
CREATE POLICY "portfolio own read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'portfolio' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
CREATE POLICY "portfolio own write" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'portfolio' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "portfolio own update" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'portfolio' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "portfolio own delete" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'portfolio' AND (storage.foldername(name))[1] = auth.uid()::text);