
-- ============================================================
-- FASE 1: Multi-tenant SaaS foundation
-- ============================================================

-- Limpar dados operacionais existentes (escolha do usuário: começar limpo)
TRUNCATE TABLE public.agendamentos CASCADE;
TRUNCATE TABLE public.descontos_paciente CASCADE;
TRUNCATE TABLE public.horarios_profissional CASCADE;
TRUNCATE TABLE public.excecoes_profissional CASCADE;
DELETE FROM public.profissionais;
DELETE FROM public.procedimentos;
DELETE FROM public.clinics;

-- ============================================================
-- 1. Estender clinics
-- ============================================================
ALTER TABLE public.clinics
  ADD COLUMN IF NOT EXISTS vertical text NOT NULL DEFAULT 'outro',
  ADD COLUMN IF NOT EXISTS termo_cliente text NOT NULL DEFAULT 'Cliente',
  ADD COLUMN IF NOT EXISTS termo_servico text NOT NULL DEFAULT 'Serviço',
  ADD COLUMN IF NOT EXISTS termo_profissional text NOT NULL DEFAULT 'Profissional',
  ADD COLUMN IF NOT EXISTS settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS onboarding_completo boolean NOT NULL DEFAULT false;

-- ============================================================
-- 2. clinic_members (multi-papel por clínica)
-- ============================================================
CREATE TYPE public.clinic_role AS ENUM ('owner', 'admin', 'professional', 'reception');

CREATE TABLE IF NOT EXISTS public.clinic_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.clinic_role NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (clinic_id, user_id)
);

CREATE INDEX idx_clinic_members_user ON public.clinic_members(user_id);
CREATE INDEX idx_clinic_members_clinic ON public.clinic_members(clinic_id);

ALTER TABLE public.clinic_members ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 3. Funções security definer (sem recursão)
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_clinic_member(_clinic_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.clinic_members
    WHERE clinic_id = _clinic_id AND user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.has_clinic_role(_clinic_id uuid, _user_id uuid, _roles public.clinic_role[])
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.clinic_members
    WHERE clinic_id = _clinic_id AND user_id = _user_id AND role = ANY(_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.user_clinics(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT clinic_id FROM public.clinic_members WHERE user_id = _user_id;
$$;

-- ============================================================
-- 4. Políticas RLS — clinics
-- ============================================================
ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Membros veem sua clínica"
  ON public.clinics FOR SELECT TO authenticated
  USING (public.is_clinic_member(id, auth.uid()));

CREATE POLICY "Owner/admin atualiza clínica"
  ON public.clinics FOR UPDATE TO authenticated
  USING (public.has_clinic_role(id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

CREATE POLICY "Qualquer autenticado cria clínica"
  ON public.clinics FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);

-- Slug público para landing /c/{slug} (apenas dados públicos via view futura)
CREATE POLICY "Slug público leitura"
  ON public.clinics FOR SELECT TO anon
  USING (active = true);

-- ============================================================
-- 5. Políticas RLS — clinic_members
-- ============================================================
CREATE POLICY "Membros veem outros membros da mesma clínica"
  ON public.clinic_members FOR SELECT TO authenticated
  USING (public.is_clinic_member(clinic_id, auth.uid()));

CREATE POLICY "Owner/admin gerencia membros"
  ON public.clinic_members FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- ============================================================
-- 6. Reescrever RLS das tabelas operacionais por clinic_id
-- ============================================================

-- Forçar clinic_id NOT NULL após limpeza
ALTER TABLE public.agendamentos ALTER COLUMN clinic_id SET NOT NULL;
ALTER TABLE public.procedimentos ALTER COLUMN clinic_id SET NOT NULL;
ALTER TABLE public.profissionais ALTER COLUMN clinic_id SET NOT NULL;
ALTER TABLE public.descontos_paciente ALTER COLUMN clinic_id SET NOT NULL;
ALTER TABLE public.horarios_profissional ALTER COLUMN clinic_id SET NOT NULL;
ALTER TABLE public.excecoes_profissional ALTER COLUMN clinic_id SET NOT NULL;

-- procedimentos
DROP POLICY IF EXISTS "Somente admin pode alterar procedimentos" ON public.procedimentos;
DROP POLICY IF EXISTS "Qualquer um pode visualizar os procedimentos" ON public.procedimentos;

CREATE POLICY "Membros veem procedimentos da clínica"
  ON public.procedimentos FOR SELECT TO authenticated, anon
  USING (true); -- catálogo é público para landing pública
CREATE POLICY "Admin gerencia procedimentos"
  ON public.procedimentos FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- profissionais
DROP POLICY IF EXISTS "Qualquer um pode ver profissionais ativos" ON public.profissionais;
DROP POLICY IF EXISTS "Somente admin pode gerenciar profissionais" ON public.profissionais;
DROP POLICY IF EXISTS "Admin pode ver todos profissionais" ON public.profissionais;

CREATE POLICY "Profissionais ativos públicos"
  ON public.profissionais FOR SELECT TO anon, authenticated
  USING (ativo = true);
CREATE POLICY "Admin gerencia profissionais"
  ON public.profissionais FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- horarios_profissional
DROP POLICY IF EXISTS "Qualquer um pode ver horarios de profissionais" ON public.horarios_profissional;
DROP POLICY IF EXISTS "Somente admin pode gerenciar horarios" ON public.horarios_profissional;

CREATE POLICY "Horários públicos"
  ON public.horarios_profissional FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Admin gerencia horários"
  ON public.horarios_profissional FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- excecoes_profissional
DROP POLICY IF EXISTS "Qualquer um pode ver excecoes" ON public.excecoes_profissional;
DROP POLICY IF EXISTS "Somente admin pode gerenciar excecoes" ON public.excecoes_profissional;

CREATE POLICY "Exceções públicas"
  ON public.excecoes_profissional FOR SELECT TO anon, authenticated
  USING (true);
CREATE POLICY "Admin gerencia exceções"
  ON public.excecoes_profissional FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- agendamentos
DROP POLICY IF EXISTS "Usuários podem ver seus próprios agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Usuários podem criar seus próprios agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Usuários podem atualizar seus próprios agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Admin pode ver todos os agendamentos" ON public.agendamentos;
DROP POLICY IF EXISTS "Admin pode atualizar todos os agendamentos" ON public.agendamentos;

CREATE POLICY "Cliente vê seus agendamentos"
  ON public.agendamentos FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Equipe da clínica vê agendamentos"
  ON public.agendamentos FOR SELECT TO authenticated
  USING (public.is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Cliente cria seu agendamento"
  ON public.agendamentos FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Equipe gerencia agendamentos"
  ON public.agendamentos FOR UPDATE TO authenticated
  USING (public.is_clinic_member(clinic_id, auth.uid()))
  WITH CHECK (public.is_clinic_member(clinic_id, auth.uid()));
CREATE POLICY "Cliente atualiza seu agendamento"
  ON public.agendamentos FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- descontos
DROP POLICY IF EXISTS "Admin gerencia descontos" ON public.descontos_paciente;
DROP POLICY IF EXISTS "Paciente vê seus descontos" ON public.descontos_paciente;

CREATE POLICY "Cliente vê seus descontos"
  ON public.descontos_paciente FOR SELECT TO authenticated
  USING (auth.uid() = user_id);
CREATE POLICY "Admin clínica gerencia descontos"
  ON public.descontos_paciente FOR ALL TO authenticated
  USING (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, auth.uid(), ARRAY['owner','admin']::public.clinic_role[]));

-- ============================================================
-- 7. Vertical templates (presets de catálogo)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.vertical_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vertical text NOT NULL,
  termo_cliente text NOT NULL,
  termo_servico text NOT NULL,
  termo_profissional text NOT NULL,
  categorias jsonb NOT NULL DEFAULT '[]'::jsonb,
  servicos_seed jsonb NOT NULL DEFAULT '[]'::jsonb,
  cor_primaria text NOT NULL DEFAULT '#c8932a',
  icone text NOT NULL DEFAULT 'briefcase',
  descricao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(vertical)
);

ALTER TABLE public.vertical_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Templates são públicos para leitura"
  ON public.vertical_templates FOR SELECT TO anon, authenticated USING (true);

-- Seed dos verticais escolhidos
INSERT INTO public.vertical_templates (vertical, termo_cliente, termo_servico, termo_profissional, cor_primaria, icone, descricao, categorias, servicos_seed) VALUES
('odonto_estetica', 'Paciente', 'Procedimento', 'Dentista', '#c8932a', 'tooth',
 'Odontologia e estética facial — clínicas e consultórios.',
 '["Avaliação","Prevenção","Dentística","Endodontia","Periodontia","Ortodontia","Implantodontia","Harmonização facial","Cirurgia"]'::jsonb,
 '[
   {"nome":"Avaliação Inicial","categoria":"Avaliação","duracao":30,"preco":0},
   {"nome":"Limpeza","categoria":"Prevenção","duracao":40,"preco":150},
   {"nome":"Restauração","categoria":"Dentística","duracao":60,"preco":250},
   {"nome":"Clareamento","categoria":"Dentística","duracao":90,"preco":800},
   {"nome":"Botox","categoria":"Harmonização facial","duracao":60,"preco":900}
 ]'::jsonb),

('barbearia_salao', 'Cliente', 'Serviço', 'Profissional', '#1e293b', 'scissors',
 'Barbearia, salão de beleza, estética rápida.',
 '["Cabelo","Barba","Coloração","Manicure","Pedicure","Depilação","Combos"]'::jsonb,
 '[
   {"nome":"Corte Masculino","categoria":"Cabelo","duracao":30,"preco":50},
   {"nome":"Barba","categoria":"Barba","duracao":30,"preco":40},
   {"nome":"Combo Corte + Barba","categoria":"Combos","duracao":60,"preco":80},
   {"nome":"Corte Feminino","categoria":"Cabelo","duracao":60,"preco":80},
   {"nome":"Coloração","categoria":"Coloração","duracao":120,"preco":180},
   {"nome":"Manicure","categoria":"Manicure","duracao":45,"preco":40}
 ]'::jsonb),

('pet', 'Tutor', 'Serviço', 'Atendente', '#0ea5e9', 'paw-print',
 'Banho, tosa e veterinária — pet shops e clínicas pet.',
 '["Banho","Tosa","Veterinária","Vacinas","Hospedagem","Daycare"]'::jsonb,
 '[
   {"nome":"Banho — Pequeno","categoria":"Banho","duracao":60,"preco":60},
   {"nome":"Banho — Médio","categoria":"Banho","duracao":75,"preco":80},
   {"nome":"Banho — Grande","categoria":"Banho","duracao":90,"preco":110},
   {"nome":"Tosa Higiênica","categoria":"Tosa","duracao":45,"preco":50},
   {"nome":"Tosa Completa","categoria":"Tosa","duracao":90,"preco":120},
   {"nome":"Consulta Veterinária","categoria":"Veterinária","duracao":30,"preco":150},
   {"nome":"Vacina V10","categoria":"Vacinas","duracao":15,"preco":120}
 ]'::jsonb),

('saude_studio', 'Cliente', 'Sessão', 'Profissional', '#10b981', 'activity',
 'Fisioterapia, personal trainer, tatuagem, pilates, terapia.',
 '["Avaliação","Sessão Individual","Pacote","Atendimento Domiciliar"]'::jsonb,
 '[
   {"nome":"Avaliação Inicial","categoria":"Avaliação","duracao":60,"preco":150},
   {"nome":"Sessão Individual","categoria":"Sessão Individual","duracao":50,"preco":120},
   {"nome":"Pacote 10 Sessões","categoria":"Pacote","duracao":50,"preco":1000},
   {"nome":"Atendimento em Domicílio","categoria":"Atendimento Domiciliar","duracao":60,"preco":200}
 ]'::jsonb),

('outro', 'Cliente', 'Serviço', 'Profissional', '#6366f1', 'briefcase',
 'Outros tipos de negócio — você configura tudo.',
 '["Geral"]'::jsonb,
 '[]'::jsonb)
ON CONFLICT (vertical) DO NOTHING;

-- ============================================================
-- 8. Função de onboarding self-service
-- ============================================================
CREATE OR REPLACE FUNCTION public.criar_clinica(
  _name text,
  _slug text,
  _vertical text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  _user uuid := auth.uid();
  _clinic_id uuid;
  _template public.vertical_templates%ROWTYPE;
  _servico jsonb;
BEGIN
  IF _user IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  IF EXISTS (SELECT 1 FROM public.clinics WHERE slug = _slug) THEN
    RAISE EXCEPTION 'Slug já existe';
  END IF;

  SELECT * INTO _template FROM public.vertical_templates WHERE vertical = _vertical;
  IF _template IS NULL THEN
    SELECT * INTO _template FROM public.vertical_templates WHERE vertical = 'outro';
  END IF;

  INSERT INTO public.clinics (name, slug, owner_id, vertical, primary_color,
    termo_cliente, termo_servico, termo_profissional, plan, trial_ends_at)
  VALUES (_name, _slug, _user, _vertical, _template.cor_primaria,
    _template.termo_cliente, _template.termo_servico, _template.termo_profissional,
    'trial', now() + interval '14 days')
  RETURNING id INTO _clinic_id;

  INSERT INTO public.clinic_members (clinic_id, user_id, role)
  VALUES (_clinic_id, _user, 'owner');

  -- Seed services
  FOR _servico IN SELECT * FROM jsonb_array_elements(_template.servicos_seed) LOOP
    INSERT INTO public.procedimentos (clinic_id, procedimento, especialidade, preco, duracao_minutos, ativo, tipo_agendamento)
    VALUES (_clinic_id,
      _servico->>'nome',
      _servico->>'categoria',
      (_servico->>'preco')::numeric,
      (_servico->>'duracao')::integer,
      true,
      CASE WHEN _servico->>'categoria' = 'Avaliação' THEN 'avaliacao' ELSE 'livre' END);
  END LOOP;

  -- Atualizar profile com clínica ativa
  UPDATE public.profiles SET clinic_id = _clinic_id WHERE id = _user;

  RETURN _clinic_id;
END;
$$;

-- ============================================================
-- 9. Profiles: liga ao clinic ativo
-- ============================================================
-- Política existente já é segura; apenas garantir índice
CREATE INDEX IF NOT EXISTS idx_profiles_clinic ON public.profiles(clinic_id);

-- ============================================================
-- 10. Adaptar funções existentes que usavam get_user_role global
-- ============================================================
-- agendar_consulta agora exige clinic_id no contexto
CREATE OR REPLACE FUNCTION public.agendar_consulta(
  _user_id uuid, _procedimento_id bigint, _profissional_id uuid,
  _data_horario timestamptz, _observacoes text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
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
$$;
