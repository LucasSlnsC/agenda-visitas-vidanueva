# Instalación y operación

## Requisitos

- Node.js vigente compatible con Next.js 16.
- Una cuenta gratuita de Supabase.
- Una cuenta gratuita de Cloudflare para el despliegue.
- Una cuenta de EmailJS para enviar correos automáticos.

## Desarrollo local

1. Ejecuta `npm install`.
2. Copia `.env.example` a `.env.local`.
3. Crea y configura Supabase según `docs/SUPABASE_SETUP.md`.
4. Completa como mínimo:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
5. Ejecuta `npm run dev`.
6. Abre `http://localhost:3000/reservar` y `http://localhost:3000/admin/login`.

Antes de publicar ejecuta `npm run lint`, `npm run test` y `npm run build`.

## Proyectos iniciales

La migración `202607030002_vida_nueva_projects.sql` crea Terranova La Florida, Vistanova 2, Santiago y Altanova, Macul, con horarios iniciales de lunes a viernes de 09:00 a 20:30 para ofrecer ?ltima hora de inicio a las 20:00. Puedes ajustar esos rangos desde el panel.

## Agregar proyectos

Entra al panel, abre **Proyectos** y selecciona **Nuevo proyecto**. Define nombre, proyecto, dirección, código único, duración y margen. Luego usa **Configurar horarios**. Un proyecto necesita estar activo y tener al menos un rango semanal para aparecer con horas reservables.

## Configurar EmailJS

1. Crea un servicio de correo en EmailJS.
2. Crea dos templates: uno para administración y otro para broker.
3. Configura `EMAILJS_SERVICE_ID`, `EMAILJS_PUBLIC_KEY`, `EMAILJS_PRIVATE_KEY`, `EMAILJS_ADMIN_TEMPLATE_ID`, `EMAILJS_BROKER_TEMPLATE_ID` y `ADMIN_NOTIFICATION_EMAIL`.
4. Reserva una visita y comprueba el correo de la administradora, el correo del broker y los registros del servidor.
5. Para cambiar el destino de alertas, modifica `ADMIN_NOTIFICATION_EMAIL` y reinicia o vuelve a desplegar.

La reserva funciona aunque EmailJS no está configurado o el envío falle. Consulta `docs/EMAILJS_SETUP.md` para los nombres exactos de variables de template.

## Turnstile opcional

Crea un widget en Cloudflare Turnstile y configura las dos variables:

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
- `TURNSTILE_SECRET_KEY`

Si ambas quedan vacías, el MVP funciona sin captcha. No configures solo una de ellas.
