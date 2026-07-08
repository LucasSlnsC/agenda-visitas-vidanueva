begin;

-- Ajuste solicitado para VidaNueva: visitas públicas en bloques continuos de 30 minutos.
update public.properties
set visit_duration_minutes = 30,
    buffer_minutes = 0,
    updated_at = now()
where property_code in ('TERRANOVA-LF', 'VISTANOVA2-STGO', 'ALTANOVA-MACUL');

-- No se agenda los domingos. Se eliminan reglas existentes para evitar disponibilidad accidental.
delete from public.availability_rules
where day_of_week = 0;

commit;
