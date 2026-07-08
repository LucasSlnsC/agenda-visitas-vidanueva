begin;

alter table public.profiles enable row level security;
alter table public.properties enable row level security;
alter table public.availability_rules enable row level security;
alter table public.property_blackouts enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_audit_logs enable row level security;

alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

revoke all on table public.profiles from anon;
revoke all on table public.properties from anon;
revoke all on table public.availability_rules from anon;
revoke all on table public.property_blackouts from anon;
revoke all on table public.bookings from anon;
revoke all on table public.booking_audit_logs from anon;

revoke truncate, references, trigger on table public.profiles from authenticated;
revoke truncate, references, trigger on table public.properties from authenticated;
revoke truncate, references, trigger on table public.availability_rules from authenticated;
revoke truncate, references, trigger on table public.property_blackouts from authenticated;
revoke truncate, references, trigger on table public.bookings from authenticated;
revoke update, delete, truncate, references, trigger on table public.booking_audit_logs from authenticated;

grant select, insert, update, delete on table public.profiles to authenticated;
grant select, insert, update, delete on table public.properties to authenticated;
grant select, insert, update, delete on table public.availability_rules to authenticated;
grant select, insert, update, delete on table public.property_blackouts to authenticated;
grant select, insert, update, delete on table public.bookings to authenticated;
grant select, insert on table public.booking_audit_logs to authenticated;

alter function public.is_admin() set search_path = public;
alter function public.public_create_booking(uuid, date, time, text, text, text, text, integer, text)
  set search_path = public, extensions;
alter function public.admin_replace_availability(uuid, jsonb) set search_path = public;

revoke all on function public.is_admin() from public, anon;
revoke all on function public.public_create_booking(uuid, date, time, text, text, text, text, integer, text)
  from public, anon, authenticated;
revoke all on function public.admin_replace_availability(uuid, jsonb) from public, anon;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.public_create_booking(uuid, date, time, text, text, text, text, integer, text)
  to service_role;
grant execute on function public.admin_replace_availability(uuid, jsonb) to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.bookings'::regclass
      and conname = 'bookings_no_overlap'
      and contype = 'x'
  ) then
    raise exception 'Falta la restricción bookings_no_overlap';
  end if;
end;
$$;

commit;
