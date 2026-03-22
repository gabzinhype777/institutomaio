
CREATE INDEX IF NOT EXISTS idx_agendamentos_data_status 
  ON agendamentos(data_horario, status);
CREATE INDEX IF NOT EXISTS idx_agendamentos_prof_data 
  ON agendamentos(profissional_id, data_horario);
CREATE INDEX IF NOT EXISTS idx_agendamentos_user 
  ON agendamentos(user_id);
CREATE INDEX IF NOT EXISTS idx_horarios_prof_dia 
  ON horarios_profissional(profissional_id, dia_semana);
CREATE INDEX IF NOT EXISTS idx_excecoes_prof_data 
  ON excecoes_profissional(profissional_id, data);


