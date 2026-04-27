-- ========== EVOLUÇÕES CLÍNICAS ==========
CREATE TABLE public.evolucoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid NOT NULL,
  agendamento_id uuid,
  profissional_id uuid,
  autor_id uuid,
  descricao text NOT NULL,
  conduta text,
  materiais_utilizados text,
  proxima_sessao text,
  observacoes_privadas text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_evolucoes_cliente ON public.evolucoes(clinic_id, cliente_id, created_at DESC);
CREATE INDEX idx_evolucoes_agendamento ON public.evolucoes(agendamento_id);

ALTER TABLE public.evolucoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê evoluções"
  ON public.evolucoes FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Profissional/admin gerencia evoluções"
  ON public.evolucoes FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]));

CREATE POLICY "Cliente vê suas evoluções"
  ON public.evolucoes FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.clientes_clinica c
    WHERE c.id = evolucoes.cliente_id AND c.user_id = auth.uid()
  ));

CREATE TRIGGER trg_evolucoes_updated
  BEFORE UPDATE ON public.evolucoes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========== FOTOS DO PRONTUÁRIO ==========
CREATE TABLE public.prontuario_fotos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid NOT NULL,
  evolucao_id uuid,
  agendamento_id uuid,
  storage_path text NOT NULL,
  tipo text NOT NULL DEFAULT 'antes', -- antes | depois | durante | outros
  legenda text,
  ordem integer NOT NULL DEFAULT 0,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fotos_cliente ON public.prontuario_fotos(clinic_id, cliente_id, created_at DESC);
CREATE INDEX idx_fotos_evolucao ON public.prontuario_fotos(evolucao_id);

ALTER TABLE public.prontuario_fotos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê fotos"
  ON public.prontuario_fotos FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Profissional gerencia fotos"
  ON public.prontuario_fotos FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'professional'::clinic_role]));

-- ========== STORAGE BUCKET PRONTUARIO ==========
INSERT INTO storage.buckets (id, name, public)
VALUES ('prontuario', 'prontuario', false)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Equipe lê fotos prontuário"
  ON storage.objects FOR SELECT TO authenticated
  USING (
    bucket_id = 'prontuario'
    AND EXISTS (
      SELECT 1 FROM public.clinic_members cm
      WHERE cm.user_id = auth.uid()
        AND cm.clinic_id::text = (storage.foldername(name))[1]
    )
  );

CREATE POLICY "Profissional faz upload prontuário"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'prontuario'
    AND EXISTS (
      SELECT 1 FROM public.clinic_members cm
      WHERE cm.user_id = auth.uid()
        AND cm.clinic_id::text = (storage.foldername(name))[1]
        AND cm.role IN ('owner','admin','professional')
    )
  );

CREATE POLICY "Profissional remove fotos prontuário"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'prontuario'
    AND EXISTS (
      SELECT 1 FROM public.clinic_members cm
      WHERE cm.user_id = auth.uid()
        AND cm.clinic_id::text = (storage.foldername(name))[1]
        AND cm.role IN ('owner','admin','professional')
    )
  );

-- ========== TEMPLATES DE ANAMNESE POR VERTICAL ==========
CREATE TABLE public.anamnese_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid, -- null = template global por vertical
  vertical text NOT NULL,
  nome text NOT NULL,
  descricao text,
  campos jsonb NOT NULL DEFAULT '[]'::jsonb,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_anamnese_tpl_vertical ON public.anamnese_templates(vertical, ativo);
CREATE INDEX idx_anamnese_tpl_clinic ON public.anamnese_templates(clinic_id);

ALTER TABLE public.anamnese_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Templates leitura pública"
  ON public.anamnese_templates FOR SELECT TO anon, authenticated
  USING (ativo = true);

CREATE POLICY "Admin gerencia templates próprios"
  ON public.anamnese_templates FOR ALL TO authenticated
  USING (clinic_id IS NOT NULL AND has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (clinic_id IS NOT NULL AND has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

CREATE TRIGGER trg_anamnese_tpl_updated
  BEFORE UPDATE ON public.anamnese_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Vincular template usado na anamnese
ALTER TABLE public.anamneses ADD COLUMN IF NOT EXISTS template_id uuid;

-- Seeds: anamnese genérica por vertical
INSERT INTO public.anamnese_templates (vertical, nome, descricao, campos) VALUES
('estetica', 'Anamnese Estética', 'Avaliação inicial para procedimentos estéticos', '[
  {"key":"queixa_principal","label":"Queixa principal","tipo":"textarea","obrigatorio":true},
  {"key":"alergias","label":"Alergias conhecidas","tipo":"textarea"},
  {"key":"medicamentos","label":"Medicamentos em uso","tipo":"textarea"},
  {"key":"cirurgias_previas","label":"Cirurgias prévias","tipo":"textarea"},
  {"key":"gravidez","label":"Está grávida ou amamentando?","tipo":"select","opcoes":["Não","Grávida","Amamentando"]},
  {"key":"fototipo","label":"Fototipo (Fitzpatrick)","tipo":"select","opcoes":["I","II","III","IV","V","VI"]},
  {"key":"expectativas","label":"Expectativas do tratamento","tipo":"textarea"}
]'::jsonb),
('odontologia', 'Anamnese Odontológica', 'Histórico de saúde bucal', '[
  {"key":"queixa_principal","label":"Queixa principal","tipo":"textarea","obrigatorio":true},
  {"key":"ultima_consulta","label":"Última consulta odontológica","tipo":"text"},
  {"key":"sangramento_gengival","label":"Sangramento gengival","tipo":"select","opcoes":["Não","Eventual","Frequente"]},
  {"key":"dor","label":"Local e tipo de dor","tipo":"textarea"},
  {"key":"alergias","label":"Alergias (anestésicos, látex, etc.)","tipo":"textarea"},
  {"key":"hipertensao","label":"Hipertensão arterial","tipo":"checkbox"},
  {"key":"diabetes","label":"Diabetes","tipo":"checkbox"},
  {"key":"gestante","label":"Gestante","tipo":"checkbox"}
]'::jsonb),
('fisioterapia', 'Anamnese Fisioterapêutica', 'Avaliação inicial e funcional', '[
  {"key":"queixa_principal","label":"Queixa principal","tipo":"textarea","obrigatorio":true},
  {"key":"inicio_sintomas","label":"Início dos sintomas","tipo":"text"},
  {"key":"escala_dor","label":"Escala de dor (0-10)","tipo":"number"},
  {"key":"atividade_fisica","label":"Pratica atividade física","tipo":"text"},
  {"key":"cirurgias_previas","label":"Cirurgias prévias","tipo":"textarea"},
  {"key":"medicamentos","label":"Medicamentos em uso","tipo":"textarea"},
  {"key":"objetivo","label":"Objetivo do tratamento","tipo":"textarea"}
]'::jsonb),
('outro', 'Anamnese Padrão', 'Modelo genérico', '[
  {"key":"motivo","label":"Motivo da visita","tipo":"textarea","obrigatorio":true},
  {"key":"historico","label":"Histórico relevante","tipo":"textarea"},
  {"key":"observacoes","label":"Observações","tipo":"textarea"}
]'::jsonb);

-- ========== TEMPLATES DE MENSAGENS ==========
CREATE TABLE public.mensagens_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  evento text NOT NULL, -- lembrete_24h, agradecimento, aniversario, reativacao, confirmacao
  canal text NOT NULL DEFAULT 'whatsapp',
  assunto text,
  corpo text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(clinic_id, evento, canal)
);

ALTER TABLE public.mensagens_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê templates"
  ON public.mensagens_templates FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Admin gerencia templates msg"
  ON public.mensagens_templates FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

CREATE TRIGGER trg_msg_tpl_updated
  BEFORE UPDATE ON public.mensagens_templates
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ========== FILA DE MENSAGENS ==========
CREATE TABLE public.mensagens_fila (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  cliente_id uuid,
  agendamento_id uuid,
  evento text NOT NULL,
  canal text NOT NULL DEFAULT 'whatsapp',
  destino text NOT NULL,
  conteudo text NOT NULL,
  agendado_para timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pendente', -- pendente, enviado, erro, cancelado
  tentativas integer NOT NULL DEFAULT 0,
  erro text,
  enviado_em timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_fila_pendentes ON public.mensagens_fila(status, agendado_para) WHERE status = 'pendente';
CREATE INDEX idx_fila_clinica ON public.mensagens_fila(clinic_id, created_at DESC);

ALTER TABLE public.mensagens_fila ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe vê fila"
  ON public.mensagens_fila FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Admin gerencia fila"
  ON public.mensagens_fila FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]));

-- ========== RPC: DRE MENSAL ==========
CREATE OR REPLACE FUNCTION public.dre_mensal(_clinic_id uuid, _ano integer, _mes integer)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _inicio date := make_date(_ano, _mes, 1);
  _fim date := (_inicio + interval '1 month - 1 day')::date;
  _result jsonb;
BEGIN
  IF NOT is_clinic_member(_clinic_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  SELECT jsonb_build_object(
    'periodo', jsonb_build_object('inicio', _inicio, 'fim', _fim),
    'receitas_por_categoria', COALESCE((
      SELECT jsonb_object_agg(categoria, total) FROM (
        SELECT categoria, SUM(valor_liquido) AS total
        FROM transacoes
        WHERE clinic_id = _clinic_id AND tipo = 'entrada' AND status = 'pago'
          AND data_transacao::date BETWEEN _inicio AND _fim
        GROUP BY categoria
      ) r
    ), '{}'::jsonb),
    'despesas_por_categoria', COALESCE((
      SELECT jsonb_object_agg(categoria, total) FROM (
        SELECT categoria, SUM(valor_liquido) AS total
        FROM transacoes
        WHERE clinic_id = _clinic_id AND tipo = 'saida' AND status = 'pago'
          AND data_transacao::date BETWEEN _inicio AND _fim
        GROUP BY categoria
      ) d
    ), '{}'::jsonb),
    'total_receitas', COALESCE((SELECT SUM(valor_liquido) FROM transacoes
      WHERE clinic_id = _clinic_id AND tipo = 'entrada' AND status = 'pago'
        AND data_transacao::date BETWEEN _inicio AND _fim), 0),
    'total_despesas', COALESCE((SELECT SUM(valor_liquido) FROM transacoes
      WHERE clinic_id = _clinic_id AND tipo = 'saida' AND status = 'pago'
        AND data_transacao::date BETWEEN _inicio AND _fim), 0)
  ) INTO _result;

  RETURN _result || jsonb_build_object(
    'lucro_liquido', (_result->>'total_receitas')::numeric - (_result->>'total_despesas')::numeric
  );
END $$;

-- ========== RPC: FLUXO DE CAIXA ==========
CREATE OR REPLACE FUNCTION public.fluxo_caixa_periodo(_clinic_id uuid, _data_inicio date, _data_fim date)
RETURNS TABLE(dia date, entradas numeric, saidas numeric, saldo numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT
    gs::date as dia,
    COALESCE(SUM(t.valor_liquido) FILTER (WHERE t.tipo='entrada' AND t.status='pago'), 0) AS entradas,
    COALESCE(SUM(t.valor_liquido) FILTER (WHERE t.tipo='saida' AND t.status='pago'), 0) AS saidas,
    COALESCE(SUM(t.valor_liquido) FILTER (WHERE t.tipo='entrada' AND t.status='pago'), 0)
      - COALESCE(SUM(t.valor_liquido) FILTER (WHERE t.tipo='saida' AND t.status='pago'), 0) AS saldo
  FROM generate_series(_data_inicio, _data_fim, '1 day'::interval) gs
  LEFT JOIN transacoes t ON t.clinic_id = _clinic_id AND t.data_transacao::date = gs::date
  WHERE is_clinic_member(_clinic_id, auth.uid())
  GROUP BY gs::date
  ORDER BY gs::date;
$$;

-- ========== RPC: COMISSÕES CONSOLIDADAS ==========
CREATE OR REPLACE FUNCTION public.relatorio_comissoes_clinica(_clinic_id uuid, _data_inicio date, _data_fim date)
RETURNS TABLE(profissional_id uuid, nome text, total_atendimentos bigint, faturamento numeric, comissao numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT has_clinic_role(_clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT a.profissional_id, pr.nome, a.id AS aid, a.procedimento_id, t.valor_liquido,
      COALESCE(c.percentual, 0)::numeric AS pct, c.valor_fixo
    FROM agendamentos a
    JOIN profissionais pr ON pr.id = a.profissional_id
    JOIN transacoes t ON t.agendamento_id = a.id AND t.status='pago' AND t.tipo='entrada'
    LEFT JOIN comissoes_profissional c
      ON c.profissional_id = a.profissional_id
      AND (c.procedimento_id = a.procedimento_id OR c.procedimento_id IS NULL)
      AND c.ativo = true
    WHERE a.clinic_id = _clinic_id
      AND a.status IN ('concluido','realizado')
      AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
  )
  SELECT b.profissional_id, b.nome,
    COUNT(*)::bigint,
    COALESCE(SUM(b.valor_liquido), 0),
    COALESCE(SUM(COALESCE(b.valor_fixo, b.valor_liquido * b.pct / 100.0)), 0)
  FROM base b
  GROUP BY b.profissional_id, b.nome
  ORDER BY 5 DESC;
END $$;

-- ========== RPC: ENFILEIRAR MENSAGEM ==========
CREATE OR REPLACE FUNCTION public.agendar_mensagem(
  _clinic_id uuid, _cliente_id uuid, _agendamento_id uuid,
  _evento text, _canal text, _destino text, _conteudo text, _agendado_para timestamptz
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _id uuid;
BEGIN
  IF NOT is_clinic_member(_clinic_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;
  INSERT INTO mensagens_fila (clinic_id, cliente_id, agendamento_id, evento, canal, destino, conteudo, agendado_para)
  VALUES (_clinic_id, _cliente_id, _agendamento_id, _evento, _canal, _destino, _conteudo, _agendado_para)
  RETURNING id INTO _id;
  RETURN _id;
END $$;