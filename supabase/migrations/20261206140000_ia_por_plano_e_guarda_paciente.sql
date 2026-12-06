-- 1) Paciente, pelo app, só cancela ou confirma presença.
--    No insert direto (avaliação), a consulta sempre nasce pendente e sem pacote/sala.
--    RPCs security definer (agendar_consulta), service_role (n8n) e a equipe da clínica passam direto.
create or replace function public.guardar_agendamento_paciente()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  _livres constant text[] := array['status', 'motivo_cancelamento', 'presenca_confirmada_em'];
begin
  if current_user not in ('anon', 'authenticated') or auth.uid() is null then
    return new; -- sem usuário, a RLS barra
  end if;

  if public.is_clinic_member(new.clinic_id, auth.uid())
     and (tg_op = 'INSERT' or public.is_clinic_member(old.clinic_id, auth.uid())) then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pendente';
    new.motivo_cancelamento := null;
    new.presenca_confirmada_em := null;
    new.pacote_cliente_id := null;
    new.sala_id := null;
    return new;
  end if;

  if (to_jsonb(new) - _livres) is distinct from (to_jsonb(old) - _livres) then
    raise exception 'Pelo app você pode cancelar ou confirmar presença. Para remarcar, fale com a clínica.'
      using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if old.status not in ('pendente', 'confirmado', 'presenca_confirmada')
       or new.status not in ('cancelado', 'presenca_confirmada') then
      raise exception 'Esta consulta não pode mais ser alterada pelo app.' using errcode = '42501';
    end if;
    if new.status = 'presenca_confirmada' then
      new.presenca_confirmada_em := now();
      new.motivo_cancelamento := old.motivo_cancelamento;
    else
      new.presenca_confirmada_em := old.presenca_confirmada_em;
    end if;
  else
    new.motivo_cancelamento := old.motivo_cancelamento;
    new.presenca_confirmada_em := old.presenca_confirmada_em;
  end if;
  return new;
end;
$$;

-- Nome começa com "a" para rodar antes dos gatilhos trg_* (ordem alfabética).
drop trigger if exists agendamento_guarda_paciente on public.agendamentos;
create trigger agendamento_guarda_paciente
  before insert or update on public.agendamentos
  for each row execute function public.guardar_agendamento_paciente();

-- 2) Assistente com IA conforme o plano: contador mensal por clínica.
create table if not exists public.uso_ia (
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  mes date not null,
  respostas integer not null default 0 check (respostas >= 0),
  primary key (clinic_id, mes)
);
alter table public.uso_ia enable row level security;
revoke all on public.uso_ia from anon;
drop policy if exists "Equipe vê uso de IA da clínica" on public.uso_ia;
create policy "Equipe vê uso de IA da clínica" on public.uso_ia
  for select to authenticated
  using (public.is_clinic_member(clinic_id, auth.uid()));

-- Retorna ok | fora_do_plano | limite | indisponivel. Só a edge function (service_role) chama.
create or replace function public.consumir_resposta_ia(_clinic_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  _limite integer;
  _usadas integer;
  _mes date := date_trunc('month', now() at time zone 'America/Sao_Paulo')::date;
begin
  if not coalesce(public.clinica_em_dia(_clinic_id), false) then
    return 'indisponivel';
  end if;

  select p.respostas_ia_mes into _limite
  from public.planos p
  where p.id = public._plano_vigente(_clinic_id);

  if coalesce(_limite, 0) <= 0 then
    return 'fora_do_plano';
  end if;

  insert into public.uso_ia as u (clinic_id, mes, respostas)
  values (_clinic_id, _mes, 1)
  on conflict (clinic_id, mes) do update
    set respostas = u.respostas + 1
    where u.respostas < _limite
  returning u.respostas into _usadas;

  return case when _usadas is null then 'limite' else 'ok' end;
end;
$$;
revoke all on function public.consumir_resposta_ia(uuid) from public, anon, authenticated;
grant execute on function public.consumir_resposta_ia(uuid) to service_role;

-- 3) Catálogo público diz se o assistente está no plano da clínica.
drop function if exists public.clinica_publica(text);
create function public.clinica_publica(_slug text default null)
returns table(
  id uuid, name text, slug text, logo_url text, primary_color text, specialty text,
  phone text, address text, city text, state text,
  aceita_agendamento boolean, assistente_ia boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.name, c.slug, c.logo_url, c.primary_color, c.specialty,
         c.phone, c.address, c.city, c.state,
         public.clinica_em_dia(c.id),
         public.clinica_em_dia(c.id) and coalesce((
           select p.respostas_ia_mes > 0 from public.planos p where p.id = public._plano_vigente(c.id)
         ), false)
  from public.clinics c
  where c.active
    and (_slug is null or c.slug = lower(trim(_slug)))
  order by c.created_at asc
  limit 1;
$$;
revoke all on function public.clinica_publica(text) from public;
grant execute on function public.clinica_publica(text) to anon, authenticated, service_role;
