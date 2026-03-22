ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS motivo_cancelamento text;
ALTER TABLE agendamentos ADD COLUMN IF NOT EXISTS presenca_confirmada_em timestamptz;

