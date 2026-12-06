-- Catálogo por clínica (/c/:slug) e trava de plano.
--
-- 1. Visitantes leem só os dados públicos da clínica pela função clinica_publica.
--    A leitura anônima da tabela inteira (dono, plano, fim do teste, configurações) sai.
-- 2. Plano, fim do teste, dono e status só mudam pela equipe Lotada (service role ou
--    SQL do painel). O dono da clínica continua editando nome, cor, logo, contato etc.
-- 3. Clínica nova só nasce pela função criar_clinica (já é assim no app); o insert
--    direto pela API sai.
-- 4. Só o dono da clínica cria ou altera outro dono.

create or replace function public.clinica_publica(_slug text default null)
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
  state text
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.name, c.slug, c.logo_url, c.primary_color, c.specialty,
         c.phone, c.address, c.city, c.state
  from public.clinics c
  where c.active
    and (_slug is null or c.slug = lower(trim(_slug)))
  order by c.created_at asc
  limit 1;
$$;

revoke execute on function public.clinica_publica(text) from public;
grant execute on function public.clinica_publica(text) to anon, authenticated, service_role;

drop policy if exists "Slug público leitura" on public.clinics;
drop policy if exists "Qualquer autenticado cria clínica" on public.clinics;

create or replace function public.proteger_plano_clinica()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Pedidos do app chegam como anon/authenticated. Service role, o SQL do painel e
  -- funções security definer (criar_clinica) passam direto.
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.plan := 'trial';
      new.trial_ends_at := now() + interval '14 days';
      new.active := true;
    elsif new.plan is distinct from old.plan
       or new.trial_ends_at is distinct from old.trial_ends_at
       or new.owner_id is distinct from old.owner_id
       or new.active is distinct from old.active then
      raise exception 'Plano, período de teste, dono e status da clínica só podem ser alterados pela equipe Lotada.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_plano_clinica on public.clinics;
create trigger proteger_plano_clinica
  before insert or update on public.clinics
  for each row execute function public.proteger_plano_clinica();

create or replace function public.proteger_dono_clinica()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  _clinic uuid := coalesce(new.clinic_id, old.clinic_id);
begin
  if current_user in ('anon', 'authenticated')
     and ((tg_op <> 'DELETE' and new.role = 'owner') or (tg_op <> 'INSERT' and old.role = 'owner'))
     and not public.has_clinic_role(_clinic, auth.uid(), array['owner'::clinic_role]) then
    raise exception 'Só o dono da clínica pode criar, alterar ou remover outro dono.'
      using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

drop trigger if exists proteger_dono_clinica on public.clinic_members;
create trigger proteger_dono_clinica
  before insert or update or delete on public.clinic_members
  for each row execute function public.proteger_dono_clinica();
