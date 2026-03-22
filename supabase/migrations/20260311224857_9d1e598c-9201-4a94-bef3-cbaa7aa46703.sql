CREATE OR REPLACE FUNCTION public.get_horarios_disponiveis(_profissional_id uuid, _data date, _duracao_minutos integer)
RETURNS TABLE(horario time without time zone)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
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
    SELECT gs::time
    FROM horarios_profissional hp
    CROSS JOIN LATERAL generate_series(
      (_data + hp.hora_inicio)::timestamp,
      (_data + hp.hora_fim)::timestamp - _intervalo_size,
      '30 minutes'::interval
    ) AS gs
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
$function$;

