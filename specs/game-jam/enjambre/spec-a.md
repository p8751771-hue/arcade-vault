# SPEC ?? — Juego jugable: Enjambre (variante A)

> **Estado:** Borrador
> **Depende de:** SPEC 07, SPEC 11, SPEC 12
> **Fecha:** 2026-12-01
> **Objetivo:** Añadir el juego `enjambre` (ENJAMBRE) a Arcade Vault, diseñado desde una descripción (formación de naves que se mece y lanza picados, solas o en escuadra, contra el jugador), jugable en `/juegos/enjambre/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

Nace de la game jam con el tema "enjambre" y el ángulo DISPAROS; la propuesta completa está en `specs/game-jam/enjambre/` (`propuesta.md`, `spec-a.md`, `spec-b.md`, `diseno.md` y las imágenes de `assets/`). El juego sale de la entrada **ENJAMBRE** de `references/game-suggestions-todo.md` (DISPAROS, coste M–L, "excluyente con INVASORES"): una formación de naves se mece en lo alto de la pantalla y lanza naves en picado contra el jugador, que dispara desde abajo. Es un juego "estilo Galaga" solo como referencia de género; no hay fuente que portar, así que las reglas se definen aquí.

**Qué lo hace distinto de INVASORES** (el otro juego de disparos de la referencia, filas que bajan en bloque): la formación **nunca baja**. Se mece de lado a lado y lo esencial son los **picados individuales y en escuadra**: una nave sale de la formación, cruza el campo hacia donde estabas y suelta bombas, y vuelve a entrar por arriba. En formación las naves no disparan.

Esta es la **variante A**, la base: dos tipos de enemigo, picados solos y en escuadra, bombas y 3 vidas. No necesita ninguna extensión del motor. La **variante B** (`spec-b.md`) le añade reina, portadores con cápsula de doble disparo, vidas extra, oleadas de reto y una ayuda "?". Son alternativas: se promueve una sola.

**Solo se define lógica propia, con aspecto propio.** El título, las naves y el arte son originales en español (la paleta de Asteroides, sin neón). El patrón es el de los specs 07 (motor y Asteroides) y 11 (tablas `games` / `scores`): un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**.

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec. **Referencia visual:** `specs/game-jam/enjambre/diseno.md` y las imágenes `specs/game-jam/enjambre/assets/enjambre-propuesta-sprites.png` y `specs/game-jam/enjambre/assets/enjambre-propuesta-portada-hud.png`, cuya fuente es `specs/game-jam/enjambre/assets/propuesta.html`. Los sprites del objeto `SPR` de ese archivo son los que se copian al juego, fila a fila (como CULEBRA); en esta variante, `zangano1`, `zangano2`, `avispa1`, `avispa2`, `nave` y `bomba`.

**Escrito por un subagente.** Este spec lo redactó un agente de la game jam sin poder preguntar a la persona. Cada decisión que no viene de un spec anterior ni de la entrada del TO DO está marcada "(Decisión mía.)", y lo que no se pudo decidir sin inventar está en "Preguntas abiertas". Hay que resolverlas antes de aprobarlo.

---

## Alcance

**Dentro:**

- `lib/arcade/enjambre-sprites.ts`: los sprites (`SPR`) y la tabla de enemigos (`ENEMIGOS`: nombre, sprite, golpes, puntos en formación y en picado).
- `lib/arcade/enjambre.ts`: `GameFactory` con las reglas de "Reglas" y el dibujo de "Aspecto", incluido su HUD dentro del canvas.
- `lib/arcade/index.ts`: añadir `enjambre` a `ARCADE_GAMES`.
- `components/game-cover.tsx`: rama `id === "enjambre"` con la portada de 96×56.
- `supabase/migrations/20261201120000_juego_enjambre.sql`: la fila de `games`, aplicada con el MCP de Supabase.
- Actualizar `CLAUDE.md`.

Sin extensiones del motor ni de la cabina.

**Fuera de alcance (para specs futuros):**

- Todo lo que es de la variante B: reina, portador, cápsula y doble disparo, vidas extra, oleadas de reto, formación que respira y ayuda "?" (`GAME_HELP`).
- Naves que se capturan, rayos tractores, disparo doble por captura y cualquier mecánica que no esté en "Reglas".
- Entrada en escena de las naves con trayectorias (la formación aparece ya colocada).
- Campo panorámico (`resize`): el campo es cuadrado de 480 × 480.
- Ratón (`usesPointer`): el juego no lo usa, así que el imán (spec 10) funciona como en Asteroides.
- Controles táctiles o de móvil (la botonera sigue sin conectar).
- Mando (Gamepad API) y modo televisor con Raspberry Pi.
- Sonido, música y vibración.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, el HUD de React, el modal de fin, las páginas, el header o los estilos.
- Cambios en el esquema de `scores` o en sus políticas; anti-trampas; guardar el modo ventana / pantalla completa.
- Normalizar puntuaciones entre juegos en el ranking GLOBAL.
- Tests automatizados.

---

## Modelo de datos

### Base de datos

No cambia el esquema. Una fila nueva en `games` (categoría `DISPAROS`, ya en el CHECK y en `CATEGORY_FILTERS`):

```sql
-- supabase/migrations/20261201120000_juego_enjambre.sql
insert into public.games (id, title, category, description, long_description, controls)
values (
  'enjambre',
  'ENJAMBRE',
  'DISPAROS',
  'Derriba un enjambre que se mece en lo alto y esquiva sus picados.',
  'Una formación de naves se mece sobre ti y lanza picados, solas o en escuadra, con bombas contra tu nave. Dispara a la formación o espera a abatirlas en picado para ganar más puntos. Despeja la oleada para pasar a la siguiente. Tienes tres vidas.',
  '← → o A D: mover · ESPACIO: disparar'
);
```

`lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia.

### Código

```ts
// lib/arcade/enjambre-sprites.ts — datos puros, sin importar nada
export const SPR: Readonly<Record<string, readonly string[]>>; // zangano1, zangano2, avispa1, avispa2 (10 filas de 10), nave (9 filas de 12) y bomba (10 filas de 8)
export type EnemigoId = "zangano" | "avispa";
export interface Enemigo {
  id: EnemigoId;
  name: string; // "ZÁNGANO"
  sprite: readonly [readonly string[], readonly string[]]; // fotogramas 1 y 2
  hits: number; // golpes para destruirlo (1 en esta variante)
  forma: number; // puntos en formación
  picado: number; // puntos en picado
}
export const ENEMIGOS: Readonly<Record<EnemigoId, Enemigo>>;

// lib/arcade/enjambre.ts — estado interno (solo en memoria durante la partida)
type Estado = "forma" | "aviso" | "picado" | "regreso" | "muerto";
interface Nave { // un enemigo
  tipo: EnemigoId; col: number; fila: number; // casilla de la formación
  estado: Estado; x: number; y: number; // centro, en px
  t: number; // segundos en el estado actual (aviso, explosión)
  escuadra: Escuadra | null; dx: number; dy: number; // desvío respecto al líder en picado
  bomba: number; // s hasta soltar la próxima bomba
}
interface Escuadra { // 1 a 3 naves que pican juntas
  tau: number; x0: number; y0: number; xt: number; lado: 1 | -1; vy: number;
  miembros: Nave[]; abatidos: number; rota: boolean;
}
// bombas: {x, y}[], balas: {x, y}[], explosiones, textos flotantes, bola de fondo
// nave del jugador: x, inmune (s), explota (s | null), enfriamiento (s)
// reloj (avanza solo en update), score, lives, level, diveTimer, cartel (s), limpia (s)
export const enjambre: GameFactory; // devuelve pauseOnScreenChange: true

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos, culebra, enjambre };
```

`GAME_HELP` no cambia (esta variante no tiene ayuda). No hay extensiones del motor: el juego usa `g.keys`, `g.handlers`, `g.end` y `pauseOnScreenChange` (spec 12).

### Reglas

Campo cuadrado de 480 × 480 (sin `resize`). Coordenadas en px con el origen arriba a la izquierda; los enemigos y la nave se tratan por su **centro**. Todos los tiempos avanzan solo en `update`, así que en pausa se congela todo.

**Nave del jugador**

- Empieza en `x = 240`, `y = 440`. Se mueve en horizontal a 220 px/s con `← →` y `A D` (alias del motor) y no sale de `14 ≤ x ≤ g.W − 14`. `↑ ↓`, `W S` y `Espacio` no la mueven.
- **Disparo:** mientras `Espacio` está pulsada, una bala cada 0,25 s (`enfriamiento`), siempre que haya menos de 2 balas en vuelo. La bala mide 4×10, nace en `(x, 428)` y sube a 420 px/s; desaparece al salir por arriba o al dar a un enemigo.
- **Hitbox:** 20 × 14 centrada en la nave (el sprite es de 24 × 18).
- **Vidas:** 3. Al perder una: explosión de 0,9 s, se borran las bombas y, si quedan vidas, la nave reaparece en `x = 240` con 2 s de inmunidad (parpadea; ni las bombas ni el choque con un picado le hacen nada). Al llegar a 0: `handlers.lives(0)`, la explosión de 0,9 s y después `g.end(score)` una sola vez y `return` del `update`.

**Formación**

- Casillas de 8 columnas (`col` 0…7) por 4 filas (`fila` 0…3). Centro de la casilla: `x = 240 + (col − 3,5) × 36 + 56 × sin(reloj)` e `y = 70 + 30 × fila + 4 × sin(2 × reloj)`. `reloj` sube con el tiempo desde el inicio de la partida (periodo del balanceo: 6,3 s). La formación **no baja nunca**.
- Composición (26 naves): fila 0, 4 AVISPAS en las columnas 2–5; fila 1, 6 AVISPAS en las columnas 1–6; filas 2 y 3, 8 ZÁNGANOS cada una. 10 avispas y 16 zánganos.
- Hitbox de un enemigo: 16 × 16 centrada (el sprite es de 20 × 20). Una bala que lo toca lo destruye (1 golpe) y desaparece.

**Puntos**

| Enemigo | En formación (`forma` y `aviso`) | En picado (`picado` y `regreso`) |
| --- | --- | --- |
| ZÁNGANO | 40 | 80 |
| AVISPA | 60 | 120 |

- **Escuadra abatida:** si los **tres** miembros de una escuadra mueren por balas antes de que ninguno salga por abajo o choque con la nave, el último abatido da además **+300**.
- Los puntos no se multiplican por el nivel. Un enemigo que muere por chocar con la nave no da puntos.
- Un texto flotante (`+40`, `+120`, `+300`…) sale donde muere cada enemigo.

**Picados**

- Un temporizador `diveTimer` lanza un picado cuando llega a 0, y se rearma en `intervalo(n) × rnd(0,8; 1,2)`, con `intervalo(n) = max(1,4; 3,2 − 0,22 × (n − 1))` s y `n` el nivel (oleada). Empieza en 2,0 s al comenzar cada oleada (1,6 s de cartel más 0,4 s). No cuenta atrás durante el cartel, la explosión de la nave, ni mientras no quede ninguna nave en formación.
- **Tope de naves fuera de formación** (en `aviso` o `picado`; las de `regreso` no cuentan): `min(7, 3 + floor((n − 1) / 2))`. Si no hay hueco, el lanzamiento se aplaza 0,5 s.
- **Qué se lanza:** con probabilidad `min(0,5; 0,15 + 0,05 × (n − 1))` una **escuadra de 3**: una AVISPA en formación al azar (líder) y los dos ZÁNGANOS en formación más cercanos a ella (distancia de Manhattan entre casillas; a igual distancia, el de menor fila y columna). Si no hay hueco para 3 o no existen dos zánganos en formación, se lanza solo una nave. Si no hay avispa en formación, la nave sola es cualquiera en formación al azar.
- **Aviso:** 0,4 s en su sitio (siguiendo el balanceo), temblando ±1 px en `x` (alterna cada 0,05 s) y con el aleteo rápido.
- **Picado:** la escuadra guarda `x0, y0` (su posición al empezar), `xt` (la `x` de la nave del jugador en ese instante, entre 30 y `g.W − 30`), `lado` (±1 al azar) y baja a `vy(n) = min(230; 150 + 10 × (n − 1))` px/s. Con `s = (y − y0) / (g.H + 20 − y0)` entre 0 y 1, la `x` del líder va en línea recta de `x0` a `xt`, que alcanza al llegar a `y = 440`, más el zigzag `lado × 28 × sin(3π × s)`. Los escoltas siguen el mismo recorrido con desvío `(−26, −16)` y `(+26, −16)` px. Si el líder muere, la escuadra sigue su recorrido igual: es el recorrido, no el líder, lo que guía.
- **Bombas:** una nave en picado, con `90 ≤ y ≤ 380`, suelta una bomba cuando su temporizador `bomba` llega a 0 (la primera a los 0,4 s de empezar el picado; después, cada `rnd(0,9; 1,5)` s). La bomba nace en `(x, y + 10)`, mide 8 × 10 y baja recta a `min(260; 170 + 10 × (n − 1))` px/s. Si ya hay `min(8; 4 + floor((n − 1) / 2))` bombas en pantalla, no se suelta y el temporizador se rearma. Las naves en formación no sueltan bombas.
- **Salida y regreso:** al pasar `y > g.H + 20`, la nave deja el picado (la escuadra queda `rota`), reaparece en `y = −20` con la `x` de su casilla, baja a 140 px/s siguiendo la `x` de su casilla hasta la `y` de esta y vuelve a `forma`. Mientras tanto (`regreso`) es vulnerable y vale los puntos de picado.
- **Choque:** una nave en `picado` o `regreso` cuyo hitbox toque el de la jugadora (sin inmunidad) destruye las dos: la jugadora pierde una vida y el enemigo explota sin dar puntos. La bomba que toca la hitbox de la jugadora (sin inmunidad) se pierde y quita una vida.

**Oleadas y nivel**

- Una oleada termina cuando no queda ningún enemigo (en cualquier estado) y han acabado sus explosiones. Se borran las bombas y, tras 1,2 s, empieza la siguiente: `level + 1`, la formación completa de nuevo en sus casillas, el cartel `OLEADA n` y `diveTimer = 2,0`.
- El nivel (`n`) solo cambia estos números: intervalo, tope de naves en picado, probabilidad de escuadra, velocidad del picado, de las bombas y tope de bombas. Los topes se alcanzan en el nivel 9 (intervalo 1,44; picado 230) y no sigue subiendo más.
- La partida empieza en el nivel 1 y no tiene fin por oleadas: termina solo al perder las 3 vidas.
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` al destruir o abatir; `lives` al perder; `level` al empezar cada oleada.
- **Pausa al cambiar de pantalla completa:** `pauseOnScreenChange: true`, como BLOQUES, LADRILLOS y CULEBRA. *(Decisión mía.)*

**Puntuación orientativa:** una oleada de 26 naves vale entre 1.240 (10 × 60 + 16 × 40, todas abatidas en formación) y 2.480 (todas en picado), más 300 por escuadra abatida; el entero siempre cabe en el rango 0–99 999 999 de `scores`.

### Aspecto (paleta `crt-*`, spec 04)

Detalle completo, sprites y animaciones en `specs/game-jam/enjambre/diseno.md`. Resumen:

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Fondo en movimiento | 24 cuadrados de 2×2 `#2f3b34` que bajan 24 px/s (se congelan en pausa) |
| Nave (tú) | sprite `nave` 12×9 a ×2 (24×18), negro, con hueco de cabina |
| ZÁNGANO | sprite 10×10 a ×2 (20×20), negro macizo con dos ojos de hueco y patas |
| AVISPA | sprite 10×10 a ×2 (20×20), negro con tres franjas `#2f3b34` y aguijón |
| Bala | rectángulo 4×10 `#000000` macizo |
| Bomba | sprite `bomba` 8×10 a ×1: rombo con contorno `#000000` de 1 px y relleno `#2f3b34` |
| Explosiones y textos flotantes | cuadrados `#000000` y `#2f3b34`; textos Press Start 2P 8 px |
| Cartel de oleada | `OLEADA n`, Press Start 2P 16 px, centrado en (W/2, 250), 1,6 s, con contorno `#6e8677` de 6 px |
| HUD del canvas: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`, con contorno `#6e8677` de 4 px por debajo (`strokeText`) |
| HUD del canvas: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12`, mismo contorno |
| HUD del canvas: vidas | una nave a ×1 (12×9) por vida sobre una placa `#6e8677` de 16×13, desde `x = 10` cada 18 px, en `y = 34` |
| Portada 96×56 | la formación (3 filas de 6 naves pequeñas), un picado con su estela, tu nave y su bala, con los cuatro tonos de `game-cover.tsx` |

Los zánganos y las avispas se distinguen sin color por la **silueta** (maciza y con patas vs. estrecha, rayada y con aguijón); la bala (rectángulo) y la bomba (rombo con contorno) por la forma y el relleno. El HUD se dibuja el último. Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`. Abajo a la derecha no hay HUD (ahí está el botón "VENTANA").

### Controles

| Entrada | Acción |
| --- | --- |
| `← →` o `A D` | mover la nave |
| `Espacio` (mantenida) | disparar (una bala cada 0,25 s, hasta 2 a la vez) |
| `↑ ↓`, `W S` | nada |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa |

El imán (spec 10) funciona como en Asteroides y CULEBRA: ENJAMBRE no usa el ratón. No hay botón "?" ni tecla H.

---

## Plan de implementación

1. **Sprites y tabla de enemigos.** Crear `lib/arcade/enjambre-sprites.ts` con `SPR` copiado fila a fila de `specs/game-jam/enjambre/assets/propuesta.html` (solo los de esta variante) y `ENEMIGOS`. Pasa `npx tsc --noEmit` y `npm run lint`. Sin cambios visibles.
2. **Lógica base.** Crear `lib/arcade/enjambre.ts` con la nave, el disparo, la formación que se mece, los puntos en formación, las oleadas, los avisos `score` / `lives` / `level` / `end`, `pauseOnScreenChange: true` y un dibujo mínimo con la paleta (rectángulos). Añadir `enjambre` a `ARCADE_GAMES`. Pasa tsc y lint. Sin cambios visibles (todavía no hay fila en `games`).
3. **Picados, escuadras y bombas.** Añadir al `update` el temporizador de picados, el aviso, el recorrido, las escuadras y su bonus, el regreso, las bombas y el choque. Pasa tsc y lint.
4. **Aspecto y HUD del canvas.** Completar `draw()` según "Aspecto" y `diseno.md`: sprites con aleteo, fondo, explosiones, textos flotantes, cartel de oleada y el HUD con contorno. Pasa tsc y lint.
5. **Portada.** Rama `id === "enjambre"` en `components/game-cover.tsx`. Pasa tsc y lint.
6. **Fila en `games`.** Escribir `supabase/migrations/20261201120000_juego_enjambre.sql`, comprobar con `execute_sql` que el id `enjambre` no existe, aplicarla con el MCP (`apply_migration`) y comprobar la fila con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca` (también con el filtro DISPAROS), `/juegos/enjambre/jugar` se juega y el Salón de la Fama tiene la pestaña ENJAMBRE.
7. **Verificación y documentación.** Recorrer los criterios con el navegador (Playwright MCP, o `playwright-core` con el Chrome del sistema como en los specs 13 y 14) a 1280×900 y 390×844, y con un script de Node sobre `lib/arcade/enjambre.ts` (con `Math.random` controlado) para las reglas difíciles de provocar a mano (escuadra abatida, choque, tope de bombas, regreso, fin de partida). Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con el número de spec y ENJAMBRE, `ARCADE_GAMES`, la numeración de los borradores de mando y táctil) y la tabla de `.claude/rules/juegos.md` si menciona los juegos con `pauseOnScreenChange`. `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

**Integración**

- [ ] Existe `lib/arcade/enjambre.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques`, `ladrillos`, `culebra` y `enjambre`; `GAME_HELP` sigue con solo `culebra`.
- [ ] Aislamiento: `git grep -n "enjambre" -- lib/arcade/engine.ts components/play-screen.tsx` no devuelve nada, y `lib/arcade/enjambre.ts` solo importa de `./engine` y `./enjambre-sprites`.
- [ ] `games` tiene una fila con `id = 'enjambre'`, `title = 'ENJAMBRE'`, `category = 'DISPAROS'` y los tres textos de este spec, y existe `supabase/migrations/20261201120000_juego_enjambre.sql`.
- [ ] `/juegos/enjambre` y `/juegos/enjambre/jugar` responden 200.
- [ ] `/biblioteca` muestra la tarjeta ENJAMBRE con su portada, la categoría DISPAROS y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro DISPAROS la muestra.

**Juego**

- [ ] Tras "CARGANDO...", se ven la formación de 26 naves (4 avispas, 6 avispas, 8 zánganos y 8 zánganos, de arriba abajo), el cartel `OLEADA 1` y la nave en el centro abajo.
- [ ] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1` y tres naves pequeñas.
- [ ] `← →` y `A D` mueven la nave a 220 px/s sin salir de `14 ≤ x ≤ g.W − 14`; `↑ ↓` y `W S` no hacen nada.
- [ ] Con `Espacio` mantenida salen balas cada 0,25 s, nunca más de 2 a la vez, a 420 px/s.
- [ ] La formación se mece 56 px a cada lado con periodo de 6,3 s, nunca baja y ninguna nave se sale del campo.
- [ ] Destruir un zángano en formación suma 40 y una avispa 60; en picado suman 80 y 120.
- [ ] Durante el cartel (1,6 s) y 0,4 s más no sale ningún picado; el primero empieza a los 2,0 s de la oleada.
- [ ] Una nave en aviso tiembla 0,4 s antes de bajar; en picado va hacia la `x` que tenía la nave al empezar, a 150 px/s en el nivel 1, con zigzag.
- [ ] Las escuadras son una avispa y dos zánganos en V, abatir a los tres con balas suma además 300, y si uno sale por abajo o choca no hay bonus.
- [ ] Una nave en picado suelta su primera bomba a los 0,4 s, a 170 px/s en el nivel 1, y no hay más de 4 bombas a la vez en el nivel 1. Las naves en formación no sueltan bombas.
- [ ] Al salir por abajo, la nave reaparece por arriba y vuelve a su casilla.
- [ ] Una bomba o un choque con un picado quitan 1 vida: VIDAS baja en 1, hay explosión de 0,9 s, las bombas desaparecen y la nave reaparece en el centro con 2 s de parpadeo en los que no le pasa nada.
- [ ] Un enemigo que choca con la nave explota sin dar puntos.
- [ ] Al destruir al último enemigo, 1,2 s después NIVEL pasa a 2, vuelve la formación completa y sale `OLEADA 2`; con el nivel suben los topes y velocidades de "Reglas" (picado a 160 px/s en el nivel 2).
- [ ] Al perder la tercera vida, VIDAS pasa a 0, tras la explosión el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [ ] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [ ] "JUGAR DE NUEVO" empieza con la formación completa, 0 puntos, 3 vidas y nivel 1, sin duplicar el bucle (la velocidad no cambia tras reiniciar).
- [ ] PAUSA y la tecla P congelan el juego (balanceo, aleteo, fondo, explosiones, bombas y temporizadores) y REANUDAR continúa desde el mismo punto. En pausa, las teclas del juego no actúan.
- [ ] Al entrar o salir de pantalla completa con la partida en marcha, el juego se pausa; si ya estaba en pausa, sigue en pausa.
- [ ] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [ ] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación de `Espacio` dispara una sola bala.

**Aspecto**

- [ ] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88" -- lib/arcade/` no devuelve nada.
- [ ] Los 6 sprites son, fila a fila, los de `SPR` en `specs/game-jam/enjambre/assets/propuesta.html` (`zangano1`, `zangano2`, `avispa1`, `avispa2`, `nave` y `bomba`).
- [ ] El zángano (macizo con patas) y la avispa (rayada con aguijón) se distinguen sin color, y la bala (rectángulo) de la bomba (rombo con contorno).
- [ ] El HUD del canvas se lee encima de la formación y de los picados (contorno `#6e8677`) y no hay nada del HUD en la esquina inferior derecha.
- [ ] La portada de ENJAMBRE solo usa los cuatro tonos de `game-cover.tsx` y muestra la formación, un picado con su estela, la nave y su bala.
- [ ] La cabina, el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [ ] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES, LADRILLOS, CULEBRA y ENJAMBRE. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [ ] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'enjambre'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [ ] Esa fila aparece al recargar en el top 10 de `/juegos/enjambre`, en GLOBAL y en la pestaña ENJAMBRE, y como mejor puntuación de la tarjeta.

**Calidad**

- [ ] Asteroides funciona igual: HUD 0 / 3 / 1, el imán, la pausa, el fin y el guardado siguen igual, y no se pausa al cambiar de pantalla completa.
- [ ] BLOQUES, LADRILLOS y CULEBRA funcionan igual (controles, pausa al cambiar de pantalla completa, LADRILLOS sin imán y con ratón, CULEBRA con su ayuda "?").
- [ ] En ENJAMBRE no aparece el botón "?" y la tecla H no hace nada.
- [ ] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'`.
- [ ] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [ ] `CLAUDE.md` describe ENJAMBRE y el número de spec.

---

## Decisiones tomadas y descartadas

- **Sí:** juego de formación que se mece y pica, no de filas que bajan. *(Decisión mía, de la entrada ENJAMBRE del TO DO.)* Es lo que lo separa de INVASORES.
- **Sí:** título ENJAMBRE e id `enjambre`. *(Decisión mía.)* Nombre propio en español, ya reservado en el TO DO.
- **No:** "GALAGA" ni "GALAXIAN". Son marcas; "estilo Galaga" solo aparece como referencia de género en el texto explicativo.
- **Sí:** categoría DISPAROS, sin migración del CHECK. *(Heredado del TO DO.)*
- **Sí:** formación de 8 × 4 casillas con 26 naves (pirámide). *(Decisión mía.)* A 36 px de separación y con 56 px de balanceo cabe en 480 de ancho con margen y una oleada dura ~45–60 s.
- **Sí:** la formación no baja nunca y sus naves no disparan; solo los picados sueltan bombas. *(Decisión mía.)* Diferencia clara con INVASORES y deja la amenaza en los picados.
- **Sí:** el picado apunta a la `x` que tenía la jugadora al empezar, con zigzag. *(Decisión mía.)* Se esquiva moviéndose; no es un teledirigido.
- **Sí:** el recorrido guía a la escuadra, no el líder. *(Decisión mía.)* Los escoltas no se quedan colgados si el líder cae.
- **Sí:** el choque con un picado quita vida y destruye al enemigo sin puntos. *(Decisión mía.)* Evita farmear puntos embistiendo.
- **Sí:** 2 balas a la vez, una cada 0,25 s al mantener Espacio. *(Decisión mía.)* Da ritmo de arcade sin inundar el campo.
- **Sí:** la nave no pierde la partida por que la formación llegue abajo (no baja). Termina solo por vidas. *(Decisión mía.)*
- **Sí:** los topes de dificultad se alcanzan en el nivel 9. *(Decisión mía.)* Sin tope, el picado y las bombas acaban imposibles; con él, las partidas largas terminan por cansancio, no por un muro.
- **Sí:** bonus de escuadra de +300 por abatir a los tres. *(Decisión mía.)* Premia esperar al picado y apuntar mejor, la mecánica del género.
- **Sí:** el reloj de animación avanza solo en `update`. *(Decisión mía, como en los specs 14 y 15.)*
- **Sí:** `pauseOnScreenChange: true`. *(Decisión mía, como BLOQUES, LADRILLOS y CULEBRA.)*
- **Sí:** los sprites viven en `lib/arcade/enjambre-sprites.ts`, copiados fila a fila del `SPR` de la propuesta. *(Decisión mía, como CULEBRA.)*
- **Sí:** HUD encima del campo con contorno `#6e8677` (como CULEBRA y PASILLOS) y las vidas bajo la puntuación (`y = 34`). *(Decisión mía.)*
- **No:** ayuda "?" en esta variante; está en la B.
- **Sí:** solo la paleta CRT de Asteroides; título, naves y arte propios. *(Heredado del spec 07.)*
- **Sí:** los dos HUD (el del canvas y el de React), con los mismos valores. *(Spec 07.)*
- **Sí:** la pausa es de la aplicación (PAUSA / P con `setPaused`); el juego no tiene control propio. *(Spec 07.)*
- **Sí:** el juego aislado en sus archivos, y solo `lib/arcade/index.ts` lo conoce. *(Spec 07.)*
- **Sí:** una fila en `games` y ningún cambio de esquema; el ranking y el guardado salen solos. *(Spec 11.)*
- **Sí:** la migración se aplica en el último paso de código, porque la base es compartida.
- **Sí:** el ranking GLOBAL mezcla ENJAMBRE con los otros juegos aunque sus escalas de puntos no sean comparables. Normalizarlo es otro spec. *(Spec 11.)*
- **No:** controles táctiles, mando, sonido ni `CanvasGame` en este spec.
- **Definición rápida sin aclaraciones detalladas:** el spec lo escribió un agente que no puede preguntar. Las preguntas pendientes están abajo.

---

## Preguntas abiertas

Hay que resolverlas (y corregir el spec si cambia algo) antes de pasarlo a `Aprobado`:

1. **Elección frente a INVASORES.** El TO DO los marca como excluyentes. ¿Se elige ENJAMBRE y INVASORES queda descartado, o se quiere uno de cada y ENJAMBRE debe diferenciarse aún más?
2. **Título.** ¿ENJAMBRE te vale o prefieres otro (p. ej. ZUMBIDO o COLMENA)? El id cambia con él.
3. **Aspecto.** ¿Te vale una formación de "zánganos" y "avispas" (naves con alas, no insectos literales), o quieres una propuesta distinta antes de implementar? Las imágenes de `assets/` son la propuesta.
4. **Dificultad.** ¿Los topes del nivel 9 (picado 230 px/s, bombas 260 px/s, 7 picados a la vez) te parecen bien o los quieres más suaves?
5. **Esperar al picado o disparar a la formación.** Con 40 puntos en formación y 80 en picado, ¿se quiere premiar más el riesgo (p. ej. ×3 en picado) o se deja así?

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| La formación de 26 naves con picados puede ser demasiado fácil o difícil al principio. | Números de partida suaves (intervalo 3,2 s, 3 naves fuera, 150 px/s) y topes en el nivel 9; pregunta abierta 4. |
| Un zángano (20×20) y una avispa se confunden en móvil. | Silueta distinta (patas vs. aguijón y franjas) y criterio de que se distinguen sin color. |
| El HUD sobre la formación se lee mal. | Contorno `#6e8677` de 4 px, ya probado en CULEBRA y PASILLOS; la fila 0 empieza en `y = 56`, por debajo de la puntuación. |
| El recorrido del picado, con tantos parámetros, se implementa distinto de lo especificado. | Un script de Node sobre `lib/arcade/enjambre.ts` con `Math.random` controlado comprueba el recorrido, los topes y el bonus (paso 7). |
| Hay que mover muchos objetos por cuadro (naves, balas, bombas, explosiones). | Máximo de unas 40 entidades; sin asignaciones por cuadro en el bucle (arrays reutilizados, como en `asteroides.ts`). |
| Parecido con un juego comercial. | Sin nombre, arte ni sprites del original; formación, nombres y reglas propios. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| Las puntuaciones de ENJAMBRE (unos 1.240–2.500 por oleada) dominan o desaparecen del ranking GLOBAL. | Aceptado y documentado; la normalización va en otro spec. |
| En móvil no se puede jugar (botonera sin conectar). | Aceptado; va en el spec de controles táctiles. |

---

## Lo que **no** está en este spec

- Reina, portador, cápsula, doble disparo, vidas extra, oleadas de reto y ayuda "?" (variante B).
- Capturas de nave, entrada en escena con trayectorias y más tipos de enemigo.
- Campo panorámico, ratón, táctil, mando, sonido y modo televisor.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
