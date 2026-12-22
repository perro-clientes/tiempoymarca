-- Profes con acceso al panel. No hay registro público: los usuarios se crean desde Supabase
-- (Authentication > Users > Add user) y cada uno recibe su fila acá de forma automática.
-- Para hacer admin a alguien: update public.profes set es_admin = true where email = '...';

create table if not exists public.profes (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  nombre text,
  apellido text,
  es_admin boolean not null default false,
  activo boolean not null default true,
  created_at timestamptz not null default now()
);

comment on table public.profes is 'Profes con acceso al panel. es_admin marca a quien administra al resto.';
comment on column public.profes.es_admin is 'El admin da de alta y de baja a los demás profes.';
comment on column public.profes.activo is 'Si es false, no puede entrar al panel.';

-- Al crear un usuario en Auth se crea su fila de profe, sin permisos de admin.
create or replace function public.crear_profe_desde_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profes (id, email, nombre, apellido)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'nombre',
    new.raw_user_meta_data ->> 'apellido'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists crear_profe_al_crear_usuario on auth.users;
create trigger crear_profe_al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_profe_desde_auth();

-- Usuarios que ya existían antes de esta migración.
insert into public.profes (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- Para las políticas: ¿quien hace la consulta es un profe activo?
-- security definer evita que la política de profes se consulte a sí misma.
create or replace function public.es_profe_activo()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profes
    where id = (select auth.uid()) and activo
  );
$$;

alter table public.profes enable row level security;

-- Cada uno ve su propia fila (aunque esté inactivo, para que el panel pueda avisarle).
-- Los profes activos ven a todos los profes.
create policy "Profes ven a los profes"
  on public.profes for select
  to authenticated
  using (id = (select auth.uid()) or public.es_profe_activo());

-- Sin políticas de alta, edición ni baja: por ahora los profes y el admin se manejan desde Supabase.

revoke all on table public.profes from anon, authenticated;
grant select on table public.profes to authenticated;

revoke execute on function public.crear_profe_desde_auth() from public, anon, authenticated;
revoke execute on function public.es_profe_activo() from public, anon;
grant execute on function public.es_profe_activo() to authenticated;
