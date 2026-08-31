DROP POLICY IF EXISTS "Admins read payout details" ON public.referrer_payout_details;
CREATE POLICY "Admins read payout details" ON public.referrer_payout_details FOR SELECT TO authenticated USING (public.is_admin());
GRANT SELECT ON public.referrer_payout_details TO authenticated;