-- Spec 19 (parte 2 de 2): se aplica después de mergear el spec 19, cuando la
-- web publicada ya lee el catálogo nuevo y envía `mode_id` al guardar.
-- Quita el valor por defecto de `scores.mode_id` (toda puntuación dice su
-- modalidad) y retira `games.category`; su historial queda en `category_old`.

alter table public.scores alter column mode_id drop default;

alter table public.games drop constraint games_category_check;
alter table public.games drop column category;
