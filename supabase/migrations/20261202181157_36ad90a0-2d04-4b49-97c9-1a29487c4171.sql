CREATE OR REPLACE FUNCTION public.faturamento_diario(_clinic_id uuid, _data_inicio date, _data_fim date)
RETURNS TABLE(dia date, faturamento numeric, atendimentos bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT gs::date,
   COALESCE((SELECT SUM(t.valor_liquido) FROM public.transacoes t WHERE t.clinic_id=_clinic_id AND t.data_transacao::date=gs::date AND t.tipo='entrada' AND t.status='pago'),0),
   (SELECT COUNT(*) FROM public.agendamentos a WHERE a.clinic_id=_clinic_id AND a.data_horario::date=gs::date AND a.status NOT IN ('cancelado','no_show'))
 FROM generate_series(_data_inicio,_data_fim,'1 day'::interval) gs
 WHERE public.is_clinic_member(_clinic_id,auth.uid()) ORDER BY gs;
$$;
CREATE OR REPLACE FUNCTION public.ranking_profissionais(_clinic_id uuid, _data_inicio date, _data_fim date)
RETURNS TABLE(profissional_id uuid,nome text,total_atendimentos bigint,receita numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT pr.id,pr.nome,COUNT(DISTINCT a.id),COALESCE(SUM(t.receita),0)
 FROM public.profissionais pr
 LEFT JOIN public.agendamentos a ON a.profissional_id=pr.id AND a.clinic_id=_clinic_id AND a.data_horario::date BETWEEN _data_inicio AND _data_fim AND a.status NOT IN ('cancelado','no_show')
 LEFT JOIN LATERAL (SELECT SUM(tr.valor_liquido) AS receita FROM public.transacoes tr WHERE tr.agendamento_id=a.id AND tr.clinic_id=_clinic_id AND tr.status='pago' AND tr.tipo='entrada') t ON true
 WHERE pr.clinic_id=_clinic_id AND public.is_clinic_member(_clinic_id,auth.uid())
 GROUP BY pr.id,pr.nome HAVING COUNT(DISTINCT a.id)>0 ORDER BY 4 DESC LIMIT 10;
$$;
CREATE OR REPLACE FUNCTION public.ranking_servicos(_clinic_id uuid, _data_inicio date, _data_fim date)
RETURNS TABLE(procedimento_id bigint,nome text,total_atendimentos bigint,receita numeric)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT p.id,p.procedimento,COUNT(DISTINCT a.id),COALESCE(SUM(t.receita),0)
 FROM public.procedimentos p
 LEFT JOIN public.agendamentos a ON a.procedimento_id=p.id AND a.clinic_id=_clinic_id AND a.data_horario::date BETWEEN _data_inicio AND _data_fim AND a.status NOT IN ('cancelado','no_show')
 LEFT JOIN LATERAL (SELECT SUM(tr.valor_liquido) AS receita FROM public.transacoes tr WHERE tr.agendamento_id=a.id AND tr.clinic_id=_clinic_id AND tr.status='pago' AND tr.tipo='entrada') t ON true
 WHERE p.clinic_id=_clinic_id AND public.is_clinic_member(_clinic_id,auth.uid())
 GROUP BY p.id,p.procedimento HAVING COUNT(DISTINCT a.id)>0 ORDER BY 4 DESC LIMIT 10;
$$;
CREATE OR REPLACE FUNCTION public.get_profissional_preferido(_user_id uuid,_especialidade text)
RETURNS TABLE(profissional_id uuid,profissional_nome text,total_atendimentos bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT a.profissional_id,p.nome,COUNT(*) FROM public.agendamentos a JOIN public.profissionais p ON p.id=a.profissional_id
 WHERE a.user_id=_user_id AND EXISTS (SELECT 1 FROM unnest(string_to_array(p.especialidade,',')) s WHERE btrim(s)=btrim(_especialidade)) AND a.status<>'cancelado' AND a.profissional_id IS NOT NULL
 GROUP BY a.profissional_id,p.nome ORDER BY COUNT(*) DESC,MAX(a.data_horario) DESC LIMIT 1;
$$;
CREATE TRIGGER trg_agendamento_atualiza_metricas_cliente AFTER INSERT OR UPDATE OF status,data_horario,user_id,clinic_id ON public.agendamentos FOR EACH ROW EXECUTE FUNCTION public.recalcular_metricas_cliente();