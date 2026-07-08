# Configuración de Supabase

## Crear el proyecto

1. En Supabase crea un proyecto y guarda una contraseña de base de datos robusta.
2. En **Project Settings > API** copia la URL, la clave pública (anon/publishable) y la clave `service_role`.
3. Colócalas en `.env.local`. La clave `service_role` es privada y nunca debe llevar prefijo `NEXT_PUBLIC_`.

## Ejecutar migraciones

Opción Dashboard:

1. Abre **SQL Editor**.
2. Ejecuta `supabase/migrations/202607030001_initial_schema.sql`.
3. Ejecuta `supabase/migrations/202607030002_vida_nueva_projects.sql`.
4. Verifica en **Table Editor** que existan las seis tablas y las proyectos Terranova La Florida, Vistanova 2, Santiago y Altanova, Macul.

Opción CLI:

```bash
supabase link --project-ref TU_PROJECT_REF
supabase db push
```

La primera migración activa `btree_gist`, RLS, políticas, índices, la restricción de exclusión y las funciones transaccionales. La segunda crea los tres proyectos VidaNueva con horarios iniciales de lunes a viernes. No agregues políticas públicas de lectura: las rutas públicas usan exclusivamente el servidor.

## Crear el primer administrador

No hay registro público. Hazlo manualmente:

1. Ve a **Authentication > Users > Add user**.
2. Crea el usuario con correo confirmado y contraseña robusta.
3. Abre `supabase/admin/create_first_admin.sql`.
4. Reemplaza `REEMPLAZAR_CON_CORREO_ADMIN` y ejecútalo en SQL Editor.
5. Confirma que la consulta final devuelve una fila con rol `admin`.

Crear solo el usuario de Auth no basta: también debe existir su fila en `profiles`.

## Datos semilla opcionales

Para desarrollo puedes ejecutar `supabase/seed.sql`. Crea el ejemplo Departamento 604 y horarios de lunes a viernes. No ejecutes semillas en producción si no deseas esos datos.

## Comprobaciones

- Un visitante anónimo no debe poder consultar tablas mediante la API de Supabase.
- El administrador autenticado debe poder gestionar datos.
- Una segunda reserva cruzada para la misma proyecto debe fallar con la restricción `bookings_no_overlap`.

- `supabase/migrations/202607080001_half_hour_slots_until_20.sql`: ajusta los proyectos a bloques de 30 minutos hasta las 20:00.
