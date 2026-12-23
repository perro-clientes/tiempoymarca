-- 1. "Dónde entrena" pasa a ser de varias opciones (pista, plaza, calle…).
--    Lo que ya estaba cargado queda como una lista de un elemento.
alter table public.alumnos drop constraint if exists alumnos_lugar_tipo_check;

alter table public.alumnos
  alter column lugar_tipo type text[]
    using case when lugar_tipo is null then '{}'::text[] else array[lugar_tipo] end,
  alter column lugar_tipo set default '{}',
  alter column lugar_tipo set not null;

alter table public.alumnos add constraint alumnos_lugar_tipo_check
  check (lugar_tipo <@ array['pista', 'plaza', 'calle', 'cinta', 'otro']::text[]);

-- 2. Copia del apto médico: ruta del archivo en el bucket privado "aptos-medicos".
--    La guarda el servidor (formulario de /sumate); no se edita desde el panel.
alter table public.alumnos
  add column if not exists apto_medico_archivo text check (char_length(apto_medico_archivo) <= 200);

comment on column public.alumnos.apto_medico_archivo is
  'Ruta en el bucket aptos-medicos (<alumno_id>/apto-<fecha>.<ext>). Dato de salud: se ve con un link temporal desde la ficha.';

-- 3. Bucket privado para los aptos. Sin políticas sobre storage.objects: nadie lo lee ni escribe
--    con su sesión. El servidor sube y genera links temporales con la clave secreta, después de
--    comprobar que quien pide puede ver al alumno.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'aptos-medicos',
  'aptos-medicos',
  false,
  4194304, -- 4 MB
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
