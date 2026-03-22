
-- Create security definer function to check role without RLS recursion
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = _user_id LIMIT 1;
$$;

-- Drop existing problematic policies on profiles
DROP POLICY IF EXISTS "Admins podem ler todos os perfis" ON public.profiles;
DROP POLICY IF EXISTS "Usuários podem ver seu próprio perfil" ON public.profiles;

-- Recreate profiles policies using the security definer function
CREATE POLICY "Usuários podem ver seu próprio perfil"
ON public.profiles FOR SELECT
USING (auth.uid() = id);

CREATE POLICY "Admins podem ler todos os perfis"
ON public.profiles FOR SELECT
USING (public.get_user_role(auth.uid()) = 'admin');

-- Fix procedimentos admin policy too
DROP POLICY IF EXISTS "Somente admin pode alterar procedimentos" ON public.procedimentos;

CREATE POLICY "Somente admin pode alterar procedimentos"
ON public.procedimentos FOR ALL
USING (public.get_user_role(auth.uid()) = 'admin');

-- Also fix the SELECT policy to be PERMISSIVE (currently RESTRICTIVE which requires ALL policies to pass)
DROP POLICY IF EXISTS "Qualquer um pode visualizar os procedimentos" ON public.procedimentos;

CREATE POLICY "Qualquer um pode visualizar os procedimentos"
ON public.procedimentos FOR SELECT
TO anon, authenticated
USING (true);


