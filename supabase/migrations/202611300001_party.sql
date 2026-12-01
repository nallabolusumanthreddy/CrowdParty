begin;

create table public.party_session (
  id boolean primary key default true check (id),
  round integer not null default 1,
  status text not null default 'waiting' check (status in ('waiting','running','paused','reveal')),
  remaining_ms integer not null default 1500000 check (remaining_ms between 0 and 1500000),
  deadline timestamptz,
  reveal_at timestamptz,
  check ((status = 'running') = (deadline is not null)),
  check ((status = 'reveal') = (reveal_at is not null))
);
insert into public.party_session default values;

create table public.party_hosts (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.party_teams (
  id uuid primary key default gen_random_uuid(),
  token_hash text unique not null,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  side text not null check (side in ('pink','blue')),
  stage integer not null default 0 check (stage between 0 and 5),
  question integer not null default 0 check (question >= 0),
  memory_until integer,
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  advanced_at timestamptz
);
create unique index party_teams_name on public.party_teams (lower(name));

alter table public.party_session enable row level security;
alter table public.party_teams enable row level security;
alter table public.party_hosts enable row level security;
revoke all on public.party_session, public.party_teams, public.party_hosts from public, anon, authenticated;
grant select (user_id) on public.party_hosts to authenticated;
create policy party_hosts_read_self on public.party_hosts for select to authenticated using (user_id = (select auth.uid()));

-- Public standings and private team details share a single database snapshot.
create function public.party_snapshot(p_token text default null) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'party', to_jsonb(s) - 'id',
    'serverNow', statement_timestamp(),
    'teams', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'side', side, 'stage', stage)
      order by stage desc, (case when stage > 0 then advanced_at else created_at end), id)
      from public.party_teams), '[]'::jsonb),
    'team', (select to_jsonb(t) - 'token_hash' - 'created_at' - 'advanced_at'
      from public.party_teams t where t.token_hash = p_token)
  ) from public.party_session s where s.id;
$$;

create function public.party_join(p_token text, p_name text, p_side text) returns void
language plpgsql set search_path = '' as $$
declare s public.party_session;
begin
  select * into s from public.party_session where id for share;
  if s.status = 'reveal' or (s.status = 'running' and s.deadline <= clock_timestamp()) then
    raise exception 'Registration is closed' using errcode = 'P0001';
  end if;
  insert into public.party_teams(token_hash, name, side) values (p_token, btrim(p_name), p_side)
  on conflict (token_hash) do nothing;
end;
$$;

-- Remaining time is the game clock, so pausing also freezes picture study.
create function public.party_progress(p_token text, p_round integer, p_revision integer, p_study boolean)
returns void language plpgsql set search_path = '' as $$
declare
  s public.party_session;
  t public.party_teams;
  remaining integer;
  last_question integer;
begin
  select * into s from public.party_session where id for share;
  select * into t from public.party_teams where token_hash = p_token for update;
  if not found or s.round <> p_round or t.revision <> p_revision or t.stage >= 5
    or s.status <> 'running' or s.deadline <= clock_timestamp() then
    raise exception 'Game changed' using errcode = 'P0001';
  end if;
  remaining := ceil(extract(epoch from (s.deadline - clock_timestamp())) * 1000);
  if remaining <= 0 then raise exception 'Game changed' using errcode = 'P0001'; end if;
  if p_study then
    if t.stage <> 3 or t.memory_until < remaining then
      raise exception 'Game changed' using errcode = 'P0001';
    end if;
    update public.party_teams set question = 0, memory_until = remaining - 15000, revision = revision + 1 where id = t.id;
    return;
  end if;
  if t.stage = 3 and (t.memory_until is null or t.memory_until < remaining) then
    raise exception 'Game changed' using errcode = 'P0001';
  end if;
  last_question := (array[3,4,2,2,0])[t.stage + 1];
  if t.question = last_question then
    update public.party_teams set stage = stage + 1, question = 0, revision = revision + 1,
      advanced_at = clock_timestamp() where id = t.id;
  else
    update public.party_teams set question = question + 1, revision = revision + 1 where id = t.id;
  end if;
end;
$$;

create function public.party_control(p_user uuid, p_action text) returns void
language plpgsql set search_path = '' as $$
declare s public.party_session; current_time_at timestamptz;
begin
  if not exists (select 1 from public.party_hosts where user_id = p_user) then
    raise exception 'Host access required' using errcode = '42501';
  end if;
  select * into s from public.party_session where id for update;
  current_time_at := clock_timestamp();
  if p_action = 'start' and s.status in ('waiting','paused') and s.remaining_ms > 0 then
    update public.party_session set status = 'running', deadline = current_time_at + s.remaining_ms * interval '1 millisecond' where id;
  elsif p_action = 'pause' and s.status = 'running' and s.deadline > current_time_at then
    update public.party_session set status = 'paused', deadline = null,
      remaining_ms = ceil(extract(epoch from (s.deadline - current_time_at)) * 1000) where id;
  elsif p_action = 'reset' then
    delete from public.party_teams;
    update public.party_session set round = round + 1, status = 'waiting', remaining_ms = 1500000, deadline = null, reveal_at = null where id;
  elsif p_action = 'reveal' and s.status <> 'reveal' then
    update public.party_session set status = 'reveal', deadline = null, remaining_ms = 0,
      reveal_at = current_time_at + interval '5 seconds' where id;
  else
    raise exception 'This control is unavailable' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.party_snapshot(text), public.party_join(text,text,text),
  public.party_progress(text,integer,integer,boolean), public.party_control(uuid,text) from public, anon, authenticated;
grant execute on function public.party_snapshot(text), public.party_join(text,text,text),
  public.party_progress(text,integer,integer,boolean), public.party_control(uuid,text) to service_role;
grant select on public.party_session, public.party_hosts to service_role;
grant select, insert, update, delete on public.party_teams to service_role;
grant update on public.party_session to service_role;
commit;
