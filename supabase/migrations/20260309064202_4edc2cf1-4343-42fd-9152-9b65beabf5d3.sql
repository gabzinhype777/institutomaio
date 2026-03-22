
-- Revogar acesso à view para anon e authenticated
REVOKE ALL ON public.view_atendimento_bot FROM anon;
REVOKE ALL ON public.view_atendimento_bot FROM authenticated;
-- Apenas service_role (edge functions) pode acessar
GRANT SELECT ON public.view_atendimento_bot TO service_role;


