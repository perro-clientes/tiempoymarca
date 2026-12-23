-- Interesados, parte 2: link de cada profe, datos nuevos del formulario y quién mueve los estados.
-- Va después de 20261223150000_alumno_estados_interesados.sql.
--
-- Cómo funciona:
--   - Cada profe tiene un código para su link: tiempoymarca.ar/sumate/<codigo>.
--   - Quien llena el formulario queda en alumnos con estado 'nuevo'. Si vino por el link de un profe
--     activo, queda asignado a ese profe (y él lo ve). Por el link general no tiene profe: lo ve el admin.
--   - El formulario público no escribe con la sesión del visitante: lo guarda el servidor con la
--     clave secreta, después de validar. anon sigue sin permisos sobre alumnos.
--   - Los profes mueven a sus interesados entre nuevo, en contacto y descartado.
--     Pasar a alumno (activo) lo hace solo el admin.

-- Link de cada profe ---------------------------------------------------------------------------

alter table public.profes
  add column if not exists link_codigo text unique
  check (link_codigo ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(link_codigo) between 2 and 30);

comment on column public.profes.link_codigo is
  'Código del link para sumar alumnos (/sumate/<codigo>). Se genera del nombre y no cambia si el nombre cambia.';

-- "Federico Gómez" → "federico"; si ya existe, "federico-2".
create or replace function public.generar_codigo_link(base text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  raiz text;
  codigo text;
  n int := 1;
begin
  raiz := lower(translate(coalesce(base, ''), 'ÁÉÍÓÚÜÑáéíóúüñ', 'AEIOUUNaeiouun'));
  raiz := trim(both '-' from regexp_replace(raiz, '[^a-z0-9]+', '-', 'g'));
  raiz := trim(both '-' from left(raiz, 24));
  if char_length(raiz) < 2 then
    raiz := 'profe';
  end if;
  codigo := raiz;
  while exists (select 1 from public.profes where link_codigo = codigo) loop
    n := n + 1;
    codigo := raiz || '-' || n;
  end loop;
  return codigo;
end;
$$;

revoke execute on function public.generar_codigo_link(text) from public, anon, authenticated;

-- Se genera la primera vez que el profe tiene nombre (al invitarlo o cuando lo completa en Perfil).
create or replace function public.asignar_codigo_link()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.link_codigo is null and coalesce(trim(new.nombre), '') <> '' then
    new.link_codigo := public.generar_codigo_link(split_part(trim(new.nombre), ' ', 1));
  end if;
  return new;
end;
$$;

drop trigger if exists asignar_codigo_link on public.profes;
create trigger asignar_codigo_link
  before insert or update of nombre on public.profes
  for each row execute function public.asignar_codigo_link();

revoke execute on function public.asignar_codigo_link() from public, anon, authenticated;

-- Profes que ya existen: del nombre o, si no tienen, de la primera parte del email. Uno por uno
-- para que dos profes con el mismo nombre no choquen.
do $$
declare
  p record;
begin
  for p in select id, nombre, email from public.profes where link_codigo is null order by created_at loop
    update public.profes
    set link_codigo = public.generar_codigo_link(
      coalesce(nullif(split_part(trim(coalesce(p.nombre, '')), ' ', 1), ''), split_part(p.email, '@', 1))
    )
    where id = p.id;
  end loop;
end $$;

-- Datos nuevos del alumno ----------------------------------------------------------------------

-- Quien llega por el link puede no saber todavía la modalidad. Un alumno siempre la tiene.
alter table public.alumnos alter column modalidad drop not null;

alter table public.alumnos
  add column if not exists origen text not null default 'panel' check (origen in ('panel', 'link')),
  add column if not exists referido_por uuid references public.profes (id) on delete set null,
  add column if not exists acepto_privacidad_at timestamptz,
  add column if not exists veces_por_semana smallint check (veces_por_semana between 1 and 7),
  add column if not exists mejores_marcas jsonb not null default '[]'::jsonb
    check (jsonb_typeof(mejores_marcas) = 'array' and jsonb_array_length(mejores_marcas) <= 8),
  add column if not exists registro text[] not null default '{}'
    check (registro <@ array['reloj', 'celular', 'app', 'no_registra']::text[]),
  add column if not exists registro_detalle text check (char_length(registro_detalle) <= 120),
  add column if not exists lugar_tipo text check (lugar_tipo in ('pista', 'plaza', 'calle', 'cinta', 'otro')),
  add column if not exists lugar text check (char_length(lugar) <= 120),
  add column if not exists lugar_medido text check (lugar_medido in ('si', 'no', 'no_se')),
  add column if not exists apto_medico text check (apto_medico in ('si', 'no', 'tramitando')),
  add column if not exists mensaje text check (char_length(mensaje) <= 1000);

alter table public.alumnos drop constraint if exists alumnos_modalidad_de_alumno;
alter table public.alumnos add constraint alumnos_modalidad_de_alumno
  check (modalidad is not null or estado in ('nuevo', 'en_contacto', 'descartado'));

comment on column public.alumnos.origen is 'panel: lo cargó un profe. link: llenó el formulario de /sumate.';
comment on column public.alumnos.referido_por is 'Profe dueño del link por el que llegó. Null: link general o cargado en el panel.';
comment on column public.alumnos.acepto_privacidad_at is 'Cuándo aceptó la política de privacidad en el formulario.';
comment on column public.alumnos.mejores_marcas is 'Lista de {"distancia": "10 km", "tiempo": "51:10"}.';
comment on column public.alumnos.registro is 'Cómo registra sus entrenamientos: reloj, celular, app, no_registra.';
comment on column public.alumnos.mensaje is 'Lo que agregó al final del formulario.';

create index if not exists alumnos_referido_por_idx on public.alumnos (referido_por);

-- Estados: los profes mueven a sus interesados; a alumno (y de vuelta) solo el admin ---------------

create or replace function public.alumnos_antes_de_editar()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.estado is distinct from old.estado and not public.es_admin_activo() then
    if not (
      old.estado in ('nuevo', 'en_contacto', 'descartado')
      and new.estado in ('nuevo', 'en_contacto', 'descartado')
    ) then
      raise exception 'Solo el admin cambia el estado de un alumno.'
        using errcode = 'P0001', hint = 'solo_admin';
    end if;
  end if;
  new.updated_at := now();
  new.created_at := old.created_at;
  new.creado_por := old.creado_por;
  new.origen := old.origen;
  new.referido_por := old.referido_por;
  new.acepto_privacidad_at := old.acepto_privacidad_at;
  return new;
end;
$$;

-- El admin elimina alumnos de baja e interesados descartados.
drop policy if exists "El admin elimina alumnos de baja" on public.alumnos;
create policy "El admin elimina alumnos de baja y descartados"
  on public.alumnos for delete to authenticated
  using (public.es_admin_activo() and estado in ('baja', 'descartado'));

grant update (
  veces_por_semana, mejores_marcas, registro, registro_detalle, lugar_tipo, lugar, lugar_medido,
  apto_medico, mensaje
) on table public.alumnos to authenticated;
