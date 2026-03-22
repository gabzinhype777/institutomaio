
-- Drop RLS policies for recepcionista and profissional
DROP POLICY IF EXISTS "Recepcionista pode ver todos os agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Recepcionista pode atualizar agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Profissional pode ver seus agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Recepcionista pode ler perfis" ON public.profiles;
DROP POLICY IF EXISTS "Profissional pode gerenciar suas excecoes" ON public.excecoes_profissional;
DROP POLICY IF EXISTS "Profissional pode gerenciar seus horarios" ON public.horarios_profissional;

-- Drop functions
DROP FUNCTION IF EXISTS public.has_staff_role(uuid);
DROP FUNCTION IF EXISTS public.get_profissional_by_user_id(uuid);

-- Drop user_id column from profissionais
ALTER TABLE public.profissionais DROP COLUMN IF EXISTS user_id;


