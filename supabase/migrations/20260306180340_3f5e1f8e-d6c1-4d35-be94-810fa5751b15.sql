
-- 1. Add 'ativo' column to procedimentos
ALTER TABLE public.procedimentos ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;

-- 2. Create excecoes_profissional table
CREATE TABLE public.excecoes_profissional (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profissional_id uuid NOT NULL REFERENCES profissionais(id) ON DELETE CASCADE,
  data date NOT NULL,
  tipo text NOT NULL DEFAULT 'folga',
  descricao text,
  created_at timestamptz DEFAULT now(),
  UNIQUE(profissional_id, data)
);

-- 3. Enable RLS on excecoes_profissional
ALTER TABLE public.excecoes_profissional ENABLE ROW LEVEL SECURITY;

-- 4. RLS: anyone can SELECT excecoes
CREATE POLICY "Qualquer um pode ver excecoes"
ON public.excecoes_profissional FOR SELECT
TO authenticated, anon
USING (true);

-- 5. RLS: only admin can manage excecoes
CREATE POLICY "Somente admin pode gerenciar excecoes"
ON public.excecoes_profissional FOR ALL
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- 6. RLS: admin can SELECT all agendamentos
CREATE POLICY "Admin pode ver todos os agendamentos"
ON public.agendamentos FOR SELECT
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- 7. RLS: admin can UPDATE all agendamentos (for status changes)
CREATE POLICY "Admin pode atualizar todos os agendamentos"
ON public.agendamentos FOR UPDATE
TO authenticated
USING (get_user_role(auth.uid()) = 'admin')
WITH CHECK (get_user_role(auth.uid()) = 'admin');

-- 8. Update get_horarios_disponiveis to check exceptions
CREATE OR REPLACE FUNCTION public.get_horarios_disponiveis(_profissional_id uuid, _data date, _duracao_minutos integer)
RETURNS TABLE(horario time without time zone)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _dia_semana smallint;
  _slot time;
  _slot_fim time;
  _intervalo_size interval;
BEGIN
  -- Check if this date is an exception (folga/ferias/feriado)
  IF EXISTS (
    SELECT 1 FROM excecoes_profissional
    WHERE profissional_id = _profissional_id AND data = _data
  ) THEN
    RETURN; -- return empty
  END IF;

  _dia_semana := EXTRACT(DOW FROM _data)::smallint;
  _intervalo_size := (_duracao_minutos || ' minutes')::interval;

  FOR _slot IN
    SELECT generate_series(hp.hora_inicio, hp.hora_fim - _intervalo_size, '30 minutes'::interval)::time
    FROM horarios_profissional hp
    WHERE hp.profissional_id = _profissional_id
      AND hp.dia_semana = _dia_semana
      AND hp.tipo = 'expediente'
  LOOP
    _slot_fim := (_slot + _intervalo_size)::time;

    IF EXISTS (
      SELECT 1 FROM horarios_profissional hp2
      WHERE hp2.profissional_id = _profissional_id
        AND hp2.dia_semana = _dia_semana
        AND hp2.tipo = 'intervalo'
        AND _slot < hp2.hora_fim
        AND _slot_fim > hp2.hora_inicio
    ) THEN
      CONTINUE;
    END IF;

    IF EXISTS (
      SELECT 1 FROM agendamentos a
      WHERE a.profissional_id = _profissional_id
        AND a.status != 'cancelado'
        AND a.data_horario::date = _data
        AND (_data + _slot)::timestamptz < a.data_horario_fim
        AND (_data + _slot_fim)::timestamptz > a.data_horario
    ) THEN
      CONTINUE;
    END IF;

    horario := _slot;
    RETURN NEXT;
  END LOOP;
END;
$$;


