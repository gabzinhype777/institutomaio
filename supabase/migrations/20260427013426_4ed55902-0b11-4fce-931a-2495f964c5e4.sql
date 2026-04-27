
-- ============ SALAS / RECURSOS ============
CREATE TABLE public.salas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  nome text NOT NULL,
  tipo text NOT NULL DEFAULT 'sala', -- sala | cadeira | maca | equipamento | box
  capacidade integer NOT NULL DEFAULT 1,
  cor text DEFAULT '#c8932a',
  ativo boolean NOT NULL DEFAULT true,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_salas_clinic ON public.salas(clinic_id, ativo);
ALTER TABLE public.salas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê salas" ON public.salas FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Salas públicas leitura" ON public.salas FOR SELECT TO anon
  USING (ativo = true);
CREATE POLICY "Admin gerencia salas" ON public.salas FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

-- ============ PACOTES ============
CREATE TABLE public.pacotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  nome text NOT NULL,
  descricao text,
  procedimento_id bigint, -- pacote pode ser específico de um serviço
  total_sessoes integer NOT NULL,
  preco numeric NOT NULL,
  preco_avulso_referencia numeric, -- usado para mostrar economia
  validade_dias integer NOT NULL DEFAULT 365,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_pacotes_clinic ON public.pacotes(clinic_id, ativo);
ALTER TABLE public.pacotes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Pacotes públicos leitura" ON public.pacotes FOR SELECT TO anon, authenticated
  USING (ativo = true);
CREATE POLICY "Admin gerencia pacotes" ON public.pacotes FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role]));

-- ============ PACOTES VENDIDOS ============
CREATE TABLE public.pacotes_cliente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  pacote_id uuid NOT NULL REFERENCES public.pacotes(id),
  cliente_id uuid NOT NULL REFERENCES public.clientes_clinica(id) ON DELETE CASCADE,
  user_id uuid,
  total_sessoes integer NOT NULL,
  sessoes_usadas integer NOT NULL DEFAULT 0,
  valor_pago numeric NOT NULL,
  data_compra timestamptz NOT NULL DEFAULT now(),
  data_validade date NOT NULL,
  status text NOT NULL DEFAULT 'ativo', -- ativo | concluido | expirado | cancelado
  observacoes text,
  vendido_por uuid,
  transacao_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_pac_cli_clinic ON public.pacotes_cliente(clinic_id, status);
CREATE INDEX idx_pac_cli_cliente ON public.pacotes_cliente(cliente_id);
ALTER TABLE public.pacotes_cliente ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê pacotes vendidos" ON public.pacotes_cliente FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Cliente vê seu pacote" ON public.pacotes_cliente FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Equipe gerencia pacotes vendidos" ON public.pacotes_cliente FOR ALL TO authenticated
  USING (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]))
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]));

-- ============ USO DE PACOTES (log) ============
CREATE TABLE public.pacotes_uso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL,
  pacote_cliente_id uuid NOT NULL REFERENCES public.pacotes_cliente(id) ON DELETE CASCADE,
  agendamento_id uuid,
  consumido_em timestamptz NOT NULL DEFAULT now(),
  consumido_por uuid
);
CREATE INDEX idx_pac_uso_pc ON public.pacotes_uso(pacote_cliente_id);
ALTER TABLE public.pacotes_uso ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Equipe vê uso pacotes" ON public.pacotes_uso FOR SELECT TO authenticated
  USING (is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Equipe registra uso" ON public.pacotes_uso FOR INSERT TO authenticated
  WITH CHECK (has_clinic_role(clinic_id, auth.uid(), ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role,'professional'::clinic_role]));

-- ============ AGENDAMENTOS: sala + pacote ============
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS sala_id uuid;
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS pacote_cliente_id uuid;
CREATE INDEX IF NOT EXISTS idx_agend_sala ON public.agendamentos(sala_id, data_horario);

-- ============ TRIGGERS ============
CREATE TRIGGER trg_pacotes_updated BEFORE UPDATE ON public.pacotes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ FUNÇÕES ============

-- Verifica conflito de sala num intervalo
CREATE OR REPLACE FUNCTION public.verificar_conflito_sala(
  _sala_id uuid, _inicio timestamptz, _fim timestamptz, _excluir_agendamento uuid DEFAULT NULL
) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.agendamentos a
    WHERE a.sala_id = _sala_id
      AND a.status NOT IN ('cancelado','no_show')
      AND (_excluir_agendamento IS NULL OR a.id <> _excluir_agendamento)
      AND tstzrange(a.data_horario, COALESCE(a.data_horario_fim, a.data_horario + interval '30 min'))
          && tstzrange(_inicio, _fim)
  );
$$;

-- Consumir uma sessão do pacote
CREATE OR REPLACE FUNCTION public.consumir_sessao_pacote(
  _pacote_cliente_id uuid, _agendamento_id uuid DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _pc public.pacotes_cliente%ROWTYPE;
  _restante integer;
BEGIN
  SELECT * INTO _pc FROM public.pacotes_cliente WHERE id = _pacote_cliente_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Pacote não encontrado'; END IF;
  IF _pc.status <> 'ativo' THEN RAISE EXCEPTION 'Pacote não está ativo (%) ', _pc.status; END IF;
  IF _pc.data_validade < CURRENT_DATE THEN
    UPDATE public.pacotes_cliente SET status='expirado' WHERE id=_pacote_cliente_id;
    RAISE EXCEPTION 'Pacote expirado';
  END IF;
  IF _pc.sessoes_usadas >= _pc.total_sessoes THEN
    RAISE EXCEPTION 'Pacote sem sessões disponíveis';
  END IF;
  IF NOT is_clinic_member(_pc.clinic_id, auth.uid()) THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  INSERT INTO public.pacotes_uso (clinic_id, pacote_cliente_id, agendamento_id, consumido_por)
  VALUES (_pc.clinic_id, _pacote_cliente_id, _agendamento_id, auth.uid());

  UPDATE public.pacotes_cliente
  SET sessoes_usadas = sessoes_usadas + 1,
      status = CASE WHEN sessoes_usadas + 1 >= total_sessoes THEN 'concluido' ELSE 'ativo' END
  WHERE id = _pacote_cliente_id;

  IF _agendamento_id IS NOT NULL THEN
    UPDATE public.agendamentos SET pacote_cliente_id = _pacote_cliente_id WHERE id = _agendamento_id;
  END IF;

  _restante := _pc.total_sessoes - _pc.sessoes_usadas - 1;
  RETURN jsonb_build_object('restantes', _restante, 'concluido', _restante = 0);
END;
$$;

-- Vender pacote para cliente
CREATE OR REPLACE FUNCTION public.vender_pacote(
  _pacote_id uuid, _cliente_id uuid, _valor_pago numeric, _forma_pagamento text DEFAULT 'dinheiro'
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _pacote public.pacotes%ROWTYPE;
  _cliente public.clientes_clinica%ROWTYPE;
  _pc_id uuid;
  _trans_id uuid;
BEGIN
  SELECT * INTO _pacote FROM public.pacotes WHERE id = _pacote_id;
  IF NOT FOUND OR NOT _pacote.ativo THEN RAISE EXCEPTION 'Pacote inválido'; END IF;
  SELECT * INTO _cliente FROM public.clientes_clinica WHERE id = _cliente_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Cliente inválido'; END IF;
  IF NOT has_clinic_role(_pacote.clinic_id, auth.uid(),
    ARRAY['owner'::clinic_role,'admin'::clinic_role,'reception'::clinic_role]) THEN
    RAISE EXCEPTION 'Sem permissão';
  END IF;

  INSERT INTO public.pacotes_cliente (
    clinic_id, pacote_id, cliente_id, user_id, total_sessoes, valor_pago,
    data_validade, vendido_por
  ) VALUES (
    _pacote.clinic_id, _pacote_id, _cliente_id, _cliente.user_id, _pacote.total_sessoes, _valor_pago,
    CURRENT_DATE + (_pacote.validade_dias || ' days')::interval, auth.uid()
  ) RETURNING id INTO _pc_id;

  INSERT INTO public.transacoes (
    clinic_id, user_id, descricao, categoria, tipo, valor_bruto, valor_liquido,
    forma_pagamento, status, criado_por
  ) VALUES (
    _pacote.clinic_id, _cliente.user_id,
    'Venda de pacote: ' || _pacote.nome,
    'pacote', 'entrada', _valor_pago, _valor_pago,
    _forma_pagamento, 'pago', auth.uid()
  ) RETURNING id INTO _trans_id;

  UPDATE public.pacotes_cliente SET transacao_id = _trans_id WHERE id = _pc_id;
  RETURN _pc_id;
END;
$$;
