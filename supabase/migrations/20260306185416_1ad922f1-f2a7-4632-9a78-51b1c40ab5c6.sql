
-- Add registrado_clairis to agendamentos
ALTER TABLE public.agendamentos ADD COLUMN IF NOT EXISTS registrado_clairis boolean NOT NULL DEFAULT false;

-- Add descricao to procedimentos
ALTER TABLE public.procedimentos ADD COLUMN IF NOT EXISTS descricao text;


