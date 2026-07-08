-- Datos opcionales solo para desarrollo. No ejecutar automáticamente en producción.
insert into public.properties (
  name, project_name, address, property_code, visit_duration_minutes, buffer_minutes
) values (
  'Departamento 604', 'Edificio Parque Central', 'Av. Ejemplo 1234, Santiago', 'D604', 30, 0
) on conflict (property_code) do nothing;

insert into public.availability_rules(property_id, day_of_week, start_time, end_time)
select p.id, d.day, d.start_time::time, d.end_time::time
from public.properties p
cross join (values
  (1, '09:00', '20:30'),
  (2, '09:00', '20:30'),
  (3, '09:00', '20:30'),
  (4, '09:00', '20:30'),
  (5, '09:00', '20:30')
) as d(day, start_time, end_time)
where p.property_code = 'D604'
  and not exists (
    select 1 from public.availability_rules ar
    where ar.property_id = p.id and ar.day_of_week = d.day
      and ar.start_time = d.start_time::time and ar.end_time = d.end_time::time
  );
