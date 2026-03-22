-- 1. Remove FK to auth.users (keeps FK to profiles)
ALTER TABLE public.agendamentos DROP CONSTRAINT IF EXISTS agendamentos_user_id_fkey;

-- 2. Recreate view with security_invoker
DROP VIEW IF EXISTS public.view_atendimento_bot;
CREATE VIEW public.view_atendimento_bot WITH (security_invoker = on) AS
  SELECT id, full_name, cpf, phone
  FROM public.profiles;

