
-- Drop constraint first, then move extension, then recreate
ALTER TABLE public.agendamentos DROP CONSTRAINT IF EXISTS no_overlap_profissional;

DROP EXTENSION IF EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS btree_gist SCHEMA extensions;

-- Recreate exclusion constraint
ALTER TABLE public.agendamentos
ADD CONSTRAINT no_overlap_profissional
EXCLUDE USING gist (
  profissional_id WITH =,
  tstzrange(data_horario, data_horario_fim) WITH &&
) WHERE (status != 'cancelado');

-- Fix search_path on calc_data_horario_fim
CREATE OR REPLACE FUNCTION public.calc_data_horario_fim()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  SELECT NEW.data_horario + (p.duracao_minutos || ' minutes')::interval
  INTO NEW.data_horario_fim
  FROM public.procedimentos p
  WHERE p.id = NEW.procedimento_id;
  
  RETURN NEW;
END;
$$;


