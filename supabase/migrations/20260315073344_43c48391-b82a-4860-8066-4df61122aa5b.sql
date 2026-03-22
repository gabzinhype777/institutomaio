
CREATE OR REPLACE FUNCTION public.admin_cadastrar_paciente(
  _full_name text,
  _cpf text,
  _phone text,
  _gender text DEFAULT NULL,
  _birth_date date DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _new_id uuid;
  _clean_cpf text;
BEGIN
  -- Only admins
  IF get_user_role(auth.uid()) != 'admin' THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  -- Normalize CPF
  _clean_cpf := regexp_replace(_cpf, '[^0-9]', '', 'g');

  IF length(_clean_cpf) != 11 THEN
    RAISE EXCEPTION 'CPF inválido';
  END IF;

  -- Check duplicate
  IF EXISTS (
    SELECT 1 FROM public.profiles
    WHERE regexp_replace(cpf, '[^0-9]', '', 'g') = _clean_cpf
  ) THEN
    RAISE EXCEPTION 'CPF já cadastrado';
  END IF;

  _new_id := gen_random_uuid();

  INSERT INTO public.profiles (id, full_name, cpf, phone, gender, birth_date, role)
  VALUES (_new_id, _full_name, _clean_cpf, _phone, _gender, _birth_date, 'patient');

  RETURN _new_id;
END;
$$;


