
-- ============ TRANSAÇÕES ============
CREATE TABLE public.transacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  agendamento_id uuid,
  profissional_id uuid,
  user_id uuid,
  tipo text NOT NULL DEFAULT 'entrada', -- entrada | saida
  categoria text NOT NULL DEFAULT 'servico', -- servico | produto | despesa | salario | outro
  descricao text NOT NULL,
  valor_bruto numeric(12,2) NOT NULL DEFAULT 0,
  desconto numeric(12,2) NOT NULL DEFAULT 0,
  valor_liquido numeric(12,2) NOT NULL DEFAULT 0,
  forma_pagamento text NOT NULL DEFAULT 'dinheiro', -- dinheiro | pix | credito | debito | boleto | outro
  parcelas integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'pago', -- pendente | pago | cancelado | estornado
  data_transacao timestamptz NOT NULL DEFAULT now(),
  data_vencimento date,
  observacoes text,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_transacoes_clinic_data ON public.transacoes(clinic_id, data_transacao DESC);
CREATE INDEX idx_transacoes_agendamento ON public.transacoes(agendamento_id);
CREATE INDEX idx_transacoes_profissional ON public.transacoes(profissional_id);
CREATE INDEX idx_transacoes_status ON public.transacoes(clinic_id, status);

ALTER TABLE public.transacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê transações da clínica"
ON public.transacoes FOR SELECT TO authenticated
USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Admin gerencia transações"
ON public.transacoes FOR ALL TO authenticated
USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role, 'reception'::clinic_role]))
WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role, 'reception'::clinic_role]));

-- ============ COMISSÕES ============
CREATE TABLE public.comissoes_profissional (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  profissional_id uuid NOT NULL,
  procedimento_id bigint, -- NULL = padrão para todos os serviços
  percentual numeric(5,2) NOT NULL DEFAULT 0,
  valor_fixo numeric(12,2),
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(profissional_id, procedimento_id)
);

CREATE INDEX idx_comissoes_clinic ON public.comissoes_profissional(clinic_id);
ALTER TABLE public.comissoes_profissional ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê comissões"
ON public.comissoes_profissional FOR SELECT TO authenticated
USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Admin gerencia comissões"
ON public.comissoes_profissional FOR ALL TO authenticated
USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role]))
WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role]));

-- ============ CAIXA DIÁRIO ============
CREATE TABLE public.caixa_diario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  data date NOT NULL,
  aberto_por uuid,
  fechado_por uuid,
  saldo_inicial numeric(12,2) NOT NULL DEFAULT 0,
  saldo_esperado numeric(12,2),
  saldo_real numeric(12,2),
  diferenca numeric(12,2),
  status text NOT NULL DEFAULT 'aberto', -- aberto | fechado
  observacoes text,
  aberto_em timestamptz NOT NULL DEFAULT now(),
  fechado_em timestamptz,
  UNIQUE(clinic_id, data)
);

ALTER TABLE public.caixa_diario ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê caixa"
ON public.caixa_diario FOR SELECT TO authenticated
USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Admin gerencia caixa"
ON public.caixa_diario FOR ALL TO authenticated
USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role, 'reception'::clinic_role]))
WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role, 'reception'::clinic_role]));

-- ============ METAS ============
CREATE TABLE public.metas_clinica (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  ano integer NOT NULL,
  mes integer NOT NULL,
  meta_faturamento numeric(12,2) NOT NULL DEFAULT 0,
  meta_atendimentos integer NOT NULL DEFAULT 0,
  meta_novos_clientes integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(clinic_id, ano, mes)
);

ALTER TABLE public.metas_clinica ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê metas"
ON public.metas_clinica FOR SELECT TO authenticated
USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Owner/admin gerencia metas"
ON public.metas_clinica FOR ALL TO authenticated
USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role]))
WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role, 'admin'::clinic_role]));

-- ============ TRIGGERS ============
CREATE OR REPLACE FUNCTION public.calc_valor_liquido()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.valor_liquido := COALESCE(NEW.valor_bruto, 0) - COALESCE(NEW.desconto, 0);
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_calc_valor_liquido
BEFORE INSERT OR UPDATE ON public.transacoes
FOR EACH ROW EXECUTE FUNCTION public.calc_valor_liquido();

-- ============ FUNÇÕES BI ============
CREATE OR REPLACE FUNCTION public.dashboard_metricas(
  _clinic_id uuid,
  _data_inicio date,
  _data_fim date
)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _result jsonb;
  _faturamento numeric;
  _despesas numeric;
  _total_atendimentos integer;
  _total_no_show integer;
  _ticket_medio numeric;
  _novos_clientes integer;
BEGIN
  IF NOT is_clinic_member(_clinic_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  SELECT COALESCE(SUM(valor_liquido) FILTER (WHERE tipo = 'entrada' AND status = 'pago'), 0),
         COALESCE(SUM(valor_liquido) FILTER (WHERE tipo = 'saida' AND status = 'pago'), 0)
  INTO _faturamento, _despesas
  FROM transacoes
  WHERE clinic_id = _clinic_id
    AND data_transacao::date BETWEEN _data_inicio AND _data_fim;

  SELECT COUNT(*), COUNT(*) FILTER (WHERE status = 'no_show' OR (status = 'pendente' AND data_horario < now() - interval '1 hour'))
  INTO _total_atendimentos, _total_no_show
  FROM agendamentos
  WHERE clinic_id = _clinic_id
    AND data_horario::date BETWEEN _data_inicio AND _data_fim;

  _ticket_medio := CASE WHEN _total_atendimentos > 0 THEN _faturamento / _total_atendimentos ELSE 0 END;

  SELECT COUNT(DISTINCT user_id) INTO _novos_clientes
  FROM agendamentos a
  WHERE a.clinic_id = _clinic_id
    AND a.created_at::date BETWEEN _data_inicio AND _data_fim
    AND NOT EXISTS (
      SELECT 1 FROM agendamentos a2
      WHERE a2.clinic_id = _clinic_id
        AND a2.user_id = a.user_id
        AND a2.created_at < _data_inicio
    );

  _result := jsonb_build_object(
    'faturamento', _faturamento,
    'despesas', _despesas,
    'lucro', _faturamento - _despesas,
    'total_atendimentos', _total_atendimentos,
    'total_no_show', _total_no_show,
    'taxa_no_show', CASE WHEN _total_atendimentos > 0 THEN ROUND((_total_no_show::numeric / _total_atendimentos) * 100, 2) ELSE 0 END,
    'ticket_medio', ROUND(_ticket_medio, 2),
    'novos_clientes', _novos_clientes
  );

  RETURN _result;
END;
$$;

CREATE OR REPLACE FUNCTION public.ranking_servicos(
  _clinic_id uuid,
  _data_inicio date,
  _data_fim date
)
RETURNS TABLE(procedimento_id bigint, nome text, total_atendimentos bigint, receita numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, p.procedimento, COUNT(a.id), COALESCE(SUM(t.valor_liquido), 0)
  FROM procedimentos p
  LEFT JOIN agendamentos a ON a.procedimento_id = p.id
    AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
    AND a.status NOT IN ('cancelado', 'no_show')
  LEFT JOIN transacoes t ON t.agendamento_id = a.id AND t.status = 'pago'
  WHERE p.clinic_id = _clinic_id AND is_clinic_member(_clinic_id, auth.uid())
  GROUP BY p.id, p.procedimento
  HAVING COUNT(a.id) > 0
  ORDER BY COALESCE(SUM(t.valor_liquido), 0) DESC
  LIMIT 10;
$$;

CREATE OR REPLACE FUNCTION public.ranking_profissionais(
  _clinic_id uuid,
  _data_inicio date,
  _data_fim date
)
RETURNS TABLE(profissional_id uuid, nome text, total_atendimentos bigint, receita numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT pr.id, pr.nome, COUNT(a.id), COALESCE(SUM(t.valor_liquido), 0)
  FROM profissionais pr
  LEFT JOIN agendamentos a ON a.profissional_id = pr.id
    AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
    AND a.status NOT IN ('cancelado', 'no_show')
  LEFT JOIN transacoes t ON t.agendamento_id = a.id AND t.status = 'pago'
  WHERE pr.clinic_id = _clinic_id AND is_clinic_member(_clinic_id, auth.uid())
  GROUP BY pr.id, pr.nome
  HAVING COUNT(a.id) > 0
  ORDER BY COALESCE(SUM(t.valor_liquido), 0) DESC
  LIMIT 10;
$$;

CREATE OR REPLACE FUNCTION public.faturamento_diario(
  _clinic_id uuid,
  _data_inicio date,
  _data_fim date
)
RETURNS TABLE(dia date, faturamento numeric, atendimentos bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT 
    gs::date as dia,
    COALESCE(SUM(t.valor_liquido), 0) as faturamento,
    COUNT(DISTINCT a.id) as atendimentos
  FROM generate_series(_data_inicio, _data_fim, '1 day'::interval) gs
  LEFT JOIN transacoes t ON t.clinic_id = _clinic_id 
    AND t.data_transacao::date = gs::date 
    AND t.tipo = 'entrada' AND t.status = 'pago'
  LEFT JOIN agendamentos a ON a.clinic_id = _clinic_id 
    AND a.data_horario::date = gs::date 
    AND a.status NOT IN ('cancelado', 'no_show')
  WHERE is_clinic_member(_clinic_id, auth.uid())
  GROUP BY gs::date
  ORDER BY gs::date;
$$;
