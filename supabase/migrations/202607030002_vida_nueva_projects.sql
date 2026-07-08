begin;

insert into public.properties (
  name,
  project_name,
  property_code,
  visit_duration_minutes,
  buffer_minutes,
  active
)
values
  ('Terranova La Florida', 'Terranova La Florida', 'TERRANOVA-LF', 30, 0, true),
  ('Vistanova 2, Santiago', 'Vistanova 2, Santiago', 'VISTANOVA2-STGO', 30, 0, true),
  ('Altanova, Macul', 'Altanova, Macul', 'ALTANOVA-MACUL', 30, 0, true)
on conflict (property_code) do update
set name = excluded.name,
    project_name = excluded.project_name,
    visit_duration_minutes = excluded.visit_duration_minutes,
    buffer_minutes = excluded.buffer_minutes,
    active = true;

insert into public.availability_rules (
  property_id,
  day_of_week,
  start_time,
  end_time,
  active
)
select
  p.id,
  schedule.day_of_week,
  schedule.start_time::time,
  schedule.end_time::time,
  true
from public.properties p
cross join (
  values
    (1, '09:00', '20:30'),
    (2, '09:00', '20:30'),
    (3, '09:00', '20:30'),
    (4, '09:00', '20:30'),
    (5, '09:00', '20:30')
) as schedule(day_of_week, start_time, end_time)
where p.property_code in ('TERRANOVA-LF', 'VISTANOVA2-STGO', 'ALTANOVA-MACUL')
  and not exists (
    select 1
    from public.availability_rules ar
    where ar.property_id = p.id
      and ar.day_of_week = schedule.day_of_week
      and ar.start_time = schedule.start_time::time
      and ar.end_time = schedule.end_time::time
  );

commit;
