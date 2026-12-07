-- Spec 23: CRUCE. Una fila en games, su categoría (arcade principal y la
-- subcategoría arcade-habilidad) y su modalidad 2d con la dificultad por
-- defecto. No cambia el esquema.
insert into public.games (id, title, description, long_description, controls)
values (
  'cruce',
  'CRUCE',
  'Salta entre coches, troncos y balsas hasta llenar los cinco refugios.',
  'Guía a un erizo por cinco carriles de tráfico y cinco de río, saltando de casilla en casilla. Sube a troncos y balsas, cuidado con las losas que se hunden, y llena los cinco refugios antes de que se acabe el tiempo. Cada nivel acelera el tráfico y la corriente. Tienes tres vidas.',
  '← ↑ ↓ → o WASD: saltar una casilla'
);

insert into public.game_categories (game_id, category_id, is_primary) values
  ('cruce', 'arcade', true),
  ('cruce', 'arcade-habilidad', false);

insert into public.game_modes (game_id, mode_id, difficulty)
select 'cruce', id, default_difficulty from public.modes where id = '2d';
