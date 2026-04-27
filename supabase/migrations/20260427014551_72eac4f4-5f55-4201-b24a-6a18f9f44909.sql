
-- ============ UNIDADES ============
CREATE TABLE public.unidades (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  nome text NOT NULL,
  slug text,
  endereco text,
  telefone text,
  cidade text,
  estado text,
  cor text DEFAULT '#c8932a',
  ativo boolean NOT NULL DEFAULT true,
  principal boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_unidades_clinic ON public.unidades(clinic_id, ativo);

ALTER TABLE public.unidades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê unidades" ON public.unidades FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Unidades públicas leitura" ON public.unidades FOR SELECT TO anon
  USING (ativo = true);
CREATE POLICY "Admin gerencia unidades" ON public.unidades FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

CREATE TRIGGER trg_unidades_updated BEFORE UPDATE ON public.unidades
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ Vínculos opcionais ============
ALTER TABLE public.agendamentos    ADD COLUMN IF NOT EXISTS unidade_id uuid;
ALTER TABLE public.profissionais   ADD COLUMN IF NOT EXISTS unidade_id_padrao uuid;
ALTER TABLE public.profissionais   ADD COLUMN IF NOT EXISTS user_id uuid;
ALTER TABLE public.salas           ADD COLUMN IF NOT EXISTS unidade_id uuid;

CREATE INDEX IF NOT EXISTS idx_agend_unidade ON public.agendamentos(unidade_id, data_horario);
CREATE INDEX IF NOT EXISTS idx_prof_user    ON public.profissionais(user_id);
CREATE INDEX IF NOT EXISTS idx_salas_unidade ON public.salas(unidade_id);

-- Profissional pode ler sua própria ficha
CREATE POLICY "Profissional vê sua ficha" ON public.profissionais FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- ============ FUNÇÕES PORTAL DO PROFISSIONAL ============

-- Lista as fichas de profissional ligadas ao usuário logado
CREATE OR REPLACE FUNCTION public.meus_profissionais()
RETURNS TABLE (id uuid, clinic_id uuid, nome text, especialidade text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.clinic_id, p.nome, p.especialidade
  FROM public.profissionais p
  WHERE p.user_id = auth.uid() AND p.ativo = true;
$$;

-- Agenda do profissional logado em um intervalo
CREATE OR REPLACE FUNCTION public.agenda_profissional_logado(
  _profissional_id uuid, _data_inicio date, _data_fim date
) RETURNS TABLE (
  id uuid,
  data_horario timestamptz,
  data_horario_fim timestamptz,
  status text,
  observacoes text,
  procedimento_nome text,
  duracao_minutos integer,
  cliente_nome text,
  cliente_telefone text,
  unidade_id uuid,
  sala_id uuid
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.profissionais
    WHERE id = _profissional_id AND user_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.data_horario,
    a.data_horario_fim,
    a.status,
    a.observacoes,
    COALESCE(pr.nome_popular, pr.procedimento) AS procedimento_nome,
    pr.duracao_minutos,
    COALESCE(pf.full_name, cc.nome) AS cliente_nome,
    COALESCE(pf.phone, cc.telefone) AS cliente_telefone,
    a.unidade_id,
    a.sala_id
  FROM public.agendamentos a
  JOIN public.procedimentos pr ON pr.id = a.procedimento_id
  LEFT JOIN public.profiles pf ON pf.id = a.user_id
  LEFT JOIN public.clientes_clinica cc
    ON cc.clinic_id = a.clinic_id AND cc.user_id = a.user_id
  WHERE a.profissional_id = _profissional_id
    AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
  ORDER BY a.data_horario;
END;
$$;

-- Comissões do profissional logado num período
CREATE OR REPLACE FUNCTION public.comissoes_profissional_periodo(
  _profissional_id uuid, _data_inicio date, _data_fim date
) RETURNS TABLE (
  total_atendimentos bigint,
  faturamento numeric,
  comissao_total numeric,
  detalhes jsonb
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _is_self boolean;
  _is_admin boolean;
  _clinic uuid;
BEGIN
  SELECT clinic_id INTO _clinic FROM public.profissionais WHERE id = _profissional_id;
  IF _clinic IS NULL THEN RAISE EXCEPTION 'Profissional não encontrado'; END IF;

  SELECT EXISTS(SELECT 1 FROM public.profissionais WHERE id = _profissional_id AND user_id = auth.uid())
    INTO _is_self;
  SELECT has_clinic_role(_clinic, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role])
    INTO _is_admin;

  IF NOT (_is_self OR _is_admin) THEN RAISE EXCEPTION 'Acesso negado'; END IF;

  RETURN QUERY
  WITH base AS (
    SELECT a.id AS agendamento_id,
           a.procedimento_id,
           t.valor_liquido,
           COALESCE(c.percentual, 0)::numeric AS pct,
           c.valor_fixo
    FROM public.agendamentos a
    JOIN public.transacoes t
      ON t.agendamento_id = a.id AND t.status = 'pago' AND t.tipo = 'entrada'
    LEFT JOIN public.comissoes_profissional c
      ON c.profissional_id = a.profissional_id
      AND (c.procedimento_id = a.procedimento_id OR c.procedimento_id IS NULL)
      AND c.ativo = true
    WHERE a.profissional_id = _profissional_id
      AND a.status IN ('concluido','realizado')
      AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
  ),
  calc AS (
    SELECT agendamento_id, valor_liquido,
      COALESCE(valor_fixo, valor_liquido * pct / 100.0) AS comissao
    FROM base
  )
  SELECT
    COUNT(*)::bigint,
    COALESCE(SUM(valor_liquido),0),
    COALESCE(SUM(comissao),0),
    jsonb_build_object(
      'periodo', jsonb_build_object('inicio', _data_inicio, 'fim', _data_fim),
      'profissional_id', _profissional_id
    )
  FROM calc;
END;
$$;
