# Emails de acceso del panel

Supabase manda estos emails (recuperar contraseña, invitaciones, etc.), pero los envía por Resend vía SMTP. Cada plantilla se pega a mano en Supabase.

## 1. Enviar por Resend

En Supabase: **Authentication → Emails → SMTP Settings**, activar *Custom SMTP*:

| Campo | Valor |
|---|---|
| Sender email | `hola@tiempoymarca.ar` (el mismo dominio verificado en Resend) |
| Sender name | `Tiempo & Marca` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | una API key de Resend con permiso de envío |

Con SMTP propio, además, se levanta el límite de pocos emails por hora que trae Supabase.

## 2. Plantillas

En **Authentication → Emails → Templates**, para cada una: copiar el asunto y pegar el contenido del archivo en *Message body*.

| Plantilla de Supabase | Asunto | Archivo |
|---|---|---|
| Reset password | Elegí una contraseña nueva | `recovery.html` |
| Invite user | Te sumaron al panel de Tiempo & Marca | `invite.html` |
| Confirm signup | Confirmá tu email | `confirmation.html` |
| Change email address | Confirmá tu email nuevo | `email-change.html` |

Magic link y Reauthentication no se usan.

Los links llevan a `/auth/confirm` con `token_hash`, así funcionan aunque el email se abra en otro dispositivo.

## 3. URLs

En **Authentication → URL Configuration**:

- **Site URL:** `https://www.tiempoymarca.ar`. Los links de los emails usan esta dirección, así que siempre llevan al sitio publicado, aunque el pedido se haya hecho desde localhost.
- **Redirect URLs:** `https://www.tiempoymarca.ar/auth/confirm` y `http://localhost:3000/auth/confirm`.
