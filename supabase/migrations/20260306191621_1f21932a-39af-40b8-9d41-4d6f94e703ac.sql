ALTER TABLE public.agendamentos
  ADD CONSTRAINT agendamentos_user_id_profiles_fkey
  FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;

