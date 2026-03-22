
-- Tabela de descontos para pacientes
CREATE TABLE public.descontos_paciente (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  tipo text NOT NULL DEFAULT 'percentual',
  valor numeric NOT NULL,
  motivo text,
  ativo boolean NOT NULL DEFAULT true,
  validade date,
  criado_por uuid REFERENCES public.profiles(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.descontos_paciente ENABLE ROW LEVEL SECURITY;

-- Admin pode tudo
CREATE POLICY "Admin gerencia descontos"
  ON public.descontos_paciente FOR ALL
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'admin')
  WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

-- Paciente vê seus próprios descontos
CREATE POLICY "Paciente vê seus descontos"
  ON public.descontos_paciente FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- RPC: buscar profissional preferido do paciente para uma especialidade
CREATE OR REPLACE FUNCTION public.get_profissional_preferido(_user_id uuid, _especialidade text)
RETURNS TABLE(profissional_id uuid, profissional_nome text, total_atendimentos bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT 
    a.profissional_id,
    p.nome as profissional_nome,
    count(*) as total_atendimentos
  FROM agendamentos a
  JOIN profissionais p ON p.id = a.profissional_id
  WHERE a.user_id = _user_id
    AND p.especialidade = _especialidade
    AND a.status != 'cancelado'
    AND a.profissional_id IS NOT NULL
  GROUP BY a.profissional_id, p.nome
  ORDER BY count(*) DESC, max(a.data_horario) DESC
  LIMIT 1;
$$;

-- RPC: contar atendimentos do paciente com um profissional
CREATE OR REPLACE FUNCTION public.contar_atendimentos_com_profissional(_user_id uuid, _profissional_id uuid)
RETURNS bigint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT count(*)
  FROM agendamentos
  WHERE user_id = _user_id
    AND profissional_id = _profissional_id
    AND status != 'cancelado';
$$;


