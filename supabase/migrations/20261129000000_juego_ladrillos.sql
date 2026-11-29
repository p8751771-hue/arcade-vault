-- Spec 13: LADRILLOS, tercer juego jugable. Solo una fila nueva en `games`; el
-- esquema y las políticas no cambian.

insert into public.games (id, title, category, description, long_description, controls)
values (
  'ladrillos',
  'LADRILLOS',
  'ARCADE',
  'Rompe todos los ladrillos con tu pala sin dejar caer la bola.',
  'Controla la pala y haz rebotar la bola para destruir el muro de ladrillos. Cada nivel acelera la bola un poco más. Apunta con el borde de la pala para cambiar el ángulo de rebote.',
  '← → o ratón: mover la pala · ESPACIO, ↑ o clic: lanzar la bola'
);
