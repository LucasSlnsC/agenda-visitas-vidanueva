# Agenda de Visitas

Aplicación web VidaNueva para reservar y administrar visitas inmobiliarias en Terranova La Florida, Vistanova II y AltaNova. Incluye reserva pública sin cuenta, panel privado para administradoras, prevención transaccional de solapamientos, calendario, bloqueos, CSV y correos automáticos por EmailJS.

## Tecnologías

Next.js App Router con TypeScript estricto, Tailwind CSS, Supabase Auth/PostgreSQL, Zod, React Hook Form, FullCalendar, EmailJS vía API REST, Vitest y Cloudflare Workers mediante OpenNext.

## Inicio rápido

1. Copia `.env.example` como `.env.local`.
2. Configura Supabase siguiendo [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md).
3. Instala y ejecuta:

```bash
npm install
npm run dev
```

Abre `http://localhost:3000/reservar`. El panel está en `/admin/login`.

## Comandos

- `npm run dev`: desarrollo local.
- `npm run lint`: análisis estático.
- `npm run test`: pruebas unitarias.
- `npm run build`: compilación Next.js.
- `npm run preview`: vista previa en el runtime de Workers.
- `npm run deploy`: compilación OpenNext y despliegue con Wrangler a Cloudflare Workers.

## Documentación

- [Instalación completa](docs/SETUP.md)
- [Configuración de Supabase](docs/SUPABASE_SETUP.md)
- [Configuración de EmailJS](docs/EMAILJS_SETUP.md)
- [Despliegue en Cloudflare Workers](docs/DEPLOY_CLOUDFLARE.md)
- [Modelo de seguridad](docs/SECURITY.md)

Los tres proyectos se crean mediante `supabase/migrations/202607030002_vida_nueva_projects.sql`. Los datos de `supabase/seed.sql` son opcionales y solo para desarrollo. No hay credenciales reales ni datos ficticios cargados automáticamente en producción.
