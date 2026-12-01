# SPEC ?? — Juego jugable: Enjambre (variante B)

> **Estado:** Borrador
> **Depende de:** SPEC 07, SPEC 11, SPEC 12, SPEC 14
> **Fecha:** 2026-12-01
> **Objetivo:** Añadir el juego `enjambre` (ENJAMBRE) a Arcade Vault, diseñado desde una descripción (formación de naves que se mece y lanza picados contra el jugador) y ampliado con reina, portadores con cápsula de doble disparo, vidas extra, oleadas de reto y una ayuda "?", jugable en `/juegos/enjambre/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

Nace de la game jam con el tema "enjambre" y el ángulo DISPAROS; la propuesta completa está en `specs/game-jam/enjambre/` (`propuesta.md`, `spec-a.md`, `spec-b.md`, `diseno.md` y las imágenes de `assets/`). El juego sale de la entrada **ENJAMBRE** de `references/game-suggestions-todo.md` (DISPAROS, coste M–L, "excluyente con INVASORES"): una formación de naves se mece en lo alto de la pantalla y lanza naves en picado contra el jugador, que dispara desde abajo. Es un juego "estilo Galaga" solo como referencia de género; no hay fuente que portar, así que las reglas se definen aquí.

**Qué lo hace distinto de INVASORES** (el otro juego de disparos de la referencia, filas que bajan en bloque): la formación **nunca baja**. Se mece de lado a lado y lo esencial son los **picados individuales y en escuadra**: una nave sale de la formación, cruza el campo hacia donde estabas y suelta bombas, y vuelve a entrar por arriba. En formación las naves no disparan.

Esta es la **variante B**, la ambiciosa. Sobre la base de la variante A (`spec-a.md`) añade: una **reina** que aguanta 2 golpes y lidera escuadras de avispas, **portadores** que sueltan una **cápsula** de doble disparo, **vidas extra**, una **oleada de reto** cada 4 niveles, una formación que **respira** y la **ayuda "?"** de la cabina (spec 14) con un diálogo de naves y objetos. No necesita ninguna extensión del motor: la ayuda y el pausado al cambiar de pantalla completa ya existen. Son alternativas: se promueve una sola de las dos variantes.

**Solo se define lógica propia, con aspecto propio.** El título, las naves y el arte son originales en español (la paleta de Asteroides, sin neón). El patrón es el de los specs 07 (motor y Asteroides), 11 (tablas `games` / `scores`) y 14 (ayuda): un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**.

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta, ayuda y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec. **Referencia visual:** `specs/game-jam/enjambre/diseno.md` y las imágenes `specs/game-jam/enjambre/assets/enjambre-propuesta-sprites.png`, `specs/game-jam/enjambre/assets/enjambre-propuesta-portada-hud.png` y `specs/game-jam/enjambre/assets/enjambre-propuesta-ayuda.png`, cuya fuente es `specs/game-jam/enjambre/assets/propuesta.html`. Los sprites del objeto `SPR` de ese archivo son los que se copian al juego y a la ayuda, fila a fila (como CULEBRA).

**Escrito por un subagente.** Este spec lo redactó un agente de la game jam sin poder preguntar a la persona. Cada decisión que no viene de un spec anterior ni de la entrada del TO DO está marcada "(Decisión mía.)", y lo que no se pudo decidir sin inventar está en "Preguntas abiertas". Hay que resolverlas antes de aprobarlo.

---

## Alcance

**Dentro:**

- `lib/arcade/enjambre-sprites.ts`: los sprites (`SPR`), la tabla de enemigos (`ENEMIGOS`), la cápsula (`CAPSULA`) y la ayuda (`enjambreHelp`, construida desde esas mismas tablas).
- `lib/arcade/enjambre.ts`: `GameFactory` con las reglas de "Reglas" y el dibujo de "Aspecto", incluido su HUD dentro del canvas.
- `lib/arcade/index.ts`: añadir `enjambre` a `ARCADE_GAMES` y a `GAME_HELP`.
- `components/game-cover.tsx`: rama `id === "enjambre"` con la portada de 96×56.
- `supabase/migrations/20261201120000_juego_enjambre.sql`: la fila de `games`, aplicada con el MCP de Supabase.
- Actualizar `CLAUDE.md`.

Sin extensiones del motor ni de la cabina: el botón "?", la tecla H y el diálogo ya existen (spec 14) y funcionan con solo añadir la entrada a `GAME_HELP`.

**Fuera de alcance (para specs futuros):**

- Naves que se capturan, rayos tractores, más tipos de cápsula (escudo, bomba, vida) y cualquier mecánica que no esté en "Reglas".
- Entrada en escena de las naves de la formación con trayectorias (aparece ya colocada; solo la oleada de reto tiene trayectorias).
- Campo panorámico (`resize`): el campo es cuadrado de 480 × 480.
- Ratón (`usesPointer`): el juego no lo usa, así que el imán (spec 10) funciona como en Asteroides.
- Controles táctiles o de móvil (la botonera sigue sin conectar).
- Mando (Gamepad API) y modo televisor con Raspberry Pi.
- Sonido, música y vibración.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, el HUD de React, el modal de fin, las páginas, el header o los estilos (la ayuda usa el botón y el diálogo ya existentes).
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
  'Una formación de naves se mece sobre ti y lanza picados, solas o en escuadra, con bombas contra tu nave. Abate a la reina, recoge las cápsulas de doble disparo y supera las oleadas de reto. Ganas una vida extra cada 20.000 puntos. Tienes tres vidas.',
  '← → o A D: mover · ESPACIO: disparar'
);
```

`lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia. La tecla H de la ayuda es de la cabina y se ve en su botón "?", por eso no va en `controls`.

### Código

```ts
// lib/arcade/enjambre-sprites.ts — datos puros; solo importa el tipo GameHelp de ./help
export const SPR: Readonly<Record<string, readonly string[]>>; // zangano1/2, avispa1/2, reina1/2, portador1/2 y capsula (10 filas de 10), nave (9 filas de 12) y bomba (10 filas de 8)
export type EnemigoId = "zangano" | "avispa" | "reina" | "portador";
export interface Enemigo {
  id: EnemigoId;
  name: string; // "ZÁNGANO"
  sprite: readonly [readonly string[], readonly string[]]; // fotogramas 1 y 2
  hits: number; // golpes para destruirlo (1; 2 la reina)
  forma: number; // puntos en formación
  picado: number; // puntos en picado
}
export const ENEMIGOS: Readonly<Record<EnemigoId, Enemigo>>;
export const CAPSULA: { name: string; sprite: readonly string[]; puntos: number; segundos: number }; // "CÁPSULA", 100, 12
export const enjambreHelp: GameHelp; // 5 filas (4 enemigos y la cápsula) y 3 notas

// lib/arcade/enjambre.ts — estado interno (solo en memoria durante la partida)
type Estado = "forma" | "aviso" | "picado" | "regreso" | "muerto";
interface Nave { // un enemigo
  tipo: EnemigoId; col: number; fila: number; // casilla de la formación
  estado: Estado; x: number; y: number; // centro, en px
  t: number; // segundos en el estado actual (aviso, explosión)
  golpes: number; parpadeo: number; // golpes que le quedan y s de parpadeo tras un impacto (reina)
  escuadra: Escuadra | null; dx: number; dy: number; // desvío respecto al líder en picado
  bomba: number; // s hasta soltar la próxima bomba
}
interface Escuadra { // 1 a 3 naves que pican juntas
  tau: number; x0: number; y0: number; xt: number; lado: 1 | -1; vy: number;
  miembros: Nave[]; abatidos: number; rota: boolean; premio: 300 | 800;
}
interface Reto { // oleada de reto: 20 zánganos con trayectoria fija
  t: number; naves: { grupo: number; n: number; tau: number; vivo: boolean }[]; acertadas: number;
}
// bombas, balas, cápsulas ({x, y}[]), explosiones, textos flotantes, cartel y cartel extra
// nave del jugador: x, inmune (s), explota (s | null), enfriamiento (s), doble (s de doble disparo)
// reloj (avanza solo en update), score, lives, level, siguienteVida, diveTimer, limpia (s)
export const enjambre: GameFactory; // devuelve pauseOnScreenChange: true

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos, culebra, enjambre };
export const GAME_HELP: Partial<Record<GameId, GameHelp>> = { culebra: culebraHelp, enjambre: enjambreHelp };
```

`enjambreHelp` se construye en `lib/arcade/enjambre-sprites.ts` a partir de `ENEMIGOS` y `CAPSULA`, la misma tabla que usa el juego, para que la ayuda no pueda desincronizarse de las reglas. No hay extensiones del motor: el juego usa `g.keys`, `g.handlers`, `g.end` y `pauseOnScreenChange` (spec 12).

### Reglas

Campo cuadrado de 480 × 480 (sin `resize`). Coordenadas en px con el origen arriba a la izquierda; los enemigos, las cápsulas y la nave se tratan por su **centro**. Todos los tiempos avanzan solo en `update`, así que en pausa (incluida la ayuda abierta) se congela todo.

**Nave del jugador**

- Empieza en `x = 240`, `y = 440`. Se mueve en horizontal a 220 px/s con `← →` y `A D` (alias del motor) y no sale de `14 ≤ x ≤ g.W − 14`. `↑ ↓`, `W S` y `Espacio` no la mueven.
- **Disparo:** mientras `Espacio` está pulsada, un disparo cada 0,25 s (`enfriamiento`), siempre que haya hueco. Un disparo normal es 1 bala; con el **doble disparo** son 2 balas en `x − 6` y `x + 6`. Máximo de balas en vuelo: 2 (4 con el doble disparo); si no cabe el disparo entero, no sale. La bala mide 4×10, nace en `(x, 428)` y sube a 420 px/s; desaparece al salir por arriba o al dar a un enemigo.
- **Hitbox:** 20 × 14 centrada en la nave (el sprite es de 24 × 18).
- **Vidas:** 3 al empezar, 5 como máximo. Al perder una: explosión de 0,9 s, se borran las bombas, se pierde el doble disparo y, si quedan vidas, la nave reaparece en `x = 240` con 2 s de inmunidad (parpadea; ni las bombas ni el choque con un picado le hacen nada, pero sí puede recoger cápsulas). Al llegar a 0: `handlers.lives(0)`, la explosión de 0,9 s y después `g.end(score)` una sola vez y `return` del `update`.
- **Vida extra:** al llegar la puntuación a 10.000, y después cada 20.000 más (30.000, 50.000…), `lives + 1` (hasta 5; con 5 no se suma, pero el umbral avanza igualmente) y el cartel `VIDA EXTRA` durante 1,2 s. *(Decisión mía.)*

**Formación (oleadas normales)**

- Casillas de 8 columnas (`col` 0…7) por 5 filas (`fila` 0…4). Centro de la casilla: `x = 240 + (col − 3,5) × sep + 56 × sin(reloj)` con `sep = 36 × (1 + 0,10 × sin(1,7 × reloj))` (la formación **respira**), e `y = 70 + 30 × fila + 4 × sin(2 × reloj)`. `reloj` sube con el tiempo desde el inicio de la partida (periodo del balanceo: 6,3 s). La formación **no baja nunca** y con `sep` máxima (39,6) cabe en el campo (límite derecho `240 + 3,5 × 39,6 + 56 + 10 = 444,6`).
- Composición (32 naves): fila 0, 2 REINAS en las columnas 3 y 4; fila 1, 6 AVISPAS en las columnas 1–6; fila 2, 8 ZÁNGANOS; fila 3, 8 naves con PORTADORES en las columnas 2 y 5 y ZÁNGANOS en el resto (6); fila 4, 8 ZÁNGANOS. Total: 2 reinas, 6 avispas, 2 portadores y 22 zánganos.
- Hitbox de un enemigo: 16 × 16 centrada (el sprite es de 20 × 20). Una bala que lo toca le quita 1 golpe y desaparece; al llegar a 0 golpes, el enemigo se destruye. La REINA tiene 2 golpes: tras el primero parpadea 0,3 s (alterna cada 0,05 s) y sigue en su estado; el resto, 1.

**Puntos**

| Enemigo | Golpes | En formación (`forma` y `aviso`) | En picado (`picado` y `regreso`) |
| --- | --- | --- | --- |
| ZÁNGANO | 1 | 40 | 80 |
| AVISPA | 1 | 60 | 120 |
| PORTADOR | 1 | 60 | 120 |
| REINA | 2 | 150 | 300 |
| CÁPSULA (recogida) | — | +100 | — |

- **Escuadra abatida:** si los **tres** miembros de una escuadra mueren por balas antes de que ninguno salga por abajo o choque con la nave, el último abatido da además **+300** (**+800** si la lidera una REINA).
- Los puntos no se multiplican por el nivel. Un enemigo que muere por chocar con la nave no da puntos.
- Un texto flotante (`+40`, `+300`…) sale donde muere cada enemigo o se recoge una cápsula.

**Portador y cápsula**

- Al destruir un PORTADOR, en cualquier estado, suelta una CÁPSULA en su posición. Baja recta a 80 px/s sin girar, mide 20 × 20 (hitbox 16 × 16) y desaparece al pasar `y > g.H + 10`.
- Si su hitbox toca la de la nave (también con inmunidad), se recoge: `+100` y **doble disparo** durante 12 s (`doble = 12`; si ya estaba activo, vuelve a 12). Cuenta atrás en `update`; al llegar a 0 se vuelve al disparo simple.

**Picados**

- Un temporizador `diveTimer` lanza un picado cuando llega a 0, y se rearma en `intervalo(n) × rnd(0,8; 1,2)`, con `intervalo(n) = max(1,4; 3,2 − 0,22 × (n − 1))` s y `n` el nivel (oleada). Empieza en 2,0 s al comenzar cada oleada normal (1,6 s de cartel más 0,4 s). No cuenta atrás durante el cartel, la explosión de la nave ni mientras no quede ninguna nave en formación.
- **Tope de naves fuera de formación** (en `aviso` o `picado`; las de `regreso` no cuentan): `min(7, 3 + floor((n − 1) / 2))`. Si no hay hueco, el lanzamiento se aplaza 0,5 s.
- **Qué se lanza:** con probabilidad `min(0,5; 0,15 + 0,05 × (n − 1))` una **escuadra de 3**. Con probabilidad 0,25 la líder es una **REINA** en formación con dos AVISPAS en formación de escolta (si no existen, no se elige esa opción); si no, la líder es una AVISPA en formación al azar con dos ZÁNGANOS de escolta. Los escoltas son los dos del tipo pedido más cercanos a la líder (distancia de Manhattan entre casillas; a igual distancia, el de menor fila y columna). Los portadores nunca escoltan. Si no hay hueco para 3 o no existen dos escoltas del tipo pedido en formación, se lanza solo una nave: cualquiera en formación al azar (REINA y PORTADOR incluidos).
- **Aviso:** 0,4 s en su sitio (siguiendo el balanceo), temblando ±1 px en `x` (alterna cada 0,05 s) y con el aleteo rápido.
- **Picado:** la escuadra guarda `x0, y0` (su posición al empezar), `xt` (la `x` de la nave del jugador en ese instante, entre 30 y `g.W − 30`), `lado` (±1 al azar) y baja a `vy(n) = min(230; 150 + 10 × (n − 1))` px/s. Con `s = (y − y0) / (g.H + 20 − y0)` entre 0 y 1, la `x` del líder va en línea recta de `x0` a `xt`, que alcanza al llegar a `y = 440`, más el zigzag `lado × 28 × sin(3π × s)`. Los escoltas siguen el mismo recorrido con desvío `(−26, −16)` y `(+26, −16)` px. Si el líder muere, la escuadra sigue su recorrido igual: es el recorrido, no el líder, lo que guía.
- **Bombas:** una nave en picado, con `90 ≤ y ≤ 380`, suelta una bomba cuando su temporizador `bomba` llega a 0 (la primera a los 0,4 s de empezar el picado; después, cada `rnd(0,9; 1,5)` s). La bomba nace en `(x, y + 10)`, mide 8 × 10 y baja recta a `min(260; 170 + 10 × (n − 1))` px/s. Si ya hay `min(8; 4 + floor((n − 1) / 2))` bombas en pantalla, no se suelta y el temporizador se rearma. Las naves en formación no sueltan bombas.
- **Salida y regreso:** al pasar `y > g.H + 20`, la nave deja el picado (la escuadra queda `rota`), reaparece en `y = −20` con la `x` de su casilla, baja a 140 px/s siguiendo la `x` de su casilla hasta la `y` de esta y vuelve a `forma`. Mientras tanto (`regreso`) es vulnerable y vale los puntos de picado.
- **Choque:** una nave en `picado` o `regreso` cuyo hitbox toque el de la jugadora (sin inmunidad) destruye las dos: la jugadora pierde una vida y el enemigo explota sin dar puntos (un portador así destruido no suelta cápsula; una reina, igual, se destruye de golpe). La bomba que toca la hitbox de la jugadora (sin inmunidad) se pierde y quita una vida.

**Oleada de reto** *(solo en esta variante)*

- Si el nivel `n` es múltiplo de 4 (4, 8, 12…), la oleada es de **reto**: no hay formación, ni picados, ni bombas. El cartel es `OLEADA n` con la línea `RETO` debajo (1,6 s).
- Salen **20 ZÁNGANOS** en 4 grupos de 5. El grupo `k` (0…3) empieza a los `1,6 + 2,0 × k` s del inicio de la oleada y sus naves salen cada 0,3 s. Cada nave, con `τ` los segundos desde que salió: `y = −20 + 120 × τ` y `x = 240 + lado × 180 × cos(1,1 × τ)`, con `lado = +1` en los grupos 0 y 2 y `−1` en los 1 y 3. Aletean rápido. Pasan por el campo en curva y desaparecen al pasar `y > g.H + 20`. No disparan y no hacen daño a la nave.
- Cada una que cae por una bala suma **100** (una bala, un golpe; hitbox de 16 × 16). Si caen las 20, **+1.000** y el cartel `PERFECTO +1.000` durante 1,2 s. *(Decisión mía.)*
- La oleada acaba cuando las 20 han caído o salido del campo; 1,2 s después empieza la siguiente (`level + 1`, oleada normal con `n` como nivel).

**Oleadas y nivel**

- Una oleada normal termina cuando no queda ningún enemigo (en cualquier estado) y han acabado sus explosiones. Se borran las bombas y, tras 1,2 s, empieza la siguiente: `level + 1`, la formación completa de nuevo en sus casillas (o el reto, si toca), el cartel `OLEADA n` y `diveTimer = 2,0`. Las cápsulas en vuelo se conservan.
- El nivel (`n`) solo cambia estos números: intervalo, tope de naves en picado, probabilidad de escuadra, velocidad del picado, de las bombas y tope de bombas. Los topes se alcanzan en el nivel 9 (intervalo 1,44; picado 230) y no sigue subiendo más. Un reto cuenta como nivel, pero no tiene dificultad.
- La partida empieza en el nivel 1 y termina solo al perder las vidas.
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` al destruir, abatir o recoger; `lives` al perder o ganar una; `level` al empezar cada oleada.
- **Pausa al cambiar de pantalla completa:** `pauseOnScreenChange: true`, como BLOQUES, LADRILLOS y CULEBRA. *(Decisión mía.)*

**Puntuación orientativa:** una oleada normal de 32 naves vale entre 1.660 (todas abatidas en formación) y 3.320 (todas en picado), más 100 por cápsula y 300 u 800 por escuadra abatida; un reto vale 2.000 más 1.000 de bonus. El entero siempre cabe en el rango 0–99 999 999 de `scores`.

### Aspecto (paleta `crt-*`, spec 04)

Detalle completo, sprites y animaciones en `specs/game-jam/enjambre/diseno.md`. Resumen:

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Fondo en movimiento | 24 cuadrados de 2×2 `#2f3b34` que bajan 24 px/s (se congelan en pausa) |
| Nave (tú) | sprite `nave` 12×9 a ×2 (24×18), negro, con hueco de cabina |
| ZÁNGANO | sprite 10×10 a ×2 (20×20), negro macizo con dos ojos de hueco y patas |
| AVISPA | sprite 10×10 a ×2 (20×20), negro con tres franjas `#2f3b34` y aguijón |
| REINA | sprite 10×10 a ×2 (20×20), negro con corona de 3 picos y collar `#2f3b34` |
| PORTADOR | sprite 10×10 a ×2 (20×20), solo contorno negro, interior hueco con un núcleo `#2f3b34` |
| CÁPSULA | sprite 10×10 a ×2 (20×20), cuadrado de contorno negro con dos barras negras |
| Bala | rectángulo 4×10 `#000000` macizo |
| Bomba | sprite `bomba` 8×10 a ×1: rombo con contorno `#000000` de 1 px y relleno `#2f3b34` |
| Explosiones y textos flotantes | cuadrados `#000000` y `#2f3b34`; textos Press Start 2P 8 px |
| Cartel de oleada | `OLEADA n`, Press Start 2P 16 px, centrado en (W/2, 250), 1,6 s, contorno `#6e8677` de 6 px; en un reto, debajo `RETO` en 12 px en (W/2, 276) |
| Carteles `VIDA EXTRA` y `PERFECTO +1.000` | Press Start 2P 12 px, centrados en (W/2, 300) y (W/2, 330), 1,2 s, mismo contorno |
| HUD del canvas: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`, con contorno `#6e8677` de 4 px por debajo (`strokeText`) |
| HUD del canvas: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12`, mismo contorno |
| HUD del canvas: vidas | una nave a ×1 (12×9) por vida sobre una placa `#6e8677` de 16×13, desde `x = 10` cada 18 px, en `y = 34` (hasta 5) |
| HUD del canvas: doble disparo | solo mientras está activo: icono `capsula` a ×1 (10×10) en (12, 56) y una barra de contorno negro de 2 px y 48×8 en (27, 58), rellena de negro `48 × tiempo / 12` px |
| Portada 96×56 | la formación (3 filas de 6 naves pequeñas), un picado con su estela, tu nave y su bala, con los cuatro tonos de `game-cover.tsx` |

Los enemigos se distinguen sin color por la **silueta y el relleno**: zángano macizo con patas, avispa rayada con aguijón, reina con corona de tres picos, portador hueco y cápsula cuadrada con dos barras. La bala (rectángulo) y la bomba (rombo con contorno) por la forma y el relleno. El HUD se dibuja el último. Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`. Abajo a la derecha no hay HUD (ahí está el botón "VENTANA").

### Ayuda "?" (cabina)

Como en `specs/game-jam/enjambre/assets/enjambre-propuesta-ayuda.png`, con el botón y el diálogo genéricos del spec 14 (no cambia nada en la cabina): diálogo `ENJAMBRE: NAVES Y OBJETOS` con 5 filas (sprite en el fotograma 1, nombre, puntos y efecto) y 3 notas.

| Fila | Puntos | Efecto |
| --- | --- | --- |
| ZÁNGANO | `40 / 80` | 1 golpe · el más común · pica solo o de escolta |
| AVISPA | `60 / 120` | 1 golpe · lidera escuadras de zánganos |
| REINA | `150 / 300` | 2 golpes · lidera escuadras de avispas |
| PORTADOR | `60 / 120` | 1 golpe · al caer suelta una cápsula |
| CÁPSULA | `+100` | recógela con la nave: doble disparo 12 s |

Notas: "Los puntos van en formación / en picado. Abatir a los tres de una escuadra: +300 (+800 si la lidera una REINA)." · "Cada 4.ª oleada es de reto: 20 zánganos que no atacan, +100 cada uno y +1.000 si caen todos." · "Vida extra a los 10.000 y cada 20.000 puntos (máximo 5). Una bomba o un choque con un picado: -1 vida."

### Controles

| Entrada | Acción |
| --- | --- |
| `← →` o `A D` | mover la nave |
| `Espacio` (mantenida) | disparar (un disparo cada 0,25 s; 2 balas con el doble disparo) |
| `↑ ↓`, `W S` | nada |
| `H` o botón "?" | abrir / cerrar la ayuda (pausa la partida; de la cabina) |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa |

El imán (spec 10) funciona como en Asteroides y CULEBRA: ENJAMBRE no usa el ratón.

---

## Plan de implementación

1. **Sprites, tabla y ayuda.** Crear `lib/arcade/enjambre-sprites.ts` con `SPR` copiado fila a fila de `specs/game-jam/enjambre/assets/propuesta.html`, `ENEMIGOS`, `CAPSULA` y `enjambreHelp`. Pasa `npx tsc --noEmit` y `npm run lint`. Sin cambios visibles.
2. **Lógica base.** Crear `lib/arcade/enjambre.ts` con la nave, el disparo, la formación que se mece y respira (32 naves, reina de 2 golpes), los puntos en formación, las oleadas, los avisos `score` / `lives` / `level` / `end`, `pauseOnScreenChange: true` y un dibujo mínimo con la paleta (rectángulos). Añadir `enjambre` a `ARCADE_GAMES`. Pasa tsc y lint. Sin cambios visibles (todavía no hay fila en `games`).
3. **Picados, escuadras y bombas.** Añadir al `update` el temporizador de picados, el aviso, el recorrido, las escuadras (de avispa y de reina) con su bonus, el regreso, las bombas y el choque. Pasa tsc y lint.
4. **Portadores, cápsulas, doble disparo y vidas extra.** Soltar la cápsula al destruir un portador, recogerla, el doble disparo con su cuenta atrás, los umbrales de vida extra y el cartel `VIDA EXTRA`. Pasa tsc y lint.
5. **Oleada de reto.** Los 20 zánganos con trayectoria cada cuarto nivel, su bonus y el cartel `RETO` / `PERFECTO +1.000`. Pasa tsc y lint.
6. **Aspecto y HUD del canvas.** Completar `draw()` según "Aspecto" y `diseno.md`: sprites con aleteo, fondo, explosiones, parpadeo de la reina, textos flotantes, carteles y el HUD con contorno, incluida la barra del doble disparo. Pasa tsc y lint.
7. **Portada.** Rama `id === "enjambre"` en `components/game-cover.tsx`. Pasa tsc y lint.
8. **Ayuda registrada.** Añadir `enjambre: enjambreHelp` a `GAME_HELP` en `lib/arcade/index.ts`. Manual: el botón "?" y la tecla H abren el diálogo en ENJAMBRE y no aparecen en los demás juegos salvo CULEBRA. Pasa tsc y lint.
9. **Fila en `games`.** Escribir `supabase/migrations/20261201120000_juego_enjambre.sql`, comprobar con `execute_sql` que el id `enjambre` no existe, aplicarla con el MCP (`apply_migration`) y comprobar la fila con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca` (también con el filtro DISPAROS), `/juegos/enjambre/jugar` se juega y el Salón de la Fama tiene la pestaña ENJAMBRE.
10. **Verificación y documentación.** Recorrer los criterios con el navegador (Playwright MCP, o `playwright-core` con el Chrome del sistema como en los specs 13 y 14) a 1280×900 y 390×844, y con un script de Node sobre `lib/arcade/enjambre.ts` (con `Math.random` controlado) para las reglas difíciles de provocar a mano (escuadra abatida, reina, cápsula, vida extra, reto perfecto, choque, tope de bombas, fin de partida). Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con el número de spec y ENJAMBRE, `ARCADE_GAMES`, `GAME_HELP`, la numeración de los borradores de mando y táctil) y `.claude/rules/juegos.md` si menciona los juegos con `pauseOnScreenChange` o con ayuda. `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

**Integración**

- [ ] Existe `lib/arcade/enjambre.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques`, `ladrillos`, `culebra` y `enjambre`; `GAME_HELP` contiene `culebra` y `enjambre`.
- [ ] Aislamiento: `git grep -n "enjambre" -- lib/arcade/engine.ts components/play-screen.tsx components/game-help-dialog.tsx` no devuelve nada, y `lib/arcade/enjambre.ts` solo importa de `./engine` y `./enjambre-sprites`.
- [ ] `games` tiene una fila con `id = 'enjambre'`, `title = 'ENJAMBRE'`, `category = 'DISPAROS'` y los tres textos de este spec, y existe `supabase/migrations/20261201120000_juego_enjambre.sql`.
- [ ] `/juegos/enjambre` y `/juegos/enjambre/jugar` responden 200.
- [ ] `/biblioteca` muestra la tarjeta ENJAMBRE con su portada, la categoría DISPAROS y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro DISPAROS la muestra.

**Juego**

- [ ] Tras "CARGANDO...", se ven la formación de 32 naves (2 reinas, 6 avispas, 8 zánganos, 8 con 2 portadores y 8 zánganos, de arriba abajo), el cartel `OLEADA 1` y la nave en el centro abajo.
- [ ] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1` y tres naves pequeñas.
- [ ] `← →` y `A D` mueven la nave a 220 px/s sin salir de `14 ≤ x ≤ g.W − 14`; `↑ ↓` y `W S` no hacen nada.
- [ ] Con `Espacio` mantenida salen balas cada 0,25 s, nunca más de 2 a la vez, a 420 px/s.
- [ ] La formación se mece 56 px a cada lado con periodo de 6,3 s, la separación entre columnas respira entre 32,4 y 39,6 px, nunca baja y ninguna nave se sale del campo.
- [ ] Destruir un zángano en formación suma 40, una avispa o un portador 60 y una reina 150; en picado suman 80, 120, 120 y 300.
- [ ] La reina aguanta 2 balas: tras la primera parpadea 0,3 s y sigue; la segunda la destruye.
- [ ] Durante el cartel (1,6 s) y 0,4 s más no sale ningún picado; el primero empieza a los 2,0 s de la oleada.
- [ ] Una nave en aviso tiembla 0,4 s antes de bajar; en picado va hacia la `x` que tenía la nave al empezar, a 150 px/s en el nivel 1, con zigzag.
- [ ] Las escuadras son tres naves en V (avispa con dos zánganos, o reina con dos avispas); abatir a los tres con balas suma además 300 (800 si la lidera una reina), y si uno sale por abajo o choca no hay bonus.
- [ ] Una nave en picado suelta su primera bomba a los 0,4 s, a 170 px/s en el nivel 1, y no hay más de 4 bombas a la vez en el nivel 1. Las naves en formación no sueltan bombas.
- [ ] Al salir por abajo, la nave reaparece por arriba y vuelve a su casilla.
- [ ] Una bomba o un choque con un picado quitan 1 vida: VIDAS baja en 1, hay explosión de 0,9 s, las bombas desaparecen, se pierde el doble disparo y la nave reaparece en el centro con 2 s de parpadeo en los que no le pasa nada. Un enemigo que choca explota sin dar puntos.
- [ ] Al destruir un portador sale una cápsula que cae a 80 px/s; al tocarla, suma 100, aparece la barra del HUD llena y salen 2 balas por disparo (en `x − 6` y `x + 6`, hasta 4 en vuelo) durante 12 s; recoger otra recarga la barra a 12 s.
- [ ] Al llegar a 10.000 puntos VIDAS sube en 1 y sale `VIDA EXTRA` 1,2 s; la siguiente a 30.000. Nunca pasa de 5.
- [ ] Al destruir al último enemigo, 1,2 s después NIVEL pasa a 2, vuelve la formación completa y sale `OLEADA 2`; con el nivel suben los topes y velocidades de "Reglas" (picado a 160 px/s en el nivel 2).
- [ ] La oleada 4 es de reto: sale `OLEADA 4` con `RETO`, no hay formación ni picados ni bombas, salen 20 zánganos en 4 grupos de 5 por curvas, cada uno que cae suma 100, y las naves de reto no hacen daño al tocar a la nave.
- [ ] Abatir los 20 de un reto suma 1.000 más y sale `PERFECTO +1.000`; abatir menos, no. 1,2 s después de acabar el reto, NIVEL pasa a 5 y empieza una oleada normal.
- [ ] Al perder la última vida, VIDAS pasa a 0, tras la explosión el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [ ] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [ ] "JUGAR DE NUEVO" empieza con la formación completa, 0 puntos, 3 vidas, nivel 1 y sin doble disparo, sin duplicar el bucle (la velocidad no cambia tras reiniciar).
- [ ] PAUSA y la tecla P congelan el juego (balanceo, aleteo, fondo, explosiones, bombas, cápsulas, doble disparo y temporizadores) y REANUDAR continúa desde el mismo punto. En pausa, las teclas del juego no actúan.
- [ ] Al entrar o salir de pantalla completa con la partida en marcha, el juego se pausa; si ya estaba en pausa, sigue en pausa.
- [ ] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [ ] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación de `Espacio` dispara una sola bala.

**Ayuda**

- [ ] En ENJAMBRE, la barra superior muestra el botón "?"; la tecla H y el botón abren el diálogo `ENJAMBRE: NAVES Y OBJETOS` con las 5 filas (sprite, nombre, puntos y efecto) y las 3 notas de este spec, y "SEGUIR JUGANDO" recibe el foco.
- [ ] Con el diálogo abierto la partida está en pausa y P no hace nada; "SEGUIR JUGANDO", Esc y H lo cierran y la partida vuelve al estado que tenía.
- [ ] Los 5 sprites de la ayuda son los de `ENEMIGOS` y `CAPSULA` (los mismos del juego) y los puntos de las filas coinciden con la tabla de "Puntos".
- [ ] En Asteroides, BLOQUES y LADRILLOS el botón "?" no aparece y H no hace nada; en CULEBRA sigue igual.
- [ ] A 390×844 el diálogo cabe (el cuerpo hace scroll) y la página no tiene scroll horizontal.

**Aspecto**

- [ ] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88" -- lib/arcade/` no devuelve nada.
- [ ] Los 11 sprites (`zangano1/2`, `avispa1/2`, `reina1/2`, `portador1/2`, `capsula`, `nave` y `bomba`) son, fila a fila, los de `SPR` en `specs/game-jam/enjambre/assets/propuesta.html`.
- [ ] Zángano, avispa, reina, portador y cápsula se distinguen sin color por su silueta y relleno, y la bala (rectángulo) de la bomba (rombo con contorno).
- [ ] El HUD del canvas se lee encima de la formación y de los picados (contorno `#6e8677`) y no hay nada del HUD en la esquina inferior derecha.
- [ ] La portada de ENJAMBRE solo usa los cuatro tonos de `game-cover.tsx` y muestra la formación, un picado con su estela, la nave y su bala.
- [ ] La cabina (salvo el botón "?" en ENJAMBRE), el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [ ] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES, LADRILLOS, CULEBRA y ENJAMBRE. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [ ] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'enjambre'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [ ] Esa fila aparece al recargar en el top 10 de `/juegos/enjambre`, en GLOBAL y en la pestaña ENJAMBRE, y como mejor puntuación de la tarjeta.

**Calidad**

- [ ] Asteroides funciona igual: HUD 0 / 3 / 1, el imán, la pausa, el fin y el guardado siguen igual, y no se pausa al cambiar de pantalla completa.
- [ ] BLOQUES, LADRILLOS y CULEBRA funcionan igual (controles, pausa al cambiar de pantalla completa, LADRILLOS sin imán y con ratón, CULEBRA con su ayuda "?").
- [ ] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'`.
- [ ] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [ ] `CLAUDE.md` describe ENJAMBRE, `GAME_HELP` con `enjambre` y el número de spec.

---

## Decisiones tomadas y descartadas

- **Sí:** juego de formación que se mece y pica, no de filas que bajan. *(Decisión mía, de la entrada ENJAMBRE del TO DO.)* Es lo que lo separa de INVASORES.
- **Sí:** título ENJAMBRE e id `enjambre`. *(Decisión mía.)* Nombre propio en español, ya reservado en el TO DO.
- **No:** "GALAGA" ni "GALAXIAN". Son marcas; "estilo Galaga" solo aparece como referencia de género en el texto explicativo.
- **Sí:** categoría DISPAROS, sin migración del CHECK. *(Heredado del TO DO.)*
- **Sí:** formación de 8 × 5 casillas con 32 naves. *(Decisión mía.)* A 36 px (hasta 39,6 al respirar) y con 56 px de balanceo cabe en 480 de ancho; las 5 filas dan sitio a reina, avispas, portadores y zánganos.
- **Sí:** la formación no baja nunca y sus naves no disparan; solo los picados sueltan bombas. *(Decisión mía.)* Diferencia clara con INVASORES.
- **Sí:** la formación respira (la separación varía ±10 %). *(Decisión mía.)* Es lo que la hace "enjambre" y no una rejilla que se desplaza; cuesta una línea en el cálculo de la casilla.
- **Sí:** el picado apunta a la `x` que tenía la jugadora al empezar, con zigzag; el recorrido guía a la escuadra, no el líder. *(Decisión mía.)*
- **Sí:** la reina aguanta 2 golpes, vale 150 / 300 y lidera escuadras de avispas con premio de 800. *(Decisión mía.)* Es el objetivo de riesgo y recompensa.
- **Sí:** 2 portadores fijos por oleada (columnas 2 y 5 de la fila 3) y una cápsula de doble disparo de 12 s. *(Decisión mía.)* Es determinista, fácil de verificar y da un poder al alcance sin romper el juego: el límite es 4 balas en vuelo.
- **No:** una cápsula que ya suponga escudo o vidas. Un solo objeto mantiene la ayuda corta; los demás, en otro spec.
- **Sí:** vida extra a los 10.000 y cada 20.000 más, con máximo 5. *(Decisión mía.)* Con unos 1.700–3.300 puntos por oleada la primera llega hacia la 4.ª oleada y no regala partidas infinitas.
- **Sí:** oleada de reto cada 4 niveles con 20 zánganos en curvas, 100 puntos cada uno y 1.000 de bonus por perfecto. *(Decisión mía.)* Rompe el ritmo y premia la puntería sin riesgo.
- **No:** un reto con riesgo (naves que disparan). Si no, sería otra oleada normal.
- **Sí:** el choque con un picado quita vida y destruye al enemigo sin puntos. *(Decisión mía.)* Evita farmear embistiendo.
- **Sí:** 2 balas a la vez (4 con el doble disparo), una salva cada 0,25 s al mantener Espacio. *(Decisión mía.)*
- **Sí:** los topes de dificultad se alcanzan en el nivel 9. *(Decisión mía.)* Sin tope, el picado y las bombas acaban imposibles.
- **Sí:** la ayuda "?" con las 5 filas y 3 notas, construida desde `ENEMIGOS` y `CAPSULA`. *(Decisión mía.)* Misma técnica que `culebraHelp`: no se desincroniza de las reglas. El botón, la tecla H y el diálogo ya existen (spec 14); este spec solo añade la entrada en `GAME_HELP`.
- **Sí:** el reloj de animación avanza solo en `update`. *(Decisión mía, como en los specs 14 y 15.)*
- **Sí:** `pauseOnScreenChange: true`. *(Decisión mía, como BLOQUES, LADRILLOS y CULEBRA.)*
- **Sí:** los sprites viven en `lib/arcade/enjambre-sprites.ts`, copiados fila a fila del `SPR` de la propuesta. *(Decisión mía, como CULEBRA.)*
- **Sí:** HUD encima del campo con contorno `#6e8677` (como CULEBRA y PASILLOS), vidas bajo la puntuación (`y = 34`) y la barra del doble disparo bajo las vidas (`y = 56`). *(Decisión mía.)*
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
2. **Variante.** ¿La B entera, o la A y las piezas de la B (reina, cápsula, reto, vidas extra) en specs posteriores?
3. **Título.** ¿ENJAMBRE te vale o prefieres otro (p. ej. ZUMBIDO o COLMENA)? El id cambia con él.
4. **Aspecto.** ¿Te vale una formación de "zánganos", "avispas", "reina" y "portadores" (naves con alas, no insectos literales)? Las imágenes de `assets/` son la propuesta.
5. **Doble disparo.** ¿12 s y 4 balas en vuelo son demasiado poder? Con 2 portadores por oleada la cápsula está activa buena parte de cada oleada.
6. **Reto.** ¿Cada 4 niveles y con 20 naves, o más raro? El reto cuenta como nivel y por tanto sube el NIVEL del HUD sin que suba la dificultad.
7. **Vidas extra.** ¿Umbrales 10.000 y cada 20.000, o más generosos?

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| La variante es grande (reina, cápsulas, reto, ayuda): puede alargar la implementación. | El plan la reparte en 10 pasos que se pueden detener tras el 3 y tener la variante A jugable; los pasos 4 y 5 se pueden dejar para otro spec. |
| La formación de 32 naves con picados puede ser demasiado fácil o difícil al principio. | Números de partida suaves (intervalo 3,2 s, 3 naves fuera, 150 px/s) y topes en el nivel 9; pregunta abierta 5. |
| Los 5 tipos de nave (20×20) se confunden entre sí en móvil. | Silueta distinta y sprites enseñados a ×3 en la ayuda; criterio de que se distinguen sin color. |
| El doble disparo hace las oleadas triviales. | 12 s, 4 balas máximo y se pierde al morir; pregunta abierta 5. |
| El botón "?" cambia la barra de la cabina (diseño aprobado en el spec 14). | Ya existe y solo aparece en juegos con `GAME_HELP`; el criterio de ayuda comprueba que los demás no cambian. |
| El HUD sobre la formación se lee mal. | Contorno `#6e8677` de 4 px, ya probado en CULEBRA y PASILLOS. La fila 0 empieza en `y = 60` y solo tiene las 2 reinas, en el centro; la barra del doble disparo (`x` de 12 a 75, `y` de 56 a 66) queda a la izquierda; criterio de aspecto. |
| El recorrido del picado y del reto, con tantos parámetros, se implementa distinto de lo especificado. | Un script de Node sobre `lib/arcade/enjambre.ts` con `Math.random` controlado comprueba el recorrido, los topes y los bonus (paso 10). |
| Hay que mover muchos objetos por cuadro (32 naves, balas, bombas, cápsulas, explosiones). | Máximo de unas 60 entidades; sin asignaciones por cuadro en el bucle (arrays reutilizados, como en `asteroides.ts`). |
| Parecido con un juego comercial. | Sin nombre, arte ni sprites del original; formación, nombres y reglas propios. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| Las puntuaciones de ENJAMBRE (unos 1.700–3.500 por oleada) dominan o desaparecen del ranking GLOBAL. | Aceptado y documentado; la normalización va en otro spec. |
| En móvil no se puede jugar (botonera sin conectar). | Aceptado; va en el spec de controles táctiles. |

---

## Lo que **no** está en este spec

- Capturas de nave, rayos tractores, más tipos de cápsula y entrada en escena de la formación con trayectorias.
- Campo panorámico, ratón, táctil, mando, sonido y modo televisor.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
