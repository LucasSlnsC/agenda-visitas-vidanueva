-- Limpieza para dejar la aplicación lista para producción/GitHub.
-- Ejecutar manualmente en Supabase SQL Editor cuando quieras borrar datos de prueba.
--
-- Borra:
-- - reservas creadas durante pruebas
-- - auditorías asociadas a esas reservas
-- - bloqueos manuales de agenda creados durante pruebas
--
-- Conserva:
-- - proyectos
-- - horarios de disponibilidad
-- - usuarios administradores
-- - perfiles de administradores

begin;

delete from public.booking_audit_logs;
delete from public.bookings;
delete from public.property_blackouts;

commit;
