
-- 1. Create horarios_profissional table
CREATE TABLE public.horarios_profissional (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profissional_id uuid NOT NULL REFERENCES public.profissionais(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  hora_inicio time NOT NULL,
  hora_fim time NOT NULL,
  tipo text NOT NULL DEFAULT 'expediente' CHECK (tipo IN ('expediente', 'intervalo')),
  created_at timestamptz DEFAULT now(),
  UNIQUE(profissional_id, dia_semana, hora_inicio, tipo)
);

-- 2. Enable RLS
ALTER TABLE public.horarios_profissional ENABLE ROW LEVEL SECURITY;

-- 3. RLS: anyone can read (needed for booking form)
CREATE POLICY "Qualquer um pode ver horarios de profissionais"
ON public.horarios_profissional
FOR SELECT
USING (true);

-- 4. RLS: only admin can manage
CREATE POLICY "Somente admin pode gerenciar horarios"
ON public.horarios_profissional
FOR ALL
TO authenticated
USING (get_user_role(auth.uid()) = 'admin');

-- 5. RPC function to get available time slots
CREATE OR REPLACE FUNCTION public.get_horarios_disponiveis(
  _profissional_id uuid,
  _data date,
  _duracao_minutos integer
)
RETURNS TABLE(horario time)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _dia_semana smallint;
  _slot time;
  _slot_fim time;
  _intervalo_size interval;
BEGIN
  _dia_semana := EXTRACT(DOW FROM _data)::smallint;
  _intervalo_size := (_duracao_minutos || ' minutes')::interval;

  -- For each minute-aligned slot within expediente blocks, check if it fits
  -- and doesn't overlap with intervalos or existing agendamentos
  FOR _slot IN
    SELECT generate_series(hp.hora_inicio, hp.hora_fim - _intervalo_size, '30 minutes'::interval)::time
    FROM horarios_profissional hp
    WHERE hp.profissional_id = _profissional_id
      AND hp.dia_semana = _dia_semana
      AND hp.tipo = 'expediente'
  LOOP
    _slot_fim := (_slot + _intervalo_size)::time;

    -- Check slot doesn't overlap with any intervalo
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

    -- Check slot doesn't overlap with existing agendamentos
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

-- 6. Function to get working days for a professional (which DOW they work)
CREATE OR REPLACE FUNCTION public.get_dias_trabalho(
  _profissional_id uuid
)
RETURNS SETOF smallint
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT DISTINCT dia_semana
  FROM horarios_profissional
  WHERE profissional_id = _profissional_id
    AND tipo = 'expediente';
$$;


