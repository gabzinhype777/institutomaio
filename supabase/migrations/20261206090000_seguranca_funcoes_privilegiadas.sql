-- Segurança: funções privilegiadas (SECURITY DEFINER) deixam de ser públicas.
-- Antes, 35 funções podiam ser chamadas sem login pela API (/rest/v1/rpc/...),
-- algumas sem checar quem chamava (agendar em nome de outra pessoa, ler aniversários
-- e clientes de qualquer clínica, buscar agendamentos por CPF).
-- Regra nova: o próprio dono do dado, a equipe da clínica ou o servidor (service_role, ex.: n8n).

-- 1) Perfis: só quem está logado passa por essas políticas.
ALTER POLICY "Admins podem ler todos os perfis" ON public.profiles TO authenticated;
ALTER POLICY "Usuários podem ver seu próprio perfil" ON public.profiles TO authenticated;

-- 2) Funções que não checavam quem chamava.
CREATE OR REPLACE FUNCTION public.agendar_consulta(_user_id uuid, _procedimento_id bigint, _profissional_id uuid, _data_horario timestamp with time zone, _observacoes text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _duracao integer;
  _fim timestamptz;
  _id uuid;
  _clinic uuid;
BEGIN
  SELECT duracao_minutos, clinic_id INTO _duracao, _clinic
  FROM procedimentos WHERE id = _procedimento_id;

  IF _duracao IS NULL THEN
    RAISE EXCEPTION 'Procedimento não encontrado';
  END IF;

  -- Só o próprio paciente, alguém da equipe da clínica ou o servidor podem agendar.
  IF NOT (
    coalesce(auth.jwt() ->> 'role', '') = 'service_role'
    OR (auth.uid() IS NOT NULL AND auth.uid() = _user_id)
    OR public.is_clinic_member(_clinic, auth.uid())
  ) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;

  _fim := _data_horario + (_duracao || ' minutes')::interval;

  PERFORM 1 FROM agendamentos
  WHERE profissional_id = _profissional_id
    AND status != 'cancelado'
    AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  FOR UPDATE;

  IF EXISTS (
    SELECT 1 FROM agendamentos
    WHERE profissional_id = _profissional_id
      AND status != 'cancelado'
      AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  ) THEN
    RAISE EXCEPTION 'HORARIO_INDISPONIVEL';
  END IF;

  INSERT INTO agendamentos (clinic_id, user_id, procedimento_id, profissional_id, data_horario, observacoes)
  VALUES (_clinic, _user_id, _procedimento_id, _profissional_id, _data_horario, _observacoes)
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.aniversariantes_mes(_clinic_id uuid, _mes integer)
 RETURNS TABLE(id uuid, nome text, telefone text, dia integer, total_gasto numeric)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT c.id, c.nome, c.telefone,
    EXTRACT(DAY FROM c.data_nascimento)::int AS dia, c.total_gasto
  FROM public.clientes_clinica c
  WHERE c.clinic_id = _clinic_id
    AND c.data_nascimento IS NOT NULL
    AND EXTRACT(MONTH FROM c.data_nascimento) = _mes
    AND (coalesce(auth.jwt() ->> 'role', '') = 'service_role' OR public.is_clinic_member(_clinic_id, auth.uid()))
  ORDER BY EXTRACT(DAY FROM c.data_nascimento);
$function$;

CREATE OR REPLACE FUNCTION public.clientes_em_risco(_clinic_id uuid, _dias_sem_voltar integer DEFAULT 90)
 RETURNS TABLE(id uuid, nome text, telefone text, ultima_visita timestamp with time zone, dias_ausente integer, total_gasto numeric, total_visitas integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT c.id, c.nome, c.telefone, c.ultima_visita,
    EXTRACT(DAY FROM (now() - c.ultima_visita))::int AS dias_ausente,
    c.total_gasto, c.total_visitas
  FROM public.clientes_clinica c
  WHERE c.clinic_id = _clinic_id
    AND c.ultima_visita IS NOT NULL
    AND c.ultima_visita < now() - (_dias_sem_voltar || ' days')::interval
    AND (coalesce(auth.jwt() ->> 'role', '') = 'service_role' OR public.is_clinic_member(_clinic_id, auth.uid()))
  ORDER BY c.total_gasto DESC;
$function$;

CREATE OR REPLACE FUNCTION public.contar_atendimentos_com_profissional(_user_id uuid, _profissional_id uuid)
 RETURNS bigint
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT count(*)
  FROM agendamentos
  WHERE user_id = _user_id
    AND profissional_id = _profissional_id
    AND status != 'cancelado'
    AND (
      coalesce(auth.jwt() ->> 'role', '') = 'service_role'
      OR _user_id = auth.uid()
      OR EXISTS (
        SELECT 1 FROM public.profissionais pr
        WHERE pr.id = _profissional_id AND public.is_clinic_member(pr.clinic_id, auth.uid())
      )
    );
$function$;

CREATE OR REPLACE FUNCTION public.get_profissional_preferido(_user_id uuid, _especialidade text)
 RETURNS TABLE(profissional_id uuid, profissional_nome text, total_atendimentos bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
 SELECT a.profissional_id,p.nome,COUNT(*) FROM public.agendamentos a JOIN public.profissionais p ON p.id=a.profissional_id
 WHERE a.user_id=_user_id AND EXISTS (SELECT 1 FROM unnest(string_to_array(p.especialidade,',')) s WHERE btrim(s)=btrim(_especialidade)) AND a.status<>'cancelado' AND a.profissional_id IS NOT NULL
   AND (coalesce(auth.jwt() ->> 'role', '') = 'service_role' OR _user_id = auth.uid() OR public.is_clinic_member(p.clinic_id, auth.uid()))
 GROUP BY a.profissional_id,p.nome ORDER BY COUNT(*) DESC,MAX(a.data_horario) DESC LIMIT 1;
$function$;

-- 3) Sem login, nenhuma função privilegiada; o servidor (service_role) continua podendo tudo.
DO $$
DECLARE f record;
BEGIN
  FOR f IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
  LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
  END LOOP;
END $$;

-- 4) Gatilhos e busca por CPF: nem usuário logado chama pela API (só o banco e o servidor).
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.recalcular_metricas_cliente() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.trigger_consumir_pacote() FROM authenticated;
REVOKE EXECUTE ON FUNCTION public.buscar_agendamento_completo(text) FROM authenticated;
