# App para profes y alumnos: notas técnicas

Estado: en discusión. No hay código escrito.

- Idea, funciones y etapas: https://claude.ai/artifact/5NTxNZGRs6MUXWUZAaKv5Z (es la versión que manda)
- Screens: https://claude.ai/artifact/PBfS4ETgGZ1peX1ndFHzZ4

## Alcance decidido

- Empieza con alumnos a distancia. La primera etapa es la carga de alumnos.
- La app no cobra: el alumno avisa y el profe anota.
- Las capturas son fotos adjuntas. No se leen con IA.
- El ritmo que sale del test de 2000 m es una sugerencia: el profe la confirma o escribe otro.
- Presenciales: el profe toma lista. Los ritmos son opcionales.
- Fuera: facturación electrónica, Garmin, Strava y WhatsApp automático.

## Etapas

1. Carga de alumnos
2. Planes y link del alumno
3. Carga del alumno, tablero y estados
4. Registro de pagos
5. Presenciales y eventos

## Base técnica

- Mismo proyecto: Next.js, Vercel, Supabase y Resend. Rutas `/app` (profes) y `/a/<código>` (alumnos), sin indexar.
- Tablas por etapa:
  1. profes, alumnos, tests
  2. bloques, entrenamientos, plantillas
  3. cargas, capturas (almacenamiento privado)
  4. pagos
  5. clases, asistencias, eventos, inscripciones
- Link del alumno: código largo imposible de adivinar, que se puede anular. El servidor lo valida y devuelve solo los datos de ese alumno.
- Ritmo sugerido: reutiliza `lib/tools/intensity.ts`. Se guarda el valor que confirmó el profe, no solo el porcentaje.

## A resolver antes de cargar alumnos reales

- Supabase en plan pago: el gratuito se pausa por inactividad.
- Roles: las políticas actuales de `leads` dejan que cualquier usuario autenticado lea y borre. Cambiarlo antes de crear más usuarios.
- Consentimiento para datos de salud (Ley 25.326) y actualización de `/privacidad`.
