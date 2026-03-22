
CREATE TABLE public.agendamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  procedimento_id bigint REFERENCES public.procedimentos(id) ON DELETE CASCADE NOT NULL,
  data_horario timestamp with time zone NOT NULL,
  status text NOT NULL DEFAULT 'pendente',
  observacoes text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver seus próprios agendamentos"
ON public.agendamentos
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Usuários podem criar seus próprios agendamentos"
ON public.agendamentos
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar seus próprios agendamentos"
ON public.agendamentos
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);


