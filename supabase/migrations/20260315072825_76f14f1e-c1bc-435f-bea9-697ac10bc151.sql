
CREATE OR REPLACE FUNCTION public.buscar_paciente_por_cpf(_cpf text)
RETURNS TABLE(id uuid, full_name text, phone text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only admins can use this function
  IF get_user_role(auth.uid()) != 'admin' THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  -- Normalize CPF: remove non-digits
  RETURN QUERY
  SELECT p.id, p.full_name, p.phone
  FROM public.profiles p
  WHERE regexp_replace(p.cpf, '[^0-9]', '', 'g') = regexp_replace(_cpf, '[^0-9]', '', 'g')
  LIMIT 1;
END;
$$;


