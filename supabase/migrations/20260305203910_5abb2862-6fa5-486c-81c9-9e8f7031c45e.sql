
-- 1. Adicionar duração em minutos aos procedimentos
ALTER TABLE public.procedimentos ADD COLUMN duracao_minutos integer NOT NULL DEFAULT 30;

-- 2. Criar tabela de profissionais
CREATE TABLE public.profissionais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  especialidade text NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone DEFAULT now()
);

-- RLS para profissionais (público para leitura)
ALTER TABLE public.profissionais ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Qualquer um pode ver profissionais ativos"
  ON public.profissionais FOR SELECT
  USING (ativo = true);

CREATE POLICY "Somente admin pode gerenciar profissionais"
  ON public.profissionais FOR ALL
  USING (get_user_role(auth.uid()) = 'admin');

-- 3. Adicionar profissional_id nos agendamentos
ALTER TABLE public.agendamentos ADD COLUMN profissional_id uuid REFERENCES public.profissionais(id);

-- 4. Função para verificar disponibilidade de um profissional em um horário
CREATE OR REPLACE FUNCTION public.check_horario_disponivel(
  _profissional_id uuid,
  _data_horario timestamptz,
  _duracao_minutos integer
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM agendamentos a
    JOIN procedimentos p ON p.id = a.procedimento_id
    WHERE a.profissional_id = _profissional_id
      AND a.status != 'cancelado'
      AND tstzrange(a.data_horario, a.data_horario + (p.duracao_minutos || ' minutes')::interval) &&
          tstzrange(_data_horario, _data_horario + (_duracao_minutos || ' minutes')::interval)
  );
$$;

-- 5. Função para listar horários ocupados de um profissional em uma data
CREATE OR REPLACE FUNCTION public.get_horarios_ocupados(
  _profissional_id uuid,
  _data date
)
RETURNS TABLE(inicio timestamptz, fim timestamptz)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    a.data_horario as inicio,
    a.data_horario + (p.duracao_minutos || ' minutes')::interval as fim
  FROM agendamentos a
  JOIN procedimentos p ON p.id = a.procedimento_id
  WHERE a.profissional_id = _profissional_id
    AND a.status != 'cancelado'
    AND a.data_horario::date = _data;
$$;


