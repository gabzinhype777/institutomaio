CREATE OR REPLACE FUNCTION public.salvar_horarios_profissional(_profissional_id uuid,_horarios jsonb)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$
DECLARE _clinic uuid; _row record;
BEGIN
 SELECT clinic_id INTO _clinic FROM public.profissionais WHERE id=_profissional_id FOR UPDATE;
 IF _clinic IS NULL THEN RAISE EXCEPTION 'Profissional não encontrado'; END IF;
 IF jsonb_typeof(_horarios) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Horários inválidos'; END IF;
 FOR _row IN SELECT * FROM jsonb_to_recordset(_horarios) AS r(dia_semana integer,hora_inicio time,hora_fim time,tipo text)
 LOOP
  IF _row.dia_semana IS NULL OR _row.dia_semana NOT BETWEEN 0 AND 6 OR _row.hora_inicio IS NULL OR _row.hora_fim IS NULL OR _row.hora_inicio>=_row.hora_fim OR _row.tipo IS NULL OR _row.tipo NOT IN ('expediente','intervalo') THEN
   RAISE EXCEPTION 'Horários inválidos: confira dia, início e fim';
  END IF;
 END LOOP;
 DELETE FROM public.horarios_profissional WHERE profissional_id=_profissional_id AND clinic_id=_clinic;
 INSERT INTO public.horarios_profissional(clinic_id,profissional_id,dia_semana,hora_inicio,hora_fim,tipo)
 SELECT _clinic,_profissional_id,r.dia_semana,r.hora_inicio,r.hora_fim,r.tipo FROM jsonb_to_recordset(_horarios) AS r(dia_semana integer,hora_inicio time,hora_fim time,tipo text);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.salvar_horarios_profissional(uuid,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.salvar_horarios_profissional(uuid,jsonb) TO authenticated;