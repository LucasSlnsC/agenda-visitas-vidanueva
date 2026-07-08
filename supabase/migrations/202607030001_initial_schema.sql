begin;

create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text,
  role text not null default 'admin' check (role = 'admin'),
  created_at timestamptz not null default now()
);

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  project_name text,
  address text,
  property_code text unique,
  visit_duration_minutes integer not null default 30 check (visit_duration_minutes between 5 and 480),
  buffer_minutes integer not null default 15 check (buffer_minutes between 0 and 240),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  day_of_week integer not null check (day_of_week between 0 and 6),
  start_time time not null,
  end_time time not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (start_time < end_time)
);

create table public.property_blackouts (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text,
  created_at timestamptz not null default now(),
  check (starts_at < ends_at)
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  public_code text not null unique,
  property_id uuid not null references public.properties(id),
  broker_name text not null,
  broker_email text not null,
  broker_phone text not null,
  brokerage_name text,
  attendee_count integer not null default 1 check (attendee_count between 1 and 100),
  notes text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  occupied_until timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled', 'completed', 'no_show')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (starts_at < ends_at and ends_at <= occupied_until),
  constraint bookings_no_overlap exclude using gist (
    property_id with =,
    tstzrange(starts_at, occupied_until, '[)') with &&
  ) where (status <> 'cancelled')
);

create table public.booking_audit_logs (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  performed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index bookings_starts_at_idx on public.bookings(starts_at);
create index bookings_property_status_idx on public.bookings(property_id, status);
create index bookings_broker_email_idx on public.bookings(lower(broker_email));
create index availability_property_day_idx on public.availability_rules(property_id, day_of_week) where active;
create index blackouts_range_idx on public.property_blackouts using gist(tstzrange(starts_at, ends_at, '[)'));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger properties_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

create trigger bookings_updated_at
before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.availability_rules enable row level security;
alter table public.property_blackouts enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_audit_logs enable row level security;

create policy "Admins manage profiles" on public.profiles
for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage properties" on public.properties
for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage availability" on public.availability_rules
for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage blackouts" on public.property_blackouts
for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins manage bookings" on public.bookings
for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "Admins read audit logs" on public.booking_audit_logs
for select to authenticated using (public.is_admin());
create policy "Admins create audit logs" on public.booking_audit_logs
for insert to authenticated with check (public.is_admin());

create or replace function public.public_create_booking(
  p_property_id uuid,
  p_date date,
  p_start_time time,
  p_broker_name text,
  p_broker_email text,
  p_broker_phone text,
  p_brokerage_name text,
  p_attendee_count integer,
  p_notes text
)
returns table (
  id uuid,
  public_code text,
  starts_at timestamptz,
  ends_at timestamptz,
  occupied_until timestamptz
)
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_property public.properties%rowtype;
  v_starts_at timestamptz;
  v_ends_at timestamptz;
  v_occupied_until timestamptz;
  v_code text;
  v_booking_id uuid;
begin
  select * into v_property
  from public.properties
  where properties.id = p_property_id and active = true
  for update;

  if not found then
    raise exception using errcode = 'P0001', message = 'PROPERTY_UNAVAILABLE';
  end if;

  v_starts_at := (p_date::text || ' ' || p_start_time::text)::timestamp at time zone 'America/Santiago';
  v_ends_at := v_starts_at + make_interval(mins => v_property.visit_duration_minutes);
  v_occupied_until := v_ends_at + make_interval(mins => v_property.buffer_minutes);

  if v_starts_at <= now() then
    raise exception using errcode = 'P0001', message = 'PAST_TIME';
  end if;

  if not exists (
    select 1
    from public.availability_rules ar
    where ar.property_id = p_property_id
      and ar.active = true
      and ar.day_of_week = extract(dow from (v_starts_at at time zone 'America/Santiago'))::integer
      and p_start_time >= ar.start_time
      and (v_occupied_until at time zone 'America/Santiago')::date = p_date
      and (v_occupied_until at time zone 'America/Santiago')::time <= ar.end_time
  ) then
    raise exception using errcode = 'P0001', message = 'OUTSIDE_AVAILABILITY';
  end if;

  if exists (
    select 1
    from public.property_blackouts pb
    where (pb.property_id is null or pb.property_id = p_property_id)
      and tstzrange(pb.starts_at, pb.ends_at, '[)') && tstzrange(v_starts_at, v_occupied_until, '[)')
  ) then
    raise exception using errcode = 'P0001', message = 'BLACKED_OUT';
  end if;

  if exists (
    select 1
    from public.bookings b
    where b.property_id = p_property_id
      and b.starts_at = v_starts_at
      and lower(b.broker_email) = lower(trim(p_broker_email))
      and b.status <> 'cancelled'
  ) then
    raise exception using errcode = 'P0001', message = 'DUPLICATE_BOOKING';
  end if;

  loop
    v_code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (select 1 from public.bookings b where b.public_code = v_code);
  end loop;

  begin
    insert into public.bookings (
      public_code, property_id, broker_name, broker_email, broker_phone,
      brokerage_name, attendee_count, notes, starts_at, ends_at, occupied_until
    ) values (
      v_code, p_property_id, trim(p_broker_name), lower(trim(p_broker_email)),
      trim(p_broker_phone), nullif(trim(p_brokerage_name), ''),
      p_attendee_count, nullif(trim(p_notes), ''), v_starts_at, v_ends_at, v_occupied_until
    ) returning bookings.id into v_booking_id;
  exception
    when exclusion_violation or unique_violation then
      raise exception using errcode = 'P0001', message = 'SLOT_TAKEN';
  end;

  insert into public.booking_audit_logs(booking_id, action, details)
  values (v_booking_id, 'created_publicly', jsonb_build_object('source', 'public_form'));

  return query
  select b.id, b.public_code, b.starts_at, b.ends_at, b.occupied_until
  from public.bookings b where b.id = v_booking_id;
end;
$$;

revoke all on function public.public_create_booking(uuid, date, time, text, text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.public_create_booking(uuid, date, time, text, text, text, text, integer, text) to service_role;


create or replace function public.admin_replace_availability(p_property_id uuid, p_rules jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception using errcode = '42501', message = 'NOT_AUTHORIZED';
  end if;
  if jsonb_typeof(p_rules) <> 'array' then
    raise exception using errcode = '22023', message = 'INVALID_RULES';
  end if;

  delete from public.availability_rules where property_id = p_property_id;
  insert into public.availability_rules(property_id, day_of_week, start_time, end_time, active)
  select
    p_property_id,
    (rule->>'dayOfWeek')::integer,
    (rule->>'startTime')::time,
    (rule->>'endTime')::time,
    coalesce((rule->>'active')::boolean, true)
  from jsonb_array_elements(p_rules) as rule;
end;
$$;

revoke all on function public.admin_replace_availability(uuid, jsonb) from public, anon;
grant execute on function public.admin_replace_availability(uuid, jsonb) to authenticated;

commit;
