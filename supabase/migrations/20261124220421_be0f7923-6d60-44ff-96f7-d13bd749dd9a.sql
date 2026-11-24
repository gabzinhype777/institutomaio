DROP POLICY IF EXISTS "Horários públicos" ON public.horarios_profissional;
CREATE POLICY "Membros veem horários" ON public.horarios_profissional FOR SELECT TO authenticated USING (public.is_clinic_member(clinic_id, auth.uid()));
DROP POLICY IF EXISTS "Exceções públicas" ON public.excecoes_profissional;
CREATE POLICY "Membros veem exceções" ON public.excecoes_profissional FOR SELECT TO authenticated USING (public.is_clinic_member(clinic_id, auth.uid()));
DROP POLICY IF EXISTS "Templates são públicos para leitura" ON public.vertical_templates;
CREATE POLICY "Usuários logados leem templates" ON public.vertical_templates FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);