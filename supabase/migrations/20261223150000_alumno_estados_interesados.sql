-- Interesados, parte 1: estados nuevos para quien deja sus datos por el link /sumate.
--   nuevo        llenó el formulario y nadie le escribió todavía
--   en_contacto  un profe ya le escribió y están viendo si arranca
--   descartado   no siguió (queda guardado para saber cuántos llegaron por cada link)
-- Va en su propio archivo: Postgres no deja usar un valor nuevo de un enum en la misma
-- transacción en que se agrega. La parte 2 es 20261223150100_interesados.sql.

alter type public.alumno_estado add value if not exists 'nuevo' before 'activo';
alter type public.alumno_estado add value if not exists 'en_contacto' before 'activo';
alter type public.alumno_estado add value if not exists 'descartado';
