begin;

-- Ajuste solicitado: bloques visibles cada 30 minutos y ?ltima hora de inicio a las 20:00.
update public.properties
set visit_duration_minutes = 30,
    buffer_minutes = 0,
    updated_at = now()
where property_code in ('TERRANOVA-LF', 'VISTANOVA2-STGO', 'ALTANOVA-MACUL');

-- Reemplaza las reglas base de lunes a viernes para los proyectos VidaNueva.
delete from public.availability_rules ar
using public.properties p
where ar.property_id = p.id
  and p.property_code in ('TERRANOVA-LF', 'VISTANOVA2-STGO', 'ALTANOVA-MACUL')
  and ar.day_of_week between 1 and 5;

insert into public.availability_rules(property_id, day_of_week, start_time, end_time, active)
select p.id, schedule.day_of_week, '09:00'::time, '20:30'::time, true
from public.properties p
cross join (values (1), (2), (3), (4), (5)) as schedule(day_of_week)
where p.property_code in ('TERRANOVA-LF', 'VISTANOVA2-STGO', 'ALTANOVA-MACUL');

-- Mantiene domingos sin disponibilidad.
delete from public.availability_rules
where day_of_week = 0;

commit;
