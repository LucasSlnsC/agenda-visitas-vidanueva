# Despliegue en Cloudflare Workers con OpenNext

El destino es **Cloudflare Workers**, no Cloudflare Pages. Las rutas de servidor, Auth y APIs se empaquetan con `@opennextjs/cloudflare`.

> Compatibilidad: se mantiene `middleware.ts` porque OpenNext 1.20.1 aún no admite el runtime Node.js de `proxy.ts` en Next.js 16. La advertencia de deprecación de Next es esperada; no lo renombres hasta que OpenNext anuncie soporte para Node Middleware.

## Preparación

1. Ejecuta `npm install`.
2. Autentica Wrangler con `npx wrangler login`.
3. Revisa el nombre `agenda-de-visitas` en `wrangler.jsonc`.
4. Configura los secretos del Worker, por ejemplo:

```bash
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put EMAILJS_PRIVATE_KEY
npx wrangler secret put TURNSTILE_SECRET_KEY
```

5. Agrega también las variables no secretas en Cloudflare (Settings > Variables and Secrets):

- `NEXT_PUBLIC_APP_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `EMAILJS_SERVICE_ID`
- `EMAILJS_PUBLIC_KEY`
- `EMAILJS_ADMIN_TEMPLATE_ID`
- `EMAILJS_BROKER_TEMPLATE_ID`
- `ADMIN_NOTIFICATION_EMAIL`
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`

Las variables `NEXT_PUBLIC_*` deben estar disponibles durante la compilación. En CI configúralas también en el entorno del comando de build.

## Validar y desplegar

```bash
npm run lint
npm run test
npm run build
npm run preview
npm run deploy
```

`npm run deploy` ejecuta el build de OpenNext y luego despliega mediante Wrangler. `wrangler.jsonc` activa `nodejs_compat` y apunta a `.open-next/worker.js`.

## Dominio propio

1. Abre el Worker en Cloudflare.
2. Ve a **Settings > Domains & Routes > Add > Custom Domain**.
3. Elige un dominio administrado en tu cuenta.
4. Actualiza `NEXT_PUBLIC_APP_URL` con HTTPS y vuelve a desplegar.
5. Si usas EmailJS con un correo propio, revisa en EmailJS que el servicio de correo está autorizado y funcionando.

Para CI con GitHub/GitLab, usa el comando de build `npm run deploy` y configura las mismas variables en el entorno seguro del proyecto.
