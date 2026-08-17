-- Migration: Fix Admin Approval Permissions & Seed Core Content
-- Date: 2026-08-17

-- 1. Grant EXECUTE permissions on core security helper functions to authenticated users
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_approved() TO authenticated, service_role;

-- 2. Ensure public.set_user_status handles status updates properly and grant execution
CREATE OR REPLACE FUNCTION public.set_user_status(_user_id UUID, _status public.user_status, _note TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  target_name TEXT;
BEGIN
  -- Verify caller is admin
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'not authorized: caller does not have admin permissions';
  END IF;

  -- Update target profile status
  UPDATE public.profiles
  SET status = _status,
      updated_at = NOW()
  WHERE id = _user_id
  RETURNING name INTO target_name;

  IF target_name IS NULL THEN
    RAISE EXCEPTION 'user profile not found for id %', _user_id;
  END IF;

  -- Send notification to target user
  INSERT INTO public.notifications (user_id, kind, title, body)
  VALUES (
    _user_id,
    'system',
    CASE _status
      WHEN 'approved' THEN 'Account Approved'
      WHEN 'rejected' THEN 'Account Registration Rejected'
      WHEN 'suspended' THEN 'Account Suspended'
      WHEN 'info_requested' THEN 'Information Requested'
      ELSE 'Account Status Updated'
    END,
    COALESCE(_note, CASE _status
      WHEN 'approved' THEN 'Your account has been verified and approved. Welcome to Adesua!'
      WHEN 'rejected' THEN 'Your account registration was not approved at this time.'
      WHEN 'suspended' THEN 'Your account access has been temporarily suspended by an administrator.'
      WHEN 'info_requested' THEN 'An administrator requires additional details to process your application.'
      ELSE 'Your account status has been changed to ' || _status::text || '.'
    END)
  );

  -- Log action in audit trail
  PERFORM public.write_audit('set_status_' || _status::text, target_name, jsonb_build_object('target_user_id', _user_id, 'note', _note));
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_user_status(UUID, public.user_status, TEXT) TO authenticated, service_role;

-- 3. Auto-grant admin role in user_roles table for all profiles with account_type = 'admin'
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role
FROM public.profiles
WHERE account_type = 'admin'
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. Seed initial production-ready learning materials if empty
INSERT INTO public.books (id, title, author, kind, category, subject_tag, level, access, price, description, objectives, raw, lessons, status)
VALUES 
(
  'b1000000-0000-0000-0000-000000000001',
  'Foundations of Digital Information Technology',
  'Adesua Curriculum Team',
  'adesua',
  'ICT & Computing',
  'General ICT',
  'SHS',
  'free',
  0,
  'Comprehensive introduction to digital literacy, hardware architectures, operating systems, and internet fundamentals.',
  '1. Master hardware component functions.\n2. Understand networking concepts.\n3. Apply digital productivity tools effectively.',
  '# Chapter 1: Digital Systems\nWelcome to ICT Foundations.\n\n# Chapter 2: Networking & Connectivity\nUnderstanding protocols, IP routing, and cloud infrastructure.',
  '[
    {"title": "1. Introduction to Digital Computing", "body": "Computing systems consist of hardware, software, user interfaces, and network communication layers. In modern education, understanding how processing units execute commands is essential for digital literacy."},
    {"title": "2. Networks, Internet & Cloud Systems", "body": "Networks connect devices using standard protocols (TCP/IP). Cloud platforms allow remote execution, file access, and collaborative learning workspaces."}
  ]'::jsonb,
  'published'
),
(
  'b1000000-0000-0000-0000-000000000002',
  'Introduction to Data Science & Artificial Intelligence',
  'Dr. Kwame Mensah',
  'adesua',
  'Science & Math',
  'Data Science',
  'Tertiary',
  'basic',
  0,
  'Explore core principles of data analysis, statistical modeling, machine learning concepts, and prompt engineering.',
  '1. Analyze dataset structures.\n2. Understand machine learning paradigms.\n3. Formulate effective AI prompts.',
  '# Chapter 1: AI Concepts\nIntroduction to Machine Learning.',
  '[
    {"title": "1. Machine Learning Fundamentals", "body": "Data science combines domain knowledge, statistical analysis, and algorithmic training to extract insights from structured and unstructured data."},
    {"title": "2. Prompt Engineering & Generative Tools", "body": "Generative AI systems process high-dimensional context embeddings to assist learners with research, writing, code generation, and problem solving."}
  ]'::jsonb,
  'published'
)
ON CONFLICT (id) DO NOTHING;

-- 5. Seed initial career pathways if empty
INSERT INTO public.careers (id, name, focus_programs, description, income, training, apprenticeships, part_time, opportunities, benefits, risks, challenges, jurisdictions, published)
VALUES
(
  'c1000000-0000-0000-0000-000000000001',
  'Software Engineering & Cloud Systems',
  'B.Sc. Computer Science, Computer Engineering, HND Information Technology',
  'Design, test, deploy, and maintain software applications, APIs, and cloud infrastructure.',
  'GHS 48,000 - GHS 180,000+ per annum',
  'Degree or Higher National Diploma in CS/IT or intensive accredited bootcamp certification.',
  'Available at tech hubs, software agencies, and remote startups.',
  'High availability for freelance contract development and remote consulting.',
  'Rapidly growing global demand across fintech, edtech, e-commerce, and enterprise automation.',
  'High compensation, flexible work environment, continuous learning.',
  'Sedentary work habits, continuous tech stack evolution requirements.',
  'Keeping up with rapid technological changes and frameworks.',
  'Global / Remote & Local Tech Hubs',
  true
)
ON CONFLICT (id) DO NOTHING;
