-- Spec 14: CULEBRA, cuarto juego jugable. Solo una fila nueva en `games`; el
-- esquema y las políticas no cambian.

insert into public.games (id, title, category, description, long_description, controls)
values (
  'culebra',
  'CULEBRA',
  'ARCADE',
  'Come, crece y esquiva tu propia cola en un tablero cerrado.',
  'Guía a la culebra para comer y crecer sin chocar con las paredes ni contigo misma. Cada cinco bocados subes de nivel y ganas velocidad. Tienes tres vidas.',
  '← ↑ ↓ → o WASD: cambiar de dirección'
);
