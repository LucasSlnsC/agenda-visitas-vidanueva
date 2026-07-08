-- 1. En Supabase Dashboard vaya a Authentication > Users > Add user.
-- 2. Cree el usuario con correo confirmado y una contraseña robusta.
-- 3. Reemplace el correo de abajo y ejecute este bloque en SQL Editor.
-- Este script NO crea usuarios de Auth ni contiene contraseñas.

insert into public.profiles (id, full_name, email, role)
select id, 'Administradora', email, 'admin'
from auth.users
where email = 'nicolejerezcrisostomo6@gmail.com'
on conflict (id) do update
set full_name = excluded.full_name,
    email = excluded.email,
    role = 'admin';

-- Debe devolver exactamente una fila.
select id, full_name, email, role
from public.profiles
where email = 'nicolejerezcrisostom6@gmail.com';
