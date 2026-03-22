
-- Auto-create default schedules for all professionals without schedules
DO $$
DECLARE
  _prof_id uuid;
BEGIN
  FOR _prof_id IN
    SELECT p.id FROM profissionais p
    WHERE NOT EXISTS (
      SELECT 1 FROM horarios_profissional hp WHERE hp.profissional_id = p.id
    )
  LOOP
    INSERT INTO horarios_profissional (profissional_id, dia_semana, hora_inicio, hora_fim, tipo)
    SELECT _prof_id, d, '08:00'::time, '12:00'::time, 'expediente' FROM generate_series(1,5) AS d
    UNION ALL
    SELECT _prof_id, d, '14:00'::time, '18:00'::time, 'expediente' FROM generate_series(1,5) AS d
    UNION ALL
    SELECT _prof_id, d, '12:00'::time, '14:00'::time, 'intervalo' FROM generate_series(1,5) AS d
    UNION ALL
    SELECT _prof_id, 6, '08:00'::time, '12:00'::time, 'expediente';
  END LOOP;
END;
$$;


