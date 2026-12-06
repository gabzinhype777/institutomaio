-- Assinaturas da Lotada: planos, assinatura de cada clínica, pagamentos e eventos do gateway (Asaas).
--
-- Regras:
-- * O app só LÊ planos, assinatura e pagamentos. Quem grava é o servidor (edge functions
--   assinatura-checkout e asaas-webhook, com service role) ou a equipe Lotada pelo SQL.
-- * Situação da clínica: teste (14 dias), ativa, atrasada (7 dias de tolerância) ou bloqueada.
-- * Clínica bloqueada não recebe agendamento novo (pelo app, pelo painel nem pelo n8n).
-- * Limite de profissionais e unidades segue o plano vigente; o teste grátis usa os limites do Profissional.
-- * Clínica com plano pago liberado à mão (sem assinatura no gateway) segue ativa: é o caso
--   das clínicas antigas, como o Instituto Maio.

-- ---------------------------------------------------------------------------
-- Planos (fonte única de preço para a página de vendas, o painel e a cobrança)
-- ---------------------------------------------------------------------------
create table if not exists public.planos (
  id text primary key check (id in ('basic', 'pro', 'enterprise')),
  nome text not null,
  descricao text not null,
  preco_mensal_centavos integer not null check (preco_mensal_centavos >= 0),
  preco_anual_centavos integer not null check (preco_anual_centavos >= 0),
  implantacao_centavos integer not null default 0 check (implantacao_centavos >= 0),
  limite_profissionais integer check (limite_profissionais > 0),
  limite_unidades integer check (limite_unidades > 0),
  respostas_ia_mes integer not null default 0 check (respostas_ia_mes >= 0),
  recursos text[] not null default '{}',
  destaque boolean not null default false,
  ordem smallint not null default 0,
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);

alter table public.planos enable row level security;
drop policy if exists "Planos ativos são públicos" on public.planos;
create policy "Planos ativos são públicos" on public.planos
  for select to anon, authenticated using (ativo);
revoke insert, update, delete on public.planos from anon, authenticated;

-- Preços calculados com a fórmula de markup (ver docs/PRECIFICACAO.md).
insert into public.planos (id, nome, descricao, preco_mensal_centavos, preco_anual_centavos, implantacao_centavos,
                           limite_profissionais, limite_unidades, respostas_ia_mes, recursos, destaque, ordem)
values
  ('basic', 'Essencial', 'Para parar de marcar consulta na mão pelo WhatsApp.',
   12700, 129500, 0, 3, 1, 0,
   array['Agenda online com catálogo e preços',
         'Painel da clínica: agenda, clientes e financeiro',
         'Assistente que indica procedimentos ao paciente',
         'Até 3 profissionais e 1 unidade'],
   false, 1),
  ('pro', 'Profissional', 'Para o WhatsApp confirmar, lembrar e agendar sozinho.',
   29700, 302900, 59700, 10, 2, 1000,
   array['Tudo do Essencial',
         'Automação no WhatsApp: confirma, lembra e agenda',
         'Até 1.000 respostas de IA por mês',
         'Campanhas de aniversário e retorno',
         'Até 10 profissionais e 2 unidades'],
   true, 2),
  ('enterprise', 'Clínica+', 'Para clínicas com muitas salas, unidades e movimento.',
   59700, 608900, 99700, null, null, 3000,
   array['Tudo do Profissional',
         'Até 3.000 respostas de IA por mês',
         'Profissionais e unidades sem limite',
         'Implantação assistida e suporte prioritário'],
   false, 3)
on conflict (id) do update set
  nome = excluded.nome,
  descricao = excluded.descricao,
  preco_mensal_centavos = excluded.preco_mensal_centavos,
  preco_anual_centavos = excluded.preco_anual_centavos,
  implantacao_centavos = excluded.implantacao_centavos,
  limite_profissionais = excluded.limite_profissionais,
  limite_unidades = excluded.limite_unidades,
  respostas_ia_mes = excluded.respostas_ia_mes,
  recursos = excluded.recursos,
  destaque = excluded.destaque,
  ordem = excluded.ordem,
  atualizado_em = now();

-- ---------------------------------------------------------------------------
-- Assinatura (uma por clínica), pagamentos e eventos do gateway
-- ---------------------------------------------------------------------------
create table if not exists public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null unique references public.clinics(id) on delete cascade,
  plano text not null references public.planos(id),
  ciclo text not null default 'mensal' check (ciclo in ('mensal', 'anual')),
  status text not null default 'pendente' check (status in ('pendente', 'ativa', 'atrasada', 'cancelada')),
  valor_centavos integer not null check (valor_centavos >= 0),
  gateway text not null default 'asaas' check (gateway in ('asaas', 'manual')),
  gateway_cliente_id text,
  gateway_assinatura_id text unique,
  proximo_vencimento date,
  atrasada_desde date,
  cancelada_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists public.pagamentos (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  assinatura_id uuid references public.assinaturas(id) on delete set null,
  descricao text not null,
  valor_centavos integer not null check (valor_centavos >= 0),
  status text not null default 'pendente' check (status in ('pendente', 'pago', 'vencido', 'estornado', 'cancelado')),
  forma text not null default 'indefinida' check (forma in ('pix', 'boleto', 'cartao', 'manual', 'indefinida')),
  vencimento date,
  pago_em timestamptz,
  link_pagamento text,
  gateway_id text unique,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists pagamentos_clinic_id_idx on public.pagamentos (clinic_id, criado_em desc);

-- Idempotência do webhook: cada evento do gateway é processado uma vez só.
create table if not exists public.eventos_pagamento (
  id text primary key,
  tipo text not null,
  payload jsonb not null,
  recebido_em timestamptz not null default now()
);

alter table public.assinaturas enable row level security;
alter table public.pagamentos enable row level security;
alter table public.eventos_pagamento enable row level security;

drop policy if exists "Dono e admin veem a assinatura" on public.assinaturas;
create policy "Dono e admin veem a assinatura" on public.assinaturas
  for select to authenticated
  using (public.has_clinic_role(clinic_id, auth.uid(), array['owner', 'admin']::clinic_role[]));

drop policy if exists "Dono e admin veem os pagamentos" on public.pagamentos;
create policy "Dono e admin veem os pagamentos" on public.pagamentos
  for select to authenticated
  using (public.has_clinic_role(clinic_id, auth.uid(), array['owner', 'admin']::clinic_role[]));

revoke insert, update, delete on public.assinaturas, public.pagamentos from anon, authenticated;
revoke all on public.eventos_pagamento from anon, authenticated;

create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

drop trigger if exists assinaturas_atualizado_em on public.assinaturas;
create trigger assinaturas_atualizado_em before update on public.assinaturas
  for each row execute function public.tocar_atualizado_em();
drop trigger if exists pagamentos_atualizado_em on public.pagamentos;
create trigger pagamentos_atualizado_em before update on public.pagamentos
  for each row execute function public.tocar_atualizado_em();

-- ---------------------------------------------------------------------------
-- Situação da clínica
-- ---------------------------------------------------------------------------
create or replace function public._situacao_assinatura(_clinic_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not c.active then 'bloqueada'
    when a.status = 'ativa' then 'ativa'
    when a.status = 'atrasada' and a.atrasada_desde >= current_date - 7 then 'atrasada'
    when a.status = 'cancelada' and a.proximo_vencimento >= current_date then 'ativa'
    when a.id is null and c.plan <> 'trial' then 'ativa'
    when c.trial_ends_at > now() then 'teste'
    else 'bloqueada'
  end
  from public.clinics c
  left join public.assinaturas a on a.clinic_id = c.id
  where c.id = _clinic_id;
$$;

-- Plano cujos limites valem agora. O teste grátis usa os limites do Profissional.
create or replace function public._plano_vigente(_clinic_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when a.status in ('ativa', 'atrasada') then a.plano
    when a.status = 'cancelada' and a.proximo_vencimento >= current_date then a.plano
    when c.plan = 'trial' then 'pro'
    else c.plan
  end
  from public.clinics c
  left join public.assinaturas a on a.clinic_id = c.id
  where c.id = _clinic_id;
$$;

revoke all on function public._situacao_assinatura(uuid) from public, anon, authenticated;
revoke all on function public._plano_vigente(uuid) from public, anon, authenticated;

-- Pública: só diz se a clínica pode receber agendamento.
create or replace function public.clinica_em_dia(_clinic_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(public._situacao_assinatura(_clinic_id) in ('teste', 'ativa', 'atrasada'), false);
$$;
revoke all on function public.clinica_em_dia(uuid) from public;
grant execute on function public.clinica_em_dia(uuid) to anon, authenticated, service_role;

-- Para o painel: situação completa, só para a equipe da clínica.
create or replace function public.assinatura_da_clinica(_clinic_id uuid)
returns table (
  situacao text,
  plano text,
  plano_nome text,
  ciclo text,
  status text,
  valor_centavos integer,
  proximo_vencimento date,
  atrasada_desde date,
  teste_ate timestamptz,
  limite_profissionais integer,
  limite_unidades integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not (coalesce(auth.jwt() ->> 'role', '') = 'service_role'
          or public.is_clinic_member(_clinic_id, auth.uid())) then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  return query
    select public._situacao_assinatura(c.id),
           public._plano_vigente(c.id),
           p.nome,
           a.ciclo,
           a.status,
           a.valor_centavos,
           a.proximo_vencimento,
           a.atrasada_desde,
           c.trial_ends_at,
           p.limite_profissionais,
           p.limite_unidades
    from public.clinics c
    left join public.assinaturas a on a.clinic_id = c.id
    left join public.planos p on p.id = public._plano_vigente(c.id)
    where c.id = _clinic_id;
end;
$$;
revoke all on function public.assinatura_da_clinica(uuid) from public, anon;
grant execute on function public.assinatura_da_clinica(uuid) to authenticated, service_role;

-- Dados públicos da clínica, agora dizendo se ela aceita agendamento.
drop function if exists public.clinica_publica(text);
create function public.clinica_publica(_slug text default null)
returns table (
  id uuid,
  name text,
  slug text,
  logo_url text,
  primary_color text,
  specialty text,
  phone text,
  address text,
  city text,
  state text,
  aceita_agendamento boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.name, c.slug, c.logo_url, c.primary_color, c.specialty,
         c.phone, c.address, c.city, c.state,
         public.clinica_em_dia(c.id)
  from public.clinics c
  where c.active
    and (_slug is null or c.slug = lower(trim(_slug)))
  order by c.created_at asc
  limit 1;
$$;
revoke all on function public.clinica_publica(text) from public;
grant execute on function public.clinica_publica(text) to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Clínica bloqueada não recebe agendamento novo
-- ---------------------------------------------------------------------------
drop policy if exists "Cliente cria seu agendamento" on public.agendamentos;
create policy "Cliente cria seu agendamento" on public.agendamentos
  for insert to authenticated
  with check (auth.uid() = user_id and public.clinica_em_dia(clinic_id));

create or replace function public.agendar_consulta(_user_id uuid, _procedimento_id bigint, _profissional_id uuid, _data_horario timestamp with time zone, _observacoes text default null::text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  _duracao integer;
  _fim timestamptz;
  _id uuid;
  _clinic uuid;
BEGIN
  SELECT duracao_minutos, clinic_id INTO _duracao, _clinic
  FROM procedimentos WHERE id = _procedimento_id;

  IF _duracao IS NULL THEN
    RAISE EXCEPTION 'Procedimento não encontrado';
  END IF;

  -- Só o próprio paciente, alguém da equipe da clínica ou o servidor podem agendar.
  IF NOT (
    coalesce(auth.jwt() ->> 'role', '') = 'service_role'
    OR (auth.uid() IS NOT NULL AND auth.uid() = _user_id)
    OR public.is_clinic_member(_clinic, auth.uid())
  ) THEN
    RAISE EXCEPTION 'Acesso negado' USING ERRCODE = '42501';
  END IF;

  -- Teste vencido ou assinatura bloqueada: agenda online pausada.
  IF NOT public.clinica_em_dia(_clinic) THEN
    RAISE EXCEPTION 'CLINICA_INDISPONIVEL' USING ERRCODE = 'P0001';
  END IF;

  _fim := _data_horario + (_duracao || ' minutes')::interval;

  PERFORM 1 FROM agendamentos
  WHERE profissional_id = _profissional_id
    AND status != 'cancelado'
    AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  FOR UPDATE;

  IF EXISTS (
    SELECT 1 FROM agendamentos
    WHERE profissional_id = _profissional_id
      AND status != 'cancelado'
      AND tstzrange(data_horario, data_horario_fim) && tstzrange(_data_horario, _fim)
  ) THEN
    RAISE EXCEPTION 'HORARIO_INDISPONIVEL';
  END IF;

  INSERT INTO agendamentos (clinic_id, user_id, procedimento_id, profissional_id, data_horario, observacoes)
  VALUES (_clinic, _user_id, _procedimento_id, _profissional_id, _data_horario, _observacoes)
  RETURNING id INTO _id;

  RETURN _id;
END;
$function$;

-- ---------------------------------------------------------------------------
-- Limites do plano (só para pedidos do app; servidor e SQL passam direto)
-- ---------------------------------------------------------------------------
create or replace function public.verificar_limite_plano()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _limite integer;
  _total integer;
  _nome text;
begin
  if coalesce(auth.jwt() ->> 'role', '') not in ('anon', 'authenticated') then
    return new;
  end if;
  if not new.ativo or (tg_op = 'UPDATE' and old.ativo and old.clinic_id = new.clinic_id) then
    return new;
  end if;

  if tg_table_name = 'profissionais' then
    select p.limite_profissionais, p.nome into _limite, _nome
    from public.planos p where p.id = public._plano_vigente(new.clinic_id);
    select count(*) into _total from public.profissionais
    where clinic_id = new.clinic_id and ativo and id <> new.id;
    if _limite is not null and _total >= _limite then
      raise exception 'O plano % permite até % profissionais ativos. Mude de plano para cadastrar mais.', _nome, _limite
        using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'unidades' then
    select p.limite_unidades, p.nome into _limite, _nome
    from public.planos p where p.id = public._plano_vigente(new.clinic_id);
    select count(*) into _total from public.unidades
    where clinic_id = new.clinic_id and ativo and id <> new.id;
    if _limite is not null and _total >= _limite then
      raise exception 'O plano % permite até % unidades ativas. Mude de plano para cadastrar mais.', _nome, _limite
        using errcode = 'P0001';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.verificar_limite_plano() from public, anon, authenticated;

drop trigger if exists limite_plano_profissionais on public.profissionais;
create trigger limite_plano_profissionais before insert or update on public.profissionais
  for each row execute function public.verificar_limite_plano();
drop trigger if exists limite_plano_unidades on public.unidades;
create trigger limite_plano_unidades before insert or update on public.unidades
  for each row execute function public.verificar_limite_plano();

-- ---------------------------------------------------------------------------
-- Cadastro de clínica: endereço válido e uma clínica por dono (evita teste infinito)
-- ---------------------------------------------------------------------------
create or replace function public.criar_clinica(_name text, _slug text, _vertical text)
returns uuid
language plpgsql
security definer
set search_path to 'public'
as $function$
DECLARE
  _user uuid := auth.uid();
  _clinic_id uuid;
  _template public.vertical_templates%ROWTYPE;
  _servico jsonb;
BEGIN
  IF _user IS NULL THEN
    RAISE EXCEPTION 'Não autenticado';
  END IF;

  _name := trim(_name);
  _slug := lower(trim(_slug));

  IF length(_name) < 2 OR length(_name) > 80 THEN
    RAISE EXCEPTION 'Nome da clínica deve ter de 2 a 80 caracteres';
  END IF;

  IF _slug !~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$' THEN
    RAISE EXCEPTION 'Endereço inválido: use de 3 a 40 letras minúsculas, números e hífen';
  END IF;

  IF EXISTS (SELECT 1 FROM public.clinic_members WHERE user_id = _user AND role = 'owner') THEN
    RAISE EXCEPTION 'Você já tem uma clínica cadastrada';
  END IF;

  IF EXISTS (SELECT 1 FROM public.clinics WHERE slug = _slug) THEN
    RAISE EXCEPTION 'Slug já existe';
  END IF;

  SELECT * INTO _template FROM public.vertical_templates WHERE vertical = _vertical;
  IF _template IS NULL THEN
    SELECT * INTO _template FROM public.vertical_templates WHERE vertical = 'outro';
  END IF;

  INSERT INTO public.clinics (name, slug, owner_id, vertical, primary_color,
    termo_cliente, termo_servico, termo_profissional, plan, trial_ends_at)
  VALUES (_name, _slug, _user, _vertical, _template.cor_primaria,
    _template.termo_cliente, _template.termo_servico, _template.termo_profissional,
    'trial', now() + interval '14 days')
  RETURNING id INTO _clinic_id;

  INSERT INTO public.clinic_members (clinic_id, user_id, role)
  VALUES (_clinic_id, _user, 'owner');

  -- Seed services
  FOR _servico IN SELECT * FROM jsonb_array_elements(_template.servicos_seed) LOOP
    INSERT INTO public.procedimentos (clinic_id, procedimento, especialidade, preco, duracao_minutos, ativo, tipo_agendamento)
    VALUES (_clinic_id,
      _servico->>'nome',
      _servico->>'categoria',
      (_servico->>'preco')::numeric,
      (_servico->>'duracao')::integer,
      true,
      CASE WHEN _servico->>'categoria' = 'Avaliação' THEN 'avaliacao' ELSE 'livre' END);
  END LOOP;

  -- Atualizar profile com clínica ativa
  UPDATE public.profiles SET clinic_id = _clinic_id WHERE id = _user;

  RETURN _clinic_id;
END;
$function$;
