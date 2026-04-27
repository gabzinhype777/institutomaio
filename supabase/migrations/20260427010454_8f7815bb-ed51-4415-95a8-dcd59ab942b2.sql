
-- ============ CLIENTES_CLINICA (CRM 360) ============
CREATE TABLE public.clientes_clinica (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  user_id uuid,
  cpf text,
  nome text NOT NULL,
  telefone text,
  email text,
  data_nascimento date,
  tags text[] DEFAULT '{}',
  observacoes_privadas text,
  total_gasto numeric NOT NULL DEFAULT 0,
  total_visitas integer NOT NULL DEFAULT 0,
  ultima_visita timestamptz,
  primeira_visita timestamptz,
  ticket_medio numeric NOT NULL DEFAULT 0,
  risco_churn text NOT NULL DEFAULT 'baixo',
  origem text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (clinic_id, cpf)
);
CREATE INDEX idx_clientes_clinic ON public.clientes_clinica(clinic_id);
CREATE INDEX idx_clientes_user ON public.clientes_clinica(user_id);
ALTER TABLE public.clientes_clinica ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê clientes da clínica" ON public.clientes_clinica FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe gerencia clientes" ON public.clientes_clinica FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role,'professional'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role,'professional'::clinic_role]));
CREATE POLICY "Cliente vê seu próprio registro" ON public.clientes_clinica FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- ============ ANAMNESES ============
CREATE TABLE public.anamneses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid NOT NULL REFERENCES public.clientes_clinica(id) ON DELETE CASCADE,
  profissional_id uuid,
  campos jsonb NOT NULL DEFAULT '{}',
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_anamneses_cliente ON public.anamneses(cliente_id);
ALTER TABLE public.anamneses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê anamneses" ON public.anamneses FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe gerencia anamneses" ON public.anamneses FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]));

-- ============ ANOTAÇÕES INTERNAS ============
CREATE TABLE public.anotacoes_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid NOT NULL REFERENCES public.clientes_clinica(id) ON DELETE CASCADE,
  autor_id uuid,
  conteudo text NOT NULL,
  importante boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_anotacoes_cliente ON public.anotacoes_cliente(cliente_id);
ALTER TABLE public.anotacoes_cliente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê anotações" ON public.anotacoes_cliente FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe gerencia anotações" ON public.anotacoes_cliente FOR ALL TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()))
  WITH CHECK (is_clinic_member(clinic_id, auth.uid()));

-- ============ AVALIAÇÕES / NPS ============
CREATE TABLE public.avaliacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  agendamento_id uuid,
  cliente_id uuid REFERENCES public.clientes_clinica(id) ON DELETE SET NULL,
  profissional_id uuid,
  nota integer NOT NULL CHECK (nota BETWEEN 1 AND 5),
  nps integer CHECK (nps BETWEEN 0 AND 10),
  comentario text,
  publico boolean NOT NULL DEFAULT true,
  token_publico text UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  respondido_em timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_avaliacoes_clinic ON public.avaliacoes(clinic_id);
ALTER TABLE public.avaliacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê avaliações" ON public.avaliacoes FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Avaliações públicas via token" ON public.avaliacoes FOR SELECT TO anon
  USING (publico = true);
CREATE POLICY "Qualquer um cria avaliação com token" ON public.avaliacoes FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- ============ FIDELIDADE ============
CREATE TABLE public.fidelidade_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL UNIQUE,
  ativo boolean NOT NULL DEFAULT false,
  pontos_por_real numeric NOT NULL DEFAULT 1,
  pontos_para_resgate integer NOT NULL DEFAULT 100,
  valor_resgate numeric NOT NULL DEFAULT 10,
  validade_dias integer NOT NULL DEFAULT 365,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.fidelidade_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê config fidelidade" ON public.fidelidade_config FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Admin gerencia config fidelidade" ON public.fidelidade_config FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

CREATE TABLE public.fidelidade_pontos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid NOT NULL REFERENCES public.clientes_clinica(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'ganho', -- ganho | resgate | expiracao
  pontos integer NOT NULL,
  motivo text,
  agendamento_id uuid,
  expira_em date,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_fid_cliente ON public.fidelidade_pontos(cliente_id);
ALTER TABLE public.fidelidade_pontos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê pontos" ON public.fidelidade_pontos FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe gerencia pontos" ON public.fidelidade_pontos FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]));

-- ============ LISTA DE ESPERA ============
CREATE TABLE public.lista_espera (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid REFERENCES public.clientes_clinica(id) ON DELETE CASCADE,
  user_id uuid,
  procedimento_id bigint,
  profissional_id uuid,
  data_preferida date,
  periodo text, -- manha | tarde | noite | qualquer
  prioridade integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'aguardando', -- aguardando | notificado | agendado | desistiu
  notificado_em timestamptz,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_espera_clinic ON public.lista_espera(clinic_id, status);
ALTER TABLE public.lista_espera ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê lista de espera" ON public.lista_espera FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe gerencia lista de espera" ON public.lista_espera FOR ALL TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()))
  WITH CHECK (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Cliente vê sua espera" ON public.lista_espera FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Cliente entra na espera" ON public.lista_espera FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============ CAMPANHAS ============
CREATE TABLE public.campanhas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL, -- aniversario | reativacao | pos_atendimento | retorno | personalizada
  ativa boolean NOT NULL DEFAULT true,
  canal text NOT NULL DEFAULT 'whatsapp', -- whatsapp | email | ambos
  template text NOT NULL,
  gatilho_dias integer, -- e.g. 60 dias sem voltar
  cupom_codigo text,
  cupom_desconto numeric,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_campanhas_clinic ON public.campanhas(clinic_id, ativa);
ALTER TABLE public.campanhas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê campanhas" ON public.campanhas FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Admin gerencia campanhas" ON public.campanhas FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

CREATE TABLE public.mensagens_enviadas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  campanha_id uuid REFERENCES public.campanhas(id) ON DELETE SET NULL,
  cliente_id uuid REFERENCES public.clientes_clinica(id) ON DELETE SET NULL,
  canal text NOT NULL,
  destino text NOT NULL,
  conteudo text NOT NULL,
  status text NOT NULL DEFAULT 'enviado', -- enviado | falhou | lido
  erro text,
  enviado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_msg_clinic ON public.mensagens_enviadas(clinic_id, enviado_em DESC);
ALTER TABLE public.mensagens_enviadas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê mensagens" ON public.mensagens_enviadas FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Sistema/admin grava mensagens" ON public.mensagens_enviadas FOR INSERT TO authenticated
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]));

-- ============ TRIGGERS ============
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER trg_clientes_updated BEFORE UPDATE ON public.clientes_clinica
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_anamneses_updated BEFORE UPDATE ON public.anamneses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_fid_config_updated BEFORE UPDATE ON public.fidelidade_config
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER trg_campanhas_updated BEFORE UPDATE ON public.campanhas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Recalcular métricas do cliente quando uma transação é paga
CREATE OR REPLACE FUNCTION public.recalcular_metricas_cliente()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_cliente_id uuid;
BEGIN
  IF NEW.user_id IS NULL THEN RETURN NEW; END IF;
  SELECT id INTO v_cliente_id FROM public.clientes_clinica
    WHERE clinic_id = NEW.clinic_id AND user_id = NEW.user_id LIMIT 1;
  IF v_cliente_id IS NULL THEN RETURN NEW; END IF;

  UPDATE public.clientes_clinica c SET
    total_gasto = COALESCE((SELECT SUM(valor_liquido) FROM public.transacoes
      WHERE clinic_id = NEW.clinic_id AND user_id = NEW.user_id
        AND tipo = 'entrada' AND status = 'pago'), 0),
    total_visitas = COALESCE((SELECT COUNT(*) FROM public.agendamentos
      WHERE clinic_id = NEW.clinic_id AND user_id = NEW.user_id
        AND status IN ('concluido','realizado')), 0),
    ultima_visita = (SELECT MAX(data_horario) FROM public.agendamentos
      WHERE clinic_id = NEW.clinic_id AND user_id = NEW.user_id
        AND status IN ('concluido','realizado')),
    updated_at = now()
  WHERE c.id = v_cliente_id;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_recalc_cliente AFTER INSERT OR UPDATE ON public.transacoes
  FOR EACH ROW EXECUTE FUNCTION public.recalcular_metricas_cliente();

-- RPC para listar clientes em risco de churn
CREATE OR REPLACE FUNCTION public.clientes_em_risco(_clinic_id uuid, _dias_sem_voltar integer DEFAULT 90)
RETURNS TABLE (
  id uuid, nome text, telefone text, ultima_visita timestamptz,
  dias_ausente integer, total_gasto numeric, total_visitas integer
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id, c.nome, c.telefone, c.ultima_visita,
    EXTRACT(DAY FROM (now() - c.ultima_visita))::int AS dias_ausente,
    c.total_gasto, c.total_visitas
  FROM public.clientes_clinica c
  WHERE c.clinic_id = _clinic_id
    AND c.ultima_visita IS NOT NULL
    AND c.ultima_visita < now() - (_dias_sem_voltar || ' days')::interval
  ORDER BY c.total_gasto DESC;
$$;

-- RPC: aniversariantes do mês
CREATE OR REPLACE FUNCTION public.aniversariantes_mes(_clinic_id uuid, _mes integer)
RETURNS TABLE (id uuid, nome text, telefone text, dia integer, total_gasto numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT c.id, c.nome, c.telefone,
    EXTRACT(DAY FROM c.data_nascimento)::int AS dia, c.total_gasto
  FROM public.clientes_clinica c
  WHERE c.clinic_id = _clinic_id
    AND c.data_nascimento IS NOT NULL
    AND EXTRACT(MONTH FROM c.data_nascimento) = _mes
  ORDER BY EXTRACT(DAY FROM c.data_nascimento);
$$;
