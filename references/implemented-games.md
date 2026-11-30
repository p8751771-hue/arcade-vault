# Juegos implementados

Juegos jugables de Arcade Vault, tal como están en la tabla `games` de Supabase (4 juegos, ordenados por fecha de alta).

| # | Id | Título | Categoría | Spec | Código |
| - | -- | ------ | --------- | ---- | ------ |
| 1 | `asteroides` | ASTEROIDES | DISPAROS | `specs/07-juego-asteroides.md` | `lib/arcade/asteroides.ts` |
| 2 | `bloques` | BLOQUES | PUZLE | `specs/12-juego-bloques.md` | `lib/arcade/bloques.ts` |
| 3 | `ladrillos` | LADRILLOS | ARCADE | `specs/13-juego-ladrillos.md` | `lib/arcade/ladrillos.ts` |
| 4 | `culebra` | CULEBRA | ARCADE | `specs/14-juego-culebra.md` | `lib/arcade/culebra.ts`, `lib/arcade/culebra-comidas.ts` |

Cada juego se juega en `/juegos/<id>/jugar` y tiene su ficha y su ranking en `/juegos/<id>`.

---

## 1. ASTEROIDES

- **Id:** `asteroides`
- **Categoría:** DISPAROS
- **Descripción:** Pilota tu nave y destruye asteroides en el espacio profundo.
- **Descripción larga:** Gira, acelera y dispara en un campo de asteroides sin bordes. Al ser alcanzados, los más grandes se parten en fragmentos más rápidos. Sobrevive a cada oleada con tus tres vidas.
- **Controles:** ← →: girar · ↑: propulsor · ESPACIO: disparar
- **Alta en la base de datos:** 2026-11-27
- **Origen:** portado de `asteroids(G)` en `references/games.js` (spec 07).

## 2. BLOQUES

- **Id:** `bloques`
- **Categoría:** PUZLE
- **Descripción:** Encaja las piezas y completa líneas antes de llegar arriba.
- **Descripción larga:** Las piezas caen sin parar: gíralas, muévelas y encájalas para completar líneas. Cuantas más líneas borres a la vez, más puntos consigues. Cada diez líneas la caída se acelera.
- **Controles:** ← →: mover · ↑ / D: girar · A: girar al revés · ↓: bajar rápido · ESPACIO: caída instantánea
- **Alta en la base de datos:** 2026-11-28
- **Origen:** reglas portadas de `tetris(G)` en `references/games.js` (spec 12).

## 3. LADRILLOS

- **Id:** `ladrillos`
- **Categoría:** ARCADE
- **Descripción:** Rompe todos los ladrillos con tu pala sin dejar caer la bola.
- **Descripción larga:** Controla la pala y haz rebotar la bola para destruir el muro de ladrillos. Cada nivel acelera la bola un poco más. Apunta con el borde de la pala para cambiar el ángulo de rebote.
- **Controles:** ← → o ratón: mover la pala · ESPACIO, ↑ o clic: lanzar la bola
- **Alta en la base de datos:** 2026-11-29
- **Origen:** reglas portadas de `arkanoid(G)` en `references/games.js` (spec 13).

## 4. CULEBRA

- **Id:** `culebra`
- **Categoría:** ARCADE
- **Descripción:** Come, crece y esquiva tu propia cola en un tablero cerrado.
- **Descripción larga:** Guía a la culebra para comer y crecer sin chocar con las paredes ni contigo misma. Cada cinco bocados subes de nivel y ganas velocidad. Tienes tres vidas.
- **Controles:** ← ↑ ↓ → o WASD: cambiar de dirección
- **Alta en la base de datos:** 2026-11-29
- **Origen:** reglas portadas de `snake(G)` en `references/games.js`, con 10 tipos de comida propios (spec 14). Tiene diálogo de ayuda "?" (tecla H).
