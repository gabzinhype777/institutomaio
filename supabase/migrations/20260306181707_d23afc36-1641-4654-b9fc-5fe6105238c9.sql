-- Add registrado_clairis to agendamentos
ALTER TABLE public.agendamentos
  ADD COLUMN registrado_clairis boolean NOT NULL DEFAULT false;

-- Add descricao to procedimentos
ALTER TABLE public.procedimentos
  ADD COLUMN descricao text;

