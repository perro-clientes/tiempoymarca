-- Alumnos, etapa 1: los cargan los profes desde el panel. Todavía no tienen link ni cuenta.
-- Reglas:
--   - El admin ve a todos los alumnos. El resto de los profes ve solo los que tiene asignados
--     y puede editar sus datos.
--   - Solo el admin da de alta, cambia el estado (activo, pausado, baja), asigna profes y elimina.
--   - Un alumno puede tener uno o más profes asignados (alumno_profes).
-- Va después de 20261222160000_equipo.sql.

-- ¿Quien hace la consulta es un admin activo?
create or replace function public.es_admin_activo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profes
    where id = (select auth.uid()) and activo and es_admin
  );
$$;

revoke execute on function public.es_admin_activo() from public, anon;
grant execute on function public.es_admin_activo() to authenticated;

do $$ begin
  create type public.alumno_modalidad as enum ('distancia', 'presencial');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.alumno_estado as enum ('activo', 'pausado', 'baja');
exception when duplicate_object then null; end $$;

create table if not exists public.alumnos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 60),
  apellido text not null check (char_length(apellido) between 1 and 60),
  whatsapp text check (char_length(whatsapp) <= 30),
  email text check (char_length(email) <= 254),
  fecha_nacimiento date,
  empezo_el date,
  modalidad public.alumno_modalidad not null,
  estado public.alumno_estado not null default 'activo',
  -- Días de la semana, de 1 (lunes) a 7 (domingo). A distancia: los que puede entrenar.
  -- Presencial: los que va a la pista.
  dias smallint[] not null default '{}' check (dias <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]),
  -- Solo a distancia.
  objetivo text check (char_length(objetivo) <= 120),
  fecha_objetivo date,
  experiencia text check (char_length(experiencia) <= 60),
  km_semanales smallint check (km_semanales between 0 and 500),
  -- Salud y notas internas. El alumno nunca ve las notas del equipo.
  lesiones text check (char_length(lesiones) <= 1000),
  notas_equipo text check (char_length(notas_equipo) <= 2000),
  creado_por uuid references public.profes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.alumnos is 'Alumnos del club. Los cargan los profes; por ahora no tienen acceso propio.';
comment on column public.alumnos.dias is 'Días de 1 (lunes) a 7 (domingo).';
comment on column public.alumnos.notas_equipo is 'Notas internas del equipo. El alumno no las ve.';

create index if not exists alumnos_estado_idx on public.alumnos (estado);

create table if not exists public.alumno_profes (
  alumno_id uuid not null references public.alumnos (id) on delete cascade,
  profe_id uuid not null references public.profes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (alumno_id, profe_id)
);

comment on table public.alumno_profes is 'Profes asignados a cada alumno. Los asigna el admin.';

create index if not exists alumno_profes_profe_idx on public.alumno_profes (profe_id);

-- ¿Quien hace la consulta es un profe activo asignado a este alumno?
-- security definer evita que la política de alumno_profes se consulte a sí misma.
create or replace function public.es_profe_del_alumno(alumno uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.es_profe_activo() and exists (
    select 1 from public.alumno_profes
    where alumno_id = alumno and profe_id = (select auth.uid())
  );
$$;

revoke execute on function public.es_profe_del_alumno(uuid) from public, anon;
grant execute on function public.es_profe_del_alumno(uuid) to authenticated;

-- updated_at al día, y el estado solo lo cambia el admin.
create or replace function public.alumnos_antes_de_editar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.estado is distinct from old.estado and not public.es_admin_activo() then
    raise exception 'Solo el admin cambia el estado de un alumno.'
      using errcode = 'P0001', hint = 'solo_admin';
  end if;
  new.updated_at := now();
  new.created_at := old.created_at;
  new.creado_por := old.creado_por;
  return new;
end;
$$;

drop trigger if exists alumnos_antes_de_editar on public.alumnos;
create trigger alumnos_antes_de_editar
  before update on public.alumnos
  for each row execute function public.alumnos_antes_de_editar();

revoke execute on function public.alumnos_antes_de_editar() from public, anon, authenticated;

alter table public.alumnos enable row level security;
alter table public.alumno_profes enable row level security;

create policy "El admin ve a todos; cada profe, a sus alumnos"
  on public.alumnos for select to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(id));

create policy "El admin da de alta alumnos"
  on public.alumnos for insert to authenticated
  with check (public.es_admin_activo());

create policy "El admin y sus profes editan al alumno"
  on public.alumnos for update to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(id))
  with check (public.es_admin_activo() or public.es_profe_del_alumno(id));

create policy "El admin elimina alumnos de baja"
  on public.alumnos for delete to authenticated
  using (public.es_admin_activo() and estado = 'baja');

create policy "Asignaciones de los alumnos que ve cada uno"
  on public.alumno_profes for select to authenticated
  using (public.es_admin_activo() or public.es_profe_del_alumno(alumno_id));

create policy "El admin asigna profes"
  on public.alumno_profes for insert to authenticated
  with check (public.es_admin_activo());

create policy "El admin saca profes"
  on public.alumno_profes for delete to authenticated
  using (public.es_admin_activo());

revoke all on table public.alumnos from anon, authenticated;
grant select, insert, delete on table public.alumnos to authenticated;
grant update (
  nombre, apellido, whatsapp, email, fecha_nacimiento, empezo_el, modalidad, estado, dias,
  objetivo, fecha_objetivo, experiencia, km_semanales, lesiones, notas_equipo
) on table public.alumnos to authenticated;

revoke all on table public.alumno_profes from anon, authenticated;
grant select, insert, delete on table public.alumno_profes to authenticated;
