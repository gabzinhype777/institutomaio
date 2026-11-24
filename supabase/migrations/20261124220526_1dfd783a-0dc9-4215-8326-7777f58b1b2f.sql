CREATE OR REPLACE FUNCTION public.get_datas_bloqueadas(_profissional_id uuid)
RETURNS SETOF date LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT data FROM public.excecoes_profissional WHERE profissional_id = _profissional_id AND data >= current_date;
$$;
GRANT EXECUTE ON FUNCTION public.get_datas_bloqueadas(uuid) TO anon, authenticated;