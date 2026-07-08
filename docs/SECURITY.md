# Seguridad

## Límites de confianza

El navegador solo recibe `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y, opcionalmente, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.

`SUPABASE_SERVICE_ROLE_KEY`, `EMAILJS_PRIVATE_KEY` y `TURNSTILE_SECRET_KEY` son secretos exclusivos del servidor. Los módulos que los usan incluyen `server-only` y no se importan desde componentes cliente.

Todas las tablas tienen RLS. `anon` no posee privilegios directos sobre perfiles, proyectos, horarios, bloqueos, reservas ni auditorías. Las rutas administrativas validan la sesión con Supabase Auth y exigen `profiles.role = 'admin'`.

## Reserva pública

`POST /api/public/bookings` aplica:

- Zod estricto, longitudes máximas y rechazo de campos inesperados;
- control de origen;
- honeypot `website` y tiempo mínimo de tres segundos;
- correo y teléfono válidos;
- Turnstile opcional verificado exclusivamente en servidor;
- proyecto activa, regla semanal y bloqueos globales o por proyecto;
- cálculo de inicio, término y margen exclusivamente en servidor;
- función SQL transaccional y exclusion constraint como defensa final.

Las APIs públicas no devuelven datos de brokers ni información de otras reservas.

## Cabeceras

Next.js configura CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` y HSTS en producción.

La CSP no contiene `unsafe-eval` en producción. Solo se habilita durante desarrollo porque el recargado de Next.js lo necesita. `unsafe-inline` se mantiene para hidratación de Next.js, estilos y Turnstile; no habilita evaluación dinámica.

## Rate limiting en Cloudflare

Configura reglas por IP en **Security > WAF > Rate limiting rules**:

1. `http.request.method eq "POST" and http.request.uri.path eq "/api/public/bookings"`: máximo recomendado 10 solicitudes por minuto.
2. `http.request.uri.path eq "/api/auth/login"`: máximo recomendado 5 solicitudes por minuto.
3. Si se agrega recuperación de contraseña, crea otra regla de 5 solicitudes por minuto para esa ruta.

Usa acción **Block** o **Managed Challenge**. El proyecto no incluye actualmente una ruta de recuperación de contraseña.

## Operación segura

- No subas `.env.local`, `.dev.vars` ni secretos al repositorio.
- Ejecuta también `202607040001_security_hardening.sql` en Supabase.
- Rota inmediatamente una clave expuesta.
- Usa contraseña robusta y MFA para las cuentas administrativas.
- Revisa periódicamente `booking_audit_logs`.
- Ejecuta lint, pruebas, build y `npm audit --omit=dev` antes de desplegar.
- Restringe quién puede modificar variables en Cloudflare y Supabase.

Las respuestas HTTP nunca incluyen stack traces ni errores internos de PostgreSQL o Supabase.
