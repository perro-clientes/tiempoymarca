-- Los leads solo los ven y los manejan los profes activos (antes: cualquier usuario logueado).
-- El formulario del sitio sigue pudiendo crear consultas como anónimo.
-- Necesita public.es_profe_activo(), que crea 20261222120000_create_profes.sql.

drop policy if exists "Staff puede crear leads" on public.leads;
drop policy if exists "Staff puede ver leads" on public.leads;
drop policy if exists "Staff puede actualizar leads" on public.leads;
drop policy if exists "Staff puede borrar leads" on public.leads;

create policy "Profes pueden crear leads"
  on public.leads for insert
  to authenticated
  with check (public.es_profe_activo());

create policy "Profes pueden ver leads"
  on public.leads for select
  to authenticated
  using (public.es_profe_activo());

create policy "Profes pueden actualizar leads"
  on public.leads for update
  to authenticated
  using (public.es_profe_activo())
  with check (public.es_profe_activo());

create policy "Profes pueden borrar leads"
  on public.leads for delete
  to authenticated
  using (public.es_profe_activo());
