
-- =============================================
-- 1. REMOVER POLICY "Permitir leitura anon" (profiles expostos publicamente)
-- =============================================
DROP POLICY IF EXISTS "Permitir leitura anon" ON public.profiles;

-- =============================================
-- 2. REMOVER POLICY "Liberar tudo" (agendamentos expostos publicamente)
-- =============================================
DROP POLICY IF EXISTS "Liberar tudo" ON public.agendamentos;

-- =============================================
-- 3. BLOQUEAR ESCALAÇÃO DE PRIVILÉGIO (impedir UPDATE no campo role)
-- =============================================
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (
  auth.uid() = id
  AND role IS NOT DISTINCT FROM (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
);

-- =============================================
-- 4. PROTEGER view_atendimento_bot com RLS
-- =============================================
ALTER VIEW public.view_atendimento_bot SET (security_invoker = on);

-- =============================================
-- 5. CORRIGIR search_path em funções sem search_path definido
-- =============================================
CREATE OR REPLACE FUNCTION public.buscar_agendamento_completo(p_cpf text)
 RETURNS SETOF agendamentos
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path = public
AS $function$
  SELECT * FROM agendamentos 
  WHERE cpf = p_cpf;
$function$;

CREATE OR REPLACE FUNCTION public.calc_data_horario_fim()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path = public
AS $function$
BEGIN
  SELECT NEW.data_horario + (p.duracao_minutos || ' minutes')::interval
  INTO NEW.data_horario_fim
  FROM public.procedimentos p
  WHERE p.id = NEW.procedimento_id;
  
  RETURN NEW;
END;
$function$;


