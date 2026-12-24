-- Planes de entrenamiento: el profe los arma en el panel y el alumno los ve en su link personal.

-- 1. Link personal del alumno (/mi-plan/<codigo>). Código aleatorio y largo: el link muestra
--    datos del alumno, así que no tiene que poder adivinarse. Lo genera y cambia el servidor
--    (no se edita desde el panel con la sesión del profe).
alter table public.alumnos
  add column if not exists plan_codigo text unique check (plan_codigo ~ '^[A-Za-z0-9_-]{20,40}$');

comment on column public.alumnos.plan_codigo is
  'Código del link personal /mi-plan/<codigo>. Se cambia desde la ficha si se compartió por error.';

-- 2. Planes. Las semanas y sus sesiones van en un JSON: el editor guarda el plan entero de una vez.
--    Cada semana y cada sesión llevan su propio id (uuid) para engancharles el feedback después.
--    Forma: [{ id, nota, sesiones: [{ id, dia, tipo, trabajo, indicacion, km, guia_id }] }]
create table if not exists public.planes (
  id uuid primary key default gen_random_uuid(),
  alumno_id uuid not null references public.alumnos (id) on delete cascade,
  creado_por uuid references public.profes (id) on delete set null,
  nombre text not null check (char_length(nombre) between 1 and 60),
  desde date not null,
  dias_modo text not null default 'libres' check (dias_modo in ('libres', 'fijos')),
  semanas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(semanas) = 'array' and jsonb_array_length(semanas) <= 16),
  estado text not null default 'borrador' check (estado in ('borrador', 'enviado')),
  enviado_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.planes.dias_modo is
  'libres: las sesiones son Día I, Día II… (el alumno las acomoda). fijos: lunes a domingo.';
comment on column public.planes.estado is
  'borrador: solo lo ve el equipo. enviado: aparece en el link del alumno.';

create index if not exists planes_alumno_desde on public.planes (alumno_id, desde desc);

create or replace function public.planes_antes_de_editar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  new.creado_por := old.creado_por;
  new.alumno_id := old.alumno_id;
  return new;
end;
$$;

drop trigger if exists planes_antes_de_editar on public.planes;
create trigger planes_antes_de_editar
  before update on public.planes
  for each row execute function public.planes_antes_de_editar();

revoke execute on function public.planes_antes_de_editar() from public, anon, authenticated;

alter table public.planes enable row level security;

drop policy if exists "El admin y los profes del alumno ven sus planes" on public.planes;
create policy "El admin y los profes del alumno ven sus planes"
  on public.planes for select to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id));

drop policy if exists "El admin y los profes del alumno crean planes" on public.planes;
create policy "El admin y los profes del alumno crean planes"
  on public.planes for insert to authenticated
  with check (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id));

drop policy if exists "El admin y los profes del alumno editan planes" on public.planes;
create policy "El admin y los profes del alumno editan planes"
  on public.planes for update to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id))
  with check (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id));

drop policy if exists "El admin y los profes del alumno borran planes" on public.planes;
create policy "El admin y los profes del alumno borran planes"
  on public.planes for delete to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id));

revoke all on table public.planes from anon, authenticated;
grant select, insert, delete on table public.planes to authenticated;
grant update (nombre, desde, dias_modo, semanas, estado, enviado_at) on table public.planes to authenticated;

-- 3. Guías del equipo: instructivos que se enganchan a las sesiones (pasadas, fondos…).
--    Las ven todos los profes; las edita el admin. Al alumno le llegan por el servidor.
create table if not exists public.guias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null check (char_length(titulo) between 1 and 80),
  contenido text not null default '' check (char_length(contenido) <= 20000),
  orden smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.guias.contenido is
  'Texto simple: "## " título, "- " viñeta, **negrita**. Una línea en blanco separa párrafos.';

create or replace function public.guias_antes_de_editar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists guias_antes_de_editar on public.guias;
create trigger guias_antes_de_editar
  before update on public.guias
  for each row execute function public.guias_antes_de_editar();

revoke execute on function public.guias_antes_de_editar() from public, anon, authenticated;

alter table public.guias enable row level security;

drop policy if exists "Los profes ven las guías" on public.guias;
create policy "Los profes ven las guías"
  on public.guias for select to authenticated
  using (public.es_profe_activo());

drop policy if exists "El admin crea guías" on public.guias;
create policy "El admin crea guías"
  on public.guias for insert to authenticated
  with check (public.es_admin_activo());

drop policy if exists "El admin edita guías" on public.guias;
create policy "El admin edita guías"
  on public.guias for update to authenticated
  using (public.es_admin_activo())
  with check (public.es_admin_activo());

drop policy if exists "El admin borra guías" on public.guias;
create policy "El admin borra guías"
  on public.guias for delete to authenticated
  using (public.es_admin_activo());

revoke all on table public.guias from anon, authenticated;
grant select, insert, delete on table public.guias to authenticated;
grant update (titulo, contenido, orden) on table public.guias to authenticated;

-- 4. Guías iniciales, con el texto de los instructivos que ya mandan los profes.
--    Solo se cargan si todavía no hay ninguna.
insert into public.guias (titulo, orden, contenido)
select titulo, orden, contenido
from (values
  ('Glosario', 1, $g$- **EC:** Entrada en calor
- **VC:** Vuelta a la calma

Siempre las pausas o ritmos suaves aparecen entre paréntesis.$g$),

  ('Pasadas', 2, $g$## Entrada en calor
- 2km de trote continuo a ritmo cómodo
- Movilidad articular y elongación dinámica
- Estiradas (3 x 100 m): recuperar 1 minuto entre cada una y correr al 80% de tu velocidad máxima. Son un punto medio entre el trote suave y la velocidad. Ayudan a "cambiar el aire" antes de comenzar las pasadas. Son un buen momento para concentrarse en correr "lindo", "ágil", "suelta".

## Trabajo principal
Ejemplo: 2km EC + **2 bloques de 5x200 (Pausas 1' y 2')** + 1km VC
- 2 bloques de 5 pasadas de 200 mts.
- Entre las pasadas la pausa es de 1' y entre bloques 2'.
- Las pausas son sin hacer NADA, a menos que algún entrenamiento especifique caminar o trotar suave.
- Podés hacerlas en la pista, o alrededor del parque (que está medido cada 100 mts).

## Objetivos
- Registrar **el tiempo de cada pasada individual**, no el total del trabajo.
- Siempre empezar de manera conservadora para completar todo el entrenamiento. De a poquito vamos a ir encontrando los ritmos.

## Vuelta a la calma
- 1km de **trote suave** para aflojar.$g$),

  ('Fondos', 3, $g$Son los trotes continuos **más largos de la semana**.
- Ritmo cómodo y sostenido.
- No deben hacerse como si fueran una carrera.
- La intensidad debe ser **media - baja**.
- Algunas semanas vamos a trabajar por kilómetros y otras por **tiempo**.
- Si dice **"Opcional progresivos los últimos ___km"** significa que si te sentís cómodo y sin cansancio de la semana, podés aumentar la intensidad. Por ejemplo, si venís a 7'10, llegar hasta 6'40 aprox. (Nunca nada exagerado).$g$),

  ('Cambio de ritmo', 4, $g$Un trabajo **continuo, sin pausas**, que implica alternar velocidades.

Ejemplo: **2km EC + 2x1000 (1000) + 1km VC = 6KM**

2 km EC + 1000 mts rápido + (1000 mts suave) + 1000 mts rápido + 1 km VC = **6 km continuos**
- **2 km EC:** a ritmo cómodo, para entrar en calor.
- **1000 mts rápido:** aumentar el ritmo, buscando una intensidad exigente pero controlada.
- **1000 mts suave:** bajar el ritmo para recuperar, sin detenerse.
- **1000 mts rápido:** volver a aumentar el ritmo.
- **1 km VC:** muy suave, para terminar el entrenamiento y volver a la calma.

## Importante
Conviene ser conservador en el **primer bloque rápido**, ya que es un entrenamiento exigente.
- A diferencia de los días de pasadas, acá es todo el entrenamiento continuo de principio a fin. Te sugiero entonces hacer elongación y movilidad previa.

## ¿Cómo hacerlo en cinta?
Si realizás el entrenamiento en cinta, respetá las mismas distancias y alternancias, guiándote por los ritmos que te indica tu plan.

**Último bloque rápido:** si te sentís bien, podés levantar un poco más el ritmo en este segundo bloque, según tus sensaciones, sin perder el control ni la técnica.

Recordá que no hay pausas entre bloques: simplemente vas modificando la velocidad de la cinta y continuás corriendo.$g$),

  ('Aclaraciones generales', 5, $g$- Podés escribirle a tu profe siempre que tengas alguna duda sobre un entrenamiento.
- Los progresivos indicados en los fondos son opcionales. Si acumulás cansancio durante la semana o no te sentís cómodo, mantené un ritmo constante y cómodo durante todo el recorrido.
- Distribuí los entrenamientos durante la semana procurando dejar días de recuperación entre las sesiones de mayor exigencia. **Evitá realizar dos entrenamientos intensos en días consecutivos.**
- Si por algún motivo no podés completar una sesión, no intentes recuperarla acumulando dos entrenamientos al día siguiente. Avisale a tu profe para reorganizar la semana.
- **El objetivo no es completar cada entrenamiento a cualquier costo, sino respetar el proceso.** Los ritmos son referencias, las sensaciones también son información y la planificación puede adaptarse según cómo respondas al entrenamiento.$g$)
) as g (titulo, orden, contenido)
where not exists (select 1 from public.guias);
