
-- Insert fictional professionals
INSERT INTO profissionais (nome, especialidade) VALUES
  ('Dr. Carlos Mendes', 'Avaliação'),
  ('Dr. Ricardo Lima', 'Cirurgia'),
  ('Dra. Fernanda Oliveira', 'Endodontia'),
  ('Dra. Juliana Costa', 'Harmonização facial'),
  ('Dr. André Santos', 'Implantodontia'),
  ('Dra. Mariana Rocha', 'Ortodontia'),
  ('Dr. Paulo Ferreira', 'Outros'),
  ('Dra. Camila Alves', 'Periodontia'),
  ('Dra. Beatriz Souza', 'Prevenção'),
  ('Dr. Marcos Ribeiro', 'Prótese'),
  ('Dr. Thiago Nascimento', 'Radiologia'),
  ('Dra. Larissa Martins', 'Testes e exames laboratoriais'),
  ('Dr. Felipe Cardoso', 'Urgência');

-- Create default schedules for professionals without any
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


