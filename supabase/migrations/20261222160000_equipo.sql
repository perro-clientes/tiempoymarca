-- Pantalla Equipo: estado de las invitaciones y una guarda para que siempre quede un admin.
-- Las acciones del admin (invitar, cambiar rol, dar de baja) las hace el servidor con la clave
-- secreta, después de comprobar que quien las pide es admin. Por eso no hacen falta políticas nuevas.
-- Va después de 20261222150000_avatares.sql.

alter table public.profes
  add column if not exists invitacion_pendiente boolean not null default false,
  add column if not exists invitado_at timestamptz;

comment on column public.profes.invitacion_pendiente is 'true mientras el profe invitado no abrió el link de la invitación.';
comment on column public.profes.invitado_at is 'Cuándo se mandó la última invitación.';

-- Al crear un usuario: si viene de una invitación, queda pendiente hasta que la acepte.
create or replace function public.crear_profe_desde_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profes (id, email, nombre, apellido, invitacion_pendiente, invitado_at)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'nombre',
    new.raw_user_meta_data ->> 'apellido',
    new.invited_at is not null and new.email_confirmed_at is null,
    new.invited_at
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Cuando el invitado abre el link, Supabase confirma su email: deja de estar pendiente.
-- Si se reenvía la invitación, Supabase actualiza invited_at.
create or replace function public.actualizar_invitacion_profe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profes
  set invitacion_pendiente = new.invited_at is not null and new.email_confirmed_at is null,
      invitado_at = coalesce(new.invited_at, invitado_at)
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists actualizar_invitacion_profe on auth.users;
create trigger actualizar_invitacion_profe
  after update of email_confirmed_at, invited_at on auth.users
  for each row
  when (
    old.email_confirmed_at is distinct from new.email_confirmed_at
    or old.invited_at is distinct from new.invited_at
  )
  execute function public.actualizar_invitacion_profe();

revoke execute on function public.actualizar_invitacion_profe() from public, anon, authenticated;

-- Profes que ya existían: pendientes solo si fueron invitados y nunca confirmaron.
update public.profes p
set invitacion_pendiente = u.invited_at is not null and u.email_confirmed_at is null,
    invitado_at = u.invited_at
from auth.users u
where u.id = p.id;

-- Guarda: siempre tiene que quedar al menos un admin que pueda entrar
-- (admin, activo y con la invitación aceptada). Corre también si se borra el usuario en Auth.
create or replace function public.mantener_un_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  era_admin boolean := old.es_admin and old.activo and not old.invitacion_pendiente;
  sigue_admin boolean := tg_op = 'UPDATE' and new.es_admin and new.activo and not new.invitacion_pendiente;
begin
  if era_admin and not sigue_admin and not exists (
    select 1 from public.profes
    where id <> old.id and es_admin and activo and not invitacion_pendiente
  ) then
    raise exception 'Tiene que quedar al menos un admin en el equipo.'
      using errcode = 'P0001', hint = 'ultimo_admin';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists mantener_un_admin on public.profes;
create trigger mantener_un_admin
  before update of es_admin, activo, invitacion_pendiente or delete on public.profes
  for each row execute function public.mantener_un_admin();

revoke execute on function public.mantener_un_admin() from public, anon, authenticated;
