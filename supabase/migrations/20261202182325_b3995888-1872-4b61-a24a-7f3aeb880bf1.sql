CREATE OR REPLACE FUNCTION public.comissoes_profissional_periodo(_profissional_id uuid,_data_inicio date,_data_fim date)
RETURNS TABLE(total_atendimentos bigint,faturamento numeric,comissao_total numeric,detalhes jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE _is_self boolean; _is_admin boolean; _clinic uuid;
BEGIN
 SELECT clinic_id INTO _clinic FROM public.profissionais WHERE id=_profissional_id;
 IF _clinic IS NULL THEN RAISE EXCEPTION 'Profissional não encontrado'; END IF;
 SELECT EXISTS(SELECT 1 FROM public.profissionais WHERE id=_profissional_id AND user_id=auth.uid()) INTO _is_self;
 SELECT public.has_clinic_role(_clinic,auth.uid(),ARRAY['owner'::clinic_role,'admin'::clinic_role]) INTO _is_admin;
 IF NOT (_is_self OR _is_admin) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 RETURN QUERY
 WITH base AS (
 SELECT a.id,t.receita,COALESCE(c.valor_fixo,t.receita*COALESCE(c.percentual,0)/100.0) AS comissao
 FROM public.agendamentos a
 JOIN LATERAL (SELECT SUM(tr.valor_liquido) AS receita FROM public.transacoes tr WHERE tr.agendamento_id=a.id AND tr.clinic_id=_clinic AND tr.status='pago' AND tr.tipo='entrada' HAVING COUNT(*)>0) t ON true
 LEFT JOIN LATERAL (SELECT cp.valor_fixo,cp.percentual FROM public.comissoes_profissional cp WHERE cp.clinic_id=_clinic AND cp.profissional_id=a.profissional_id AND cp.ativo=true AND (cp.procedimento_id=a.procedimento_id OR cp.procedimento_id IS NULL) ORDER BY (cp.procedimento_id IS NOT NULL) DESC,cp.created_at DESC,cp.id LIMIT 1) c ON true
 WHERE a.profissional_id=_profissional_id AND a.clinic_id=_clinic AND a.status IN ('concluido','realizado') AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
 )
 SELECT COUNT(*)::bigint,COALESCE(SUM(b.receita),0),COALESCE(SUM(b.comissao),0),jsonb_build_object('periodo',jsonb_build_object('inicio',_data_inicio,'fim',_data_fim),'profissional_id',_profissional_id) FROM base b;
END;
$$;
CREATE OR REPLACE FUNCTION public.relatorio_comissoes_clinica(_clinic_id uuid,_data_inicio date,_data_fim date)
RETURNS TABLE(profissional_id uuid,nome text,total_atendimentos bigint,faturamento numeric,comissao numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_clinic_role(_clinic_id,auth.uid(),ARRAY['owner'::clinic_role,'admin'::clinic_role]) THEN RAISE EXCEPTION 'Acesso negado'; END IF;
 RETURN QUERY
 WITH base AS (
 SELECT a.profissional_id,pr.nome,t.receita,COALESCE(c.valor_fixo,t.receita*COALESCE(c.percentual,0)/100.0) AS comissao
 FROM public.agendamentos a JOIN public.profissionais pr ON pr.id=a.profissional_id AND pr.clinic_id=_clinic_id
 JOIN LATERAL (SELECT SUM(tr.valor_liquido) AS receita FROM public.transacoes tr WHERE tr.agendamento_id=a.id AND tr.clinic_id=_clinic_id AND tr.status='pago' AND tr.tipo='entrada' HAVING COUNT(*)>0) t ON true
 LEFT JOIN LATERAL (SELECT cp.valor_fixo,cp.percentual FROM public.comissoes_profissional cp WHERE cp.clinic_id=_clinic_id AND cp.profissional_id=a.profissional_id AND cp.ativo=true AND (cp.procedimento_id=a.procedimento_id OR cp.procedimento_id IS NULL) ORDER BY (cp.procedimento_id IS NOT NULL) DESC,cp.created_at DESC,cp.id LIMIT 1) c ON true
 WHERE a.clinic_id=_clinic_id AND a.status IN ('concluido','realizado') AND a.data_horario::date BETWEEN _data_inicio AND _data_fim
 )
 SELECT b.profissional_id,b.nome,COUNT(*)::bigint,COALESCE(SUM(b.receita),0),COALESCE(SUM(b.comissao),0) FROM base b GROUP BY b.profissional_id,b.nome ORDER BY 5 DESC;
END;
$$;