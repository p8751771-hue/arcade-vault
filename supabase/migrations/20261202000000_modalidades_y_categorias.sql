-- Spec 19 (parte 1 de 2): modalidades de juego con dificultad y catálogo de
-- categorías. Cada puntuación guarda su modalidad (2D o una cámara 3D) y cada
-- modalidad tiene su ranking; la categoría de los juegos pasa a un catálogo con
-- subcategorías. Solo añade: la web publicada antes del spec 19 sigue
-- funcionando (lee `games.category`; sus puntuaciones entran como 2D por el
-- valor por defecto). La parte 2 (tras el merge) quita ese valor por defecto y
-- retira `games.category`, que queda como historial en `category_old`.

-- Catálogo de categorías; una subcategoría tiene parent_id.
create table public.categories (
  id text primary key,
  name text not null,
  parent_id text references public.categories (id),
  sort smallint not null default 0
);

-- Un juego puede tener varias categorías; una es la principal (la de la tarjeta).
create table public.game_categories (
  game_id text not null references public.games (id),
  category_id text not null references public.categories (id),
  is_primary boolean not null default false,
  primary key (game_id, category_id)
);
create unique index game_categories_one_primary
  on public.game_categories (game_id) where is_primary;

-- Modalidades posibles. Dificultad: 1 FÁCIL, 2 NORMAL, 3 DIFÍCIL, 4 MUY DIFÍCIL.
create table public.modes (
  id text primary key,
  name text not null,
  default_difficulty smallint not null check (default_difficulty between 1 and 4),
  sort smallint not null
);

-- Modalidades que tiene cada juego, con su dificultad.
create table public.game_modes (
  game_id text not null references public.games (id),
  mode_id text not null references public.modes (id),
  difficulty smallint not null check (difficulty between 1 and 4),
  primary key (game_id, mode_id)
);

-- Lectura pública y sin escritura, igual que `games`.
alter table public.categories enable row level security;
alter table public.game_categories enable row level security;
alter table public.modes enable row level security;
alter table public.game_modes enable row level security;
create policy "categories_select" on public.categories
  for select to anon, authenticated using (true);
create policy "game_categories_select" on public.game_categories
  for select to anon, authenticated using (true);
create policy "modes_select" on public.modes
  for select to anon, authenticated using (true);
create policy "game_modes_select" on public.game_modes
  for select to anon, authenticated using (true);

-- Datos: categorías raíz (orden de los filtros) y subcategorías.
insert into public.categories (id, name, parent_id, sort) values
  ('arcade', 'ARCADE', null, 1),
  ('puzle', 'PUZLE', null, 2),
  ('disparos', 'DISPAROS', null, 3),
  ('laberinto', 'LABERINTO', null, 4),
  ('arcade-clasico', 'CLÁSICO', 'arcade', 1),
  ('arcade-habilidad', 'HABILIDAD', 'arcade', 2),
  ('puzle-encaje', 'ENCAJE', 'puzle', 1),
  ('disparos-espacio', 'ESPACIO', 'disparos', 1),
  ('laberinto-persecucion', 'PERSECUCIÓN', 'laberinto', 1);

-- Categoría principal de cada juego (la de antes) y su subcategoría.
insert into public.game_categories (game_id, category_id, is_primary)
select id, lower(category), true from public.games;
insert into public.game_categories (game_id, category_id, is_primary) values
  ('culebra', 'arcade-clasico', false),
  ('ladrillos', 'arcade-habilidad', false),
  ('bloques', 'puzle-encaje', false),
  ('asteroides', 'disparos-espacio', false);

-- Modalidades y su dificultad por defecto (prueba de dificultad del spec 19).
insert into public.modes (id, name, default_difficulty, sort) values
  ('2d', '2D', 1, 1),
  ('3d-general', '3D GENERAL', 2, 2),
  ('3d-tercera', '3D TERCERA', 3, 3),
  ('3d-primera', '3D PRIMERA', 4, 4);

-- Todos los juegos tienen 2D; CULEBRA además sus tres cámaras 3D (spec 18).
insert into public.game_modes (game_id, mode_id, difficulty)
select g.id, m.id, m.default_difficulty
from public.games g
join public.modes m on m.id = '2d' or (g.id = 'culebra' and m.id like '3d-%');

-- Cada puntuación guarda su modalidad. Relleno de las anteriores (la base no
-- sabía la vista): CULEBRA desde el 2026-12-01, cuando las ramas 3D se
-- probaron contra esta base, como 3D GENERAL; todo lo demás, 2D. Es una
-- aproximación decidida por la persona.
-- Valor por defecto '2d' solo hasta la parte 2: la web anterior no lo envía.
alter table public.scores add column mode_id text not null default '2d';
update public.scores
set mode_id = '3d-general'
where game_id = 'culebra' and created_at >= '2026-12-01T00:00:00Z';
alter table public.scores
  add constraint scores_game_mode_fk
  foreign key (game_id, mode_id) references public.game_modes (game_id, mode_id);
create index scores_game_mode_score_idx
  on public.scores (game_id, mode_id, score desc, created_at);

-- Copia de la categoría antigua como historial, sin CHECK ni relación. La
-- columna `category` se retira en la parte 2.
alter table public.games add column category_old text;
update public.games set category_old = category;
