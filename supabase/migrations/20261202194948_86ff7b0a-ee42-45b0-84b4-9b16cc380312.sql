CREATE OR REPLACE FUNCTION public.dashboard_metricas(_clinic_id uuid, _data_inicio date, _data_fim date)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _faturamento numeric; _despesas numeric; _total integer; _noshow integer; _realizados integer; _novos integer;
BEGIN
  IF NOT is_clinic_member(_clinic_id, auth.uid()) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
  SELECT COALESCE(SUM(valor_liquido) FILTER (WHERE tipo='entrada' AND status='pago'),0),
         COALESCE(SUM(valor_liquido) FILTER (WHERE tipo='saida' AND status='pago'),0)
  INTO _faturamento,_despesas FROM transacoes
  WHERE clinic_id=_clinic_id AND data_transacao::date BETWEEN _data_inicio AND _data_fim;
  SELECT COUNT(*) FILTER (WHERE status<>'cancelado'),
         COUNT(*) FILTER (WHERE status='no_show' OR (status IN ('pendente','confirmado') AND data_horario < now() - interval '1 hour')),
         COUNT(*) FILTER (WHERE status IN ('realizado','concluido'))
  INTO _total,_noshow,_realizados FROM agendamentos
  WHERE clinic_id=_clinic_id AND data_horario::date BETWEEN _data_inicio AND _data_fim;
  SELECT COUNT(DISTINCT user_id) INTO _novos FROM agendamentos a
  WHERE a.clinic_id=_clinic_id AND a.status<>'cancelado' AND a.created_at::date BETWEEN _data_inicio AND _data_fim
    AND NOT EXISTS (SELECT 1 FROM agendamentos a2 WHERE a2.clinic_id=_clinic_id AND a2.user_id=a.user_id AND a2.created_at < _data_inicio);
  RETURN jsonb_build_object('faturamento',_faturamento,'despesas',_despesas,'lucro',_faturamento-_despesas,
    'total_atendimentos',_total,'total_no_show',_noshow,
    'taxa_no_show',CASE WHEN _total>0 THEN ROUND((_noshow::numeric/_total)*100,2) ELSE 0 END,
    'ticket_medio',CASE WHEN _realizados>0 THEN ROUND(_faturamento/_realizados,2) ELSE 0 END,
    'novos_clientes',_novos);
END;
$function$