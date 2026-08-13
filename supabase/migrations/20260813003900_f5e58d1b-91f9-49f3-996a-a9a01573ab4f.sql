-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin','moderator','user');
CREATE TYPE public.user_status AS ENUM ('pending','info_requested','approved','rejected','suspended');
CREATE TYPE public.account_type AS ENUM ('individual','institution','admin');
CREATE TYPE public.learning_level AS ENUM ('JHS','SHS','Tertiary','Professional');
CREATE TYPE public.plan_tier AS ENUM ('none','basic','growth','pro');
CREATE TYPE public.institution_type AS ENUM ('school','college','university','tvet','apprenticeship','government_agency','ngo','corporate');
CREATE TYPE public.institution_role AS ENUM ('institution_admin','institution_staff','institution_learner');
CREATE TYPE public.institution_status AS ENUM ('pending','approved','suspended','rejected');

-- ============ SHARED FUNCTIONS ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ PROFILES ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  adesua_id TEXT NOT NULL UNIQUE,
  email TEXT,
  name TEXT NOT NULL DEFAULT '',
  institution_name TEXT NOT NULL DEFAULT '',
  level public.learning_level NOT NULL DEFAULT 'SHS',
  account_type public.account_type NOT NULL DEFAULT 'individual',
  status public.user_status NOT NULL DEFAULT 'pending',
  plan public.plan_tier NOT NULL DEFAULT 'none',
  photo_url TEXT,
  bio TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  goals TEXT[] NOT NULL DEFAULT '{}',
  career_interests TEXT[] NOT NULL DEFAULT '{}',
  language TEXT NOT NULL DEFAULT 'en',
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  online BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_profiles_status ON public.profiles(status);
CREATE INDEX idx_profiles_account_type ON public.profiles(account_type);
CREATE INDEX idx_profiles_created_at ON public.profiles(created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ============ USER ROLES ============
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
CREATE INDEX idx_user_roles_user ON public.user_roles(user_id);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_approved()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND status = 'approved');
$$;

CREATE POLICY "own profile read" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "admin profile read" ON public.profiles FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "admin profile update" ON public.profiles FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "admin profile delete" ON public.profiles FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "own roles read" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

-- ============ ADESUA ID + PROFILE BOOTSTRAP ============
CREATE OR REPLACE FUNCTION public.generate_adesua_id()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE candidate TEXT;
BEGIN
  LOOP
    candidate := 'ADS-' || lpad((floor(random()*900000)::int + 100000)::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.profiles WHERE adesua_id = candidate);
  END LOOP;
  RETURN candidate;
END; $$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, adesua_id, email, name, institution_name, level, account_type)
  VALUES (
    NEW.id,
    public.generate_adesua_id(),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(COALESCE(NEW.email,''),'@',1)),
    COALESCE(NEW.raw_user_meta_data->>'institution_name',''),
    COALESCE((NEW.raw_user_meta_data->>'level')::public.learning_level,'SHS'),
    COALESCE((NEW.raw_user_meta_data->>'account_type')::public.account_type,'individual')
  ) ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user') ON CONFLICT DO NOTHING;
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ INSTITUTIONS ============
CREATE TABLE public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  type public.institution_type NOT NULL DEFAULT 'school',
  country TEXT,
  region TEXT,
  address TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  website TEXT,
  logo_url TEXT,
  brand_primary TEXT,
  brand_secondary TEXT,
  ai_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  license_seats INTEGER NOT NULL DEFAULT 0,
  license_expires_at TIMESTAMPTZ,
  plan public.plan_tier NOT NULL DEFAULT 'none',
  status public.institution_status NOT NULL DEFAULT 'pending',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_institutions_status ON public.institutions(status);
CREATE INDEX idx_institutions_type ON public.institutions(type);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institutions TO authenticated;
GRANT ALL ON public.institutions TO service_role;
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.institution_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.institution_role NOT NULL DEFAULT 'institution_learner',
  campus_id UUID,
  department_id UUID,
  cohort_id UUID,
  status public.user_status NOT NULL DEFAULT 'approved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, user_id)
);
CREATE INDEX idx_inst_members_user ON public.institution_members(user_id);
CREATE INDEX idx_inst_members_inst ON public.institution_members(institution_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_members TO authenticated;
GRANT ALL ON public.institution_members TO service_role;
ALTER TABLE public.institution_members ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_institution_member(_institution_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.institution_members WHERE institution_id = _institution_id AND user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_institution_admin(_institution_id UUID)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.institution_members
    WHERE institution_id = _institution_id AND user_id = auth.uid() AND role = 'institution_admin'
  );
$$;

CREATE TABLE public.institution_campuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  location TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_campuses_inst ON public.institution_campuses(institution_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_campuses TO authenticated;
GRANT ALL ON public.institution_campuses TO service_role;
ALTER TABLE public.institution_campuses ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.institution_departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  campus_id UUID REFERENCES public.institution_campuses(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_departments_inst ON public.institution_departments(institution_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_departments TO authenticated;
GRANT ALL ON public.institution_departments TO service_role;
ALTER TABLE public.institution_departments ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.institution_cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  department_id UUID REFERENCES public.institution_departments(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  academic_year TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_cohorts_inst ON public.institution_cohorts(institution_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_cohorts TO authenticated;
GRANT ALL ON public.institution_cohorts TO service_role;
ALTER TABLE public.institution_cohorts ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.institution_members
  ADD CONSTRAINT fk_member_campus FOREIGN KEY (campus_id) REFERENCES public.institution_campuses(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_member_department FOREIGN KEY (department_id) REFERENCES public.institution_departments(id) ON DELETE SET NULL,
  ADD CONSTRAINT fk_member_cohort FOREIGN KEY (cohort_id) REFERENCES public.institution_cohorts(id) ON DELETE SET NULL;

CREATE TABLE public.institution_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role public.institution_role NOT NULL DEFAULT 'institution_learner',
  cohort_id UUID REFERENCES public.institution_cohorts(id) ON DELETE SET NULL,
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16),'hex'),
  accepted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '30 days'),
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_invitations_inst ON public.institution_invitations(institution_id);
CREATE INDEX idx_invitations_email ON public.institution_invitations(lower(email));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.institution_invitations TO authenticated;
GRANT ALL ON public.institution_invitations TO service_role;
ALTER TABLE public.institution_invitations ENABLE ROW LEVEL SECURITY;

-- institution policies
CREATE POLICY "inst read" ON public.institutions FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_member(id));
CREATE POLICY "inst create" ON public.institutions FOR INSERT TO authenticated
  WITH CHECK (created_by = auth.uid() OR public.is_admin());
CREATE POLICY "inst update" ON public.institutions FOR UPDATE TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(id));
CREATE POLICY "inst delete" ON public.institutions FOR DELETE TO authenticated USING (public.is_admin());
CREATE TRIGGER trg_inst_updated BEFORE UPDATE ON public.institutions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE POLICY "members read" ON public.institution_members FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin() OR public.is_institution_admin(institution_id));
CREATE POLICY "members write" ON public.institution_members FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

CREATE POLICY "campus read" ON public.institution_campuses FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_member(institution_id));
CREATE POLICY "campus write" ON public.institution_campuses FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

CREATE POLICY "dept read" ON public.institution_departments FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_member(institution_id));
CREATE POLICY "dept write" ON public.institution_departments FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

CREATE POLICY "cohort read" ON public.institution_cohorts FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_member(institution_id));
CREATE POLICY "cohort write" ON public.institution_cohorts FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

CREATE POLICY "invite read" ON public.institution_invitations FOR SELECT TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id));
CREATE POLICY "invite write" ON public.institution_invitations FOR ALL TO authenticated
  USING (public.is_admin() OR public.is_institution_admin(institution_id))
  WITH CHECK (public.is_admin() OR public.is_institution_admin(institution_id));

CREATE OR REPLACE FUNCTION public.generate_institution_id()
RETURNS TEXT LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE candidate TEXT;
BEGIN
  LOOP
    candidate := 'INS-' || lpad((floor(random()*900000)::int + 100000)::text, 6, '0');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.institutions WHERE institution_id = candidate);
  END LOOP;
  RETURN candidate;
END; $$;

CREATE OR REPLACE FUNCTION public.set_institution_id()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.institution_id IS NULL OR NEW.institution_id = '' THEN
    NEW.institution_id := public.generate_institution_id();
  END IF;
  RETURN NEW;
END; $$;
ALTER TABLE public.institutions ALTER COLUMN institution_id DROP NOT NULL;
CREATE TRIGGER trg_inst_id BEFORE INSERT ON public.institutions FOR EACH ROW EXECUTE FUNCTION public.set_institution_id();