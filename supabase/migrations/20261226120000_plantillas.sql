-- Plantillas de planes: la biblioteca del equipo. Una plantilla no tiene alumno ni fecha.
-- Al usarla se copia al plan del alumno: cambiar la plantilla después no toca esos planes.
-- Las ven todos los profes; las edita o borra quien la creó, o el admin.

create table if not exists public.plantillas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 60),
  descripcion text not null default '' check (char_length(descripcion) <= 300),
  dias_modo text not null default 'libres' check (dias_modo in ('libres', 'fijos')),
  -- Misma forma que planes.semanas.
  semanas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(semanas) = 'array' and jsonb_array_length(semanas) <= 16),
  creado_por uuid references public.profes (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists plantillas_updated on public.plantillas (updated_at desc);

-- Plan del alumno → plantilla de la que salió (si salió de una). Solo informativo.
alter table public.planes
  add column if not exists plantilla_id uuid references public.plantillas (id) on delete set null;

create or replace function public.plantillas_antes_de_editar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  new.creado_por := old.creado_por;
  return new;
end;
$$;

drop trigger if exists plantillas_antes_de_editar on public.plantillas;
create trigger plantillas_antes_de_editar
  before update on public.plantillas
  for each row execute function public.plantillas_antes_de_editar();

revoke execute on function public.plantillas_antes_de_editar() from public, anon, authenticated;

alter table public.plantillas enable row level security;

drop policy if exists "Los profes ven las plantillas" on public.plantillas;
create policy "Los profes ven las plantillas"
  on public.plantillas for select to authenticated
  using (public.es_profe_activo());

drop policy if exists "Los profes crean plantillas a su nombre" on public.plantillas;
create policy "Los profes crean plantillas a su nombre"
  on public.plantillas for insert to authenticated
  with check (public.es_profe_activo() and creado_por = (select auth.uid()));

drop policy if exists "Quien la creó o el admin edita la plantilla" on public.plantillas;
create policy "Quien la creó o el admin edita la plantilla"
  on public.plantillas for update to authenticated
  using (public.es_admin_activo() or (public.es_profe_activo() and creado_por = (select auth.uid())))
  with check (public.es_admin_activo() or (public.es_profe_activo() and creado_por = (select auth.uid())));

drop policy if exists "Quien la creó o el admin borra la plantilla" on public.plantillas;
create policy "Quien la creó o el admin borra la plantilla"
  on public.plantillas for delete to authenticated
  using (public.es_admin_activo() or (public.es_profe_activo() and creado_por = (select auth.uid())));

revoke all on table public.plantillas from anon, authenticated;
grant select, delete on table public.plantillas to authenticated;
grant insert (nombre, descripcion, dias_modo, semanas, creado_por) on table public.plantillas to authenticated;
grant update (nombre, descripcion, dias_modo, semanas) on table public.plantillas to authenticated;

-- planes ya tiene insert en toda la tabla (incluye plantilla_id); no se puede cambiar después.

