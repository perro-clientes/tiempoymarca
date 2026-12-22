-- Página Perfil: cada profe edita su propio nombre y apellido. Nada más.
-- El rol (es_admin) y el estado (activo) los sigue manejando el admin desde Supabase.

create policy "Cada profe edita su perfil"
  on public.profes for update
  to authenticated
  using (id = (select auth.uid()) and public.es_profe_activo())
  with check (id = (select auth.uid()) and public.es_profe_activo());

-- Permiso por columna: aunque la política deja editar la fila, solo se pueden tocar estas dos.
grant update (nombre, apellido) on table public.profes to authenticated;

-- Cuando un profe confirma un email nuevo, se actualiza también en profes.
create or replace function public.sincronizar_email_profe()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profes set email = new.email where id = new.id;
  return new;
end;
$$;

drop trigger if exists sincronizar_email_profe on auth.users;
create trigger sincronizar_email_profe
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function public.sincronizar_email_profe();

revoke execute on function public.sincronizar_email_profe() from public, anon, authenticated;
