-- Fotos de perfil de los profes. El bucket es público: cualquiera con el link puede ver una foto,
-- pero solo cada profe puede subir, cambiar o borrar la suya, dentro de su carpeta (<id del profe>/...).
-- Va después de 20261222140000_profes_editan_su_perfil.sql.

alter table public.profes add column if not exists avatar_path text;
comment on column public.profes.avatar_path is 'Ruta de la foto dentro del bucket avatares. Null: se muestran las iniciales.';

-- Se suma a nombre y apellido, que ya podían editar.
grant update (avatar_path) on table public.profes to authenticated;

-- Hasta 512 KB y solo imágenes. La app la achica a 256 x 256 antes de subirla.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatares', 'avatares', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Profes ven su carpeta de avatares"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Profes suben su avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.es_profe_activo()
  );

create policy "Profes cambian su avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and public.es_profe_activo()
  );

create policy "Profes borran su avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatares'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
