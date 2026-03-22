
-- 1. Enable btree_gist extension for exclusion constraints
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. Add data_horario_fim column
ALTER TABLE public.agendamentos 
ADD COLUMN data_horario_fim timestamptz;

-- 3. Backfill existing records
UPDATE public.agendamentos a
SET data_horario_fim = a.data_horario + (p.duracao_minutos || ' minutes')::interval
FROM public.procedimentos p
WHERE p.id = a.procedimento_id
  AND a.data_horario_fim IS NULL;

-- 4. Create trigger to auto-calculate data_horario_fim on insert/update
CREATE OR REPLACE FUNCTION public.calc_data_horario_fim()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  SELECT NEW.data_horario + (p.duracao_minutos || ' minutes')::interval
  INTO NEW.data_horario_fim
  FROM public.procedimentos p
  WHERE p.id = NEW.procedimento_id;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_calc_data_horario_fim
BEFORE INSERT OR UPDATE OF data_horario, procedimento_id
ON public.agendamentos
FOR EACH ROW
EXECUTE FUNCTION public.calc_data_horario_fim();

-- 5. Exclusion constraint: physically prevents overlapping appointments
ALTER TABLE public.agendamentos
ADD CONSTRAINT no_overlap_profissional
EXCLUDE USING gist (
  profissional_id WITH =,
  tstzrange(data_horario, data_horario_fim) WITH &&
) WHERE (status != 'cancelado');

-- 6. Atomic RPC function that does lock + check + insert in one transaction
CREATE OR REPLACE FUNCTION public.agendar_consulta(
  _user_id uuid,
  _procedimento_id bigint,
  _profissional_id uuid,
  _data_horario timestamptz,
  _observacoes text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _duracao integer;
  _fim timestamptz;
  _id uuid;
BEGIN
  -- Get procedure duration
  SELECT duracao_minutos INTO _duracao
  FROM procedimentos WHERE id = _procedimento_id;
  
  IF _duracao IS NULL THEN
    RAISE EXCEPTION 'Procedimento não encontrado';
  END IF;
  
  _fim := _data_horario + (_duracao || ' minutes')::interval;
  
  -- Lock conflicting rows to prevent race condition
  PERFORM 1
  FROM agendamentos
  WHERE profissional_id = _profissional_id
    AND status != 'cancelado'
    AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  FOR UPDATE;
  
  -- Check availability
  IF EXISTS (
    SELECT 1 FROM agendamentos
    WHERE profissional_id = _profissional_id
      AND status != 'cancelado'
      AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  ) THEN
    RAISE EXCEPTION 'HORARIO_INDISPONIVEL';
  END IF;
  
  -- Insert (trigger will set data_horario_fim)
  INSERT INTO agendamentos (user_id, procedimento_id, profissional_id, data_horario, observacoes)
  VALUES (_user_id, _procedimento_id, _profissional_id, _data_horario, _observacoes)
  RETURNING id INTO _id;
  
  RETURN _id;
END;
$$;


