
DROP POLICY IF EXISTS "Qualquer um cria avaliação com token" ON public.avaliacoes;

-- Cliente autenticado cria sua avaliação
CREATE POLICY "Cliente autenticado avalia" ON public.avaliacoes
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.clientes_clinica c
      WHERE c.id = avaliacoes.cliente_id
        AND c.user_id = auth.uid()
    )
    OR is_clinic_member(clinic_id, auth.uid())
  );
