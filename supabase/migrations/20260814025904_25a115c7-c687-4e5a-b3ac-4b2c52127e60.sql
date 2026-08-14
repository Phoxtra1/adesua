ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS recovery_code TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_recovery_code_key ON public.profiles (recovery_code) WHERE recovery_code IS NOT NULL;
CREATE INDEX IF NOT EXISTS profiles_adesua_id_idx ON public.profiles (adesua_id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  meta_adesua TEXT := NULLIF(NEW.raw_user_meta_data->>'adesua_id','');
  meta_recovery TEXT := NULLIF(NEW.raw_user_meta_data->>'recovery_code','');
BEGIN
  INSERT INTO public.profiles (id, adesua_id, recovery_code, email, name, institution_name, level, account_type)
  VALUES (
    NEW.id,
    COALESCE(meta_adesua, public.generate_adesua_id()),
    meta_recovery,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email,''),'@',1)),
    COALESCE(NEW.raw_user_meta_data->>'institution_name',''),
    COALESCE((NEW.raw_user_meta_data->>'level')::public.learning_level,'SHS'),
    COALESCE((NEW.raw_user_meta_data->>'account_type')::public.account_type,'individual')
  ) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $function$;