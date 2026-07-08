# Configurar EmailJS

La app usa EmailJS para enviar dos correos automáticos cuando se registra una reserva:

1. Al correo de administración definido en `ADMIN_NOTIFICATION_EMAIL`.
2. Al correo del broker ingresado en el formulario.

## Variables necesarias

Configura estas variables en `.env.local` y luego en Cloudflare Workers:

```env
EMAILJS_SERVICE_ID=
EMAILJS_PUBLIC_KEY=
EMAILJS_PRIVATE_KEY=
EMAILJS_ADMIN_TEMPLATE_ID=
EMAILJS_BROKER_TEMPLATE_ID=
ADMIN_NOTIFICATION_EMAIL=njerez@vidanueva.cl
```

No uses `NEXT_PUBLIC_` para estas variables. El envío se realiza desde rutas de servidor.

## Template para broker

Crea un template en EmailJS para la confirmación al broker y usa su ID en `EMAILJS_BROKER_TEMPLATE_ID`.

Configura el campo destinatario del template como:

```text
{{to_email}}
```

Variables disponibles:

```text
subject
broker_name
broker_email
broker_phone
broker
project_name
address
visit_date
visit_time
visit_datetime
apartments
lock_code
attendee_count
notes
```

Ejemplo de contenido:

```text
Hola {{broker_name}},

Tu visita fue registrada correctamente.

Proyecto: {{project_name}}
Fecha: {{visit_date}}
Hora: {{visit_time}}
Departamentos a revisar: {{apartments}}
Clave del candado: {{lock_code}}
```

## Template para administración

Crea otro template para la administradora y usa su ID en `EMAILJS_ADMIN_TEMPLATE_ID`.

Destinatario:

```text
{{to_email}}
```

Ejemplo de contenido:

```text
Nueva visita reservada

Proyecto: {{project_name}}
Fecha: {{visit_date}}
Hora: {{visit_time}}
Broker: {{broker_name}}
Correo: {{broker_email}}
Teléfono: {{broker_phone}}
Empresa/Broker: {{broker}}
Números de asistentes: {{attendee_count}}
Observaciones / Datos Cliente: {{notes}}
Departamentos: {{apartments}}
Clave candado: {{lock_code}}
```

## Importante

Si EmailJS no está configurado o falla, la reserva se guarda igual. El error se registra en consola y no se muestra la clave privada al navegador.
