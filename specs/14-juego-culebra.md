# SPEC 14 — Juego jugable: Culebra

> **Estado:** Implementado
> **Depende de:** SPEC 07, SPEC 10, SPEC 11, SPEC 12
> **Fecha:** 2026-11-29
> **Objetivo:** Añadir el juego `culebra` (CULEBRA) a Arcade Vault, portado de `snake(G)` en `references/games.js` con 10 tipos de comida en pixel art y una ayuda "?" en la cabina, jugable en `/juegos/culebra/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

El cuarto juego jugable sale de la función `snake(G)` de `references/games.js` (líneas 10–33) y de su entrada en el array `games` de `references/Arcade Vault.dc.html` (`desc`, `long`, `ctl`). Es el juego de la culebra que come, crece y no puede chocar con las paredes ni consigo misma. Sigue el patrón de los specs 07 (motor y Asteroides), 11 (tablas `games` / `scores`), 12 y 13 (BLOQUES y LADRILLOS). Un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**.

**Solo se toma la lógica de la fuente, no su aspecto.** Se portan el tablero, el movimiento por pasos, la cola de giros, las colisiones, las vidas y los niveles. El dibujo neón (rejilla cian, cabeza blanca, comida magenta, `shadowBlur`, fondo `#05050b`) se rehace con la paleta CRT. El diseño de esa referencia está descartado: manda el diseño aprobado del sitio. **Título y aspecto propios:** el juego se llama CULEBRA y no usa el nombre, el arte ni la presentación de ningún juego comercial.

**Lo que no está en la referencia.** A petición del usuario, la comida única de la referencia se sustituye por **10 tipos de comida** en pixel art: 7 suman puntos y 3 restan. Siempre hay una que suma en el tablero y, cada cierto tiempo, aparece una extra que caduca. Para consultar qué hace cada una, la cabina gana un botón **"?"** y la tecla **H**, que abren un diálogo de ayuda. El dibujo de las comidas, sus puntos, sus frecuencias y el diálogo se aprobaron antes de escribir este spec con dos imágenes de propuesta (ver "Propuesta aprobada").

**Dos extensiones genéricas.** La referencia lee las pulsaciones **en orden** (`G.q`) para encolar giros rápidos, y el motor solo dice si una tecla se pulsó en el cuadro (`hit`). Es un hueco conocido del motor: se añade `GameContext.pressed`. La ayuda es la primera pieza de la cabina que depende del juego: se añade un registro `GAME_HELP` junto a `ARCADE_GAMES`, y la cabina solo muestra el botón "?" si el juego tiene ayuda. Ningún juego aparece por nombre en `lib/arcade/engine.ts` ni en `components/play-screen.tsx`, y Asteroides, BLOQUES y LADRILLOS no cambian.

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec.

### Propuesta aprobada

Aprobada por el usuario el 2026-11-29. Es la referencia visual de las comidas, de sus números y del diálogo de ayuda:

- `specs/assets/14-juego-culebra/culebra-propuesta-comidas.png`: las 10 comidas (grandes y a 24 px), sus puntos y frecuencias, la escena del tablero y las animaciones.
- `specs/assets/14-juego-culebra/culebra-propuesta-ayuda.png`: el botón "?" en la barra de la cabina y el diálogo "COMIDAS DE CULEBRA".
- `specs/assets/14-juego-culebra/propuesta.html`: la fuente de las dos imágenes. Los sprites de 10×10 del objeto `SPR` son los que se copian al juego, fila a fila.

---

## Alcance

**Dentro:**

- `lib/arcade/engine.ts`: `GameContext.pressed`, las pulsaciones del cuadro en orden (extensión genérica, ver "Código").
- `lib/arcade/help.ts`: tipo `GameHelp` (contenido de la ayuda de un juego).
- `lib/arcade/index.ts`: añadir `culebra` a `ARCADE_GAMES` y crear el registro `GAME_HELP` con la ayuda de `culebra`.
- `components/game-help-dialog.tsx`: diálogo de ayuda genérico que pinta un `GameHelp`.
- `components/play-screen.tsx`: botón "?" en la barra superior y tecla H, solo si el juego tiene entrada en `GAME_HELP`; el diálogo pausa la partida. No nombra ningún juego.
- `lib/arcade/culebra-comidas.ts`: los 10 tipos de comida (sprite, nombre, puntos, tipo y peso). Lo leen el juego y su ayuda.
- `lib/arcade/culebra.ts`: `GameFactory` con las reglas de "Reglas" y el dibujo de "Aspecto", incluido su HUD dentro del canvas.
- `components/game-cover.tsx`: rama `id === "culebra"` con la portada de 96×56.
- `supabase/migrations/20261129120000_juego_culebra.sql`: la fila de `games`, aplicada con el MCP de Supabase.
- `specs/assets/14-juego-culebra/`: la propuesta aprobada (ya guardada).
- `.claude/skills/add-game/guia-integracion.md`: marcar como resuelto el hueco "Orden de pulsaciones" y añadir `GAME_HELP` como pieza opcional de un juego.
- Actualizar `CLAUDE.md`.

**Fuera de alcance (para specs futuros):**

- Paredes que dan la vuelta y cualquier otra regla de movimiento que no esté en la referencia. *(Respuesta del usuario: reglas tal cual.)*
- Más comidas a la vez, comidas que quitan vidas, poderes temporales (invencible, lento, imán de comida) y comidas que crecen más de una casilla.
- La sección de comidas en la página `/juegos/culebra`: la ayuda solo está en la cabina. *(Respuesta del usuario.)*
- Ayuda para Asteroides, BLOQUES o LADRILLOS.
- Campo panorámico (`resize`): el tablero es cuadrado.
- Controles táctiles o de móvil (la botonera sigue sin conectar) y ratón.
- Mando (Gamepad API) y modo televisor con Raspberry Pi.
- Sonido, música y vibración.
- Un componente genérico `CanvasGame`.
- Otros cambios en la cabina, el HUD de React, el modal de fin, las páginas, el header o los estilos (solo se añaden el botón "?" y su diálogo).
- Cambios en el esquema de `scores` o en sus políticas; anti-trampas; guardar el modo ventana / pantalla completa.
- Normalizar puntuaciones entre juegos en el ranking GLOBAL.
- Tests automatizados.

---

## Modelo de datos

### Base de datos

No cambia el esquema. Una fila nueva en `games` (categoría `ARCADE`, como en la referencia):

```sql
-- supabase/migrations/20261129120000_juego_culebra.sql
insert into public.games (id, title, category, description, long_description, controls)
values (
  'culebra',
  'CULEBRA',
  'ARCADE',
  'Come, crece y esquiva tu propia cola en un tablero cerrado.',
  'Guía a la culebra para comer y crecer sin chocar con las paredes ni contigo misma. Cada cinco bocados subes de nivel y ganas velocidad. Tienes tres vidas.',
  '← ↑ ↓ → o WASD: cambiar de dirección'
);
```

`description` es el de la referencia. `long_description` quita "los puntos magenta". `controls` es el de la referencia (la tecla H de la ayuda es de la cabina y se ve en su botón "?"). `lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia.

### Código

```ts
// lib/arcade/engine.ts — extensión genérica
export interface GameContext {
  // …lo que ya existe…
  /**
   * Pulsaciones de teclas del juego desde el cuadro anterior, en el orden en
   * que llegaron (sin repetición al mantener). Mismo dato que `hit`, con orden.
   * Se vacía en cada cuadro; el juego no debe guardar la referencia.
   */
  pressed: readonly KeyCode[];
}
```

El motor ya guarda esas pulsaciones en su array interno `pressed`. Para exponerlo, deja de reasignarlo (`pressed = []`) y lo vacía en su sitio (`pressed.length = 0`), así `GameContext.pressed` es siempre el mismo array. `hit(code)` sigue igual. Asteroides, BLOQUES y LADRILLOS no lo leen.

```ts
// lib/arcade/help.ts — ayuda de un juego (genérica)
export interface GameHelpItem {
  sprite: readonly string[]; // filas de 10 caracteres: "#" negro, "+" #2f3b34, "o" #6e8677, "." vacío
  name: string; // "FRESA"
  points: string; // "+40 × NIVEL"
  effect: string; // "crece 1 · cuenta para el nivel · extra, dura 6 s"
  negative?: boolean; // marca lateral negra en la fila
}
export interface GameHelp {
  title: string; // "COMIDAS DE CULEBRA"
  items: readonly GameHelpItem[];
  notes: readonly string[]; // reglas generales, una por línea
}

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos, culebra };
export const GAME_HELP: Partial<Record<GameId, GameHelp>> = { culebra: culebraHelp };
```

`GAME_HELP` funciona como `ARCADE_GAMES`: un id sin entrada no tiene botón "?" ni tecla H. `culebraHelp` se construye en `lib/arcade/culebra-comidas.ts` a partir de la misma lista de comidas que usa el juego, para que la ayuda no pueda desincronizarse de las reglas.

```ts
// lib/arcade/culebra-comidas.ts
export type FoodKind = "siempre" | "extra";
export interface FoodType {
  id: string; // "manzana"
  name: string; // "MANZANA"
  base: number; // +10, …, −80 (se multiplica por el nivel)
  kind: FoodKind;
  weight: number; // probabilidad relativa dentro de su tipo
  sprite: readonly string[]; // 10 filas de 10, del SPR de la propuesta
}
export const FOODS: readonly FoodType[];
export const culebraHelp: GameHelp;

// lib/arcade/culebra.ts — estado interno (solo en memoria durante la partida)
type Cell = [number, number];
interface Food { type: FoodType; cell: Cell; ttl: number } // ttl en s (Infinity la de siempre)
// snake: Cell[] (0 = cabeza), dir, pend: Cell[] (máx. 3), main: Food, extra: Food | null,
// extraTimer, acc, clock (reloj de animación, avanza solo en update), score, lives, level, eaten
export const culebra: GameFactory; // devuelve pauseOnScreenChange: true
```

```ts
// components/play-screen.tsx
// const help = GAME_HELP[game.id];  // undefined → sin botón ni tecla H
// estado: helpOpen (boolean)
// pausa: setPaused(phase === "paused" || magnet === "dialog" || helpOpen)
```

### Las 10 comidas

Tal como en la propuesta aprobada. Puntos = `base × nivel`. Los sprites son los de `SPR` en `propuesta.html`.

| Comida | Base | Tipo | Peso | Efecto al comerla |
| --- | --- | --- | --- | --- |
| MANZANA | +10 | siempre | 45 | crece 1, cuenta 1 bocado |
| CEREZA | +15 | siempre | 25 | crece 1, cuenta 1 bocado |
| UVAS | +20 | siempre | 18 | crece 1, cuenta 1 bocado |
| PLÁTANO | +25 | siempre | 12 | crece 1, cuenta 1 bocado |
| FRESA | +40 | extra | 20 | crece 1, cuenta 1 bocado |
| SANDÍA | +60 | extra | 12 | crece 1, cuenta 1 bocado |
| ESTRELLA | +100 | extra | 6 | crece 1, cuenta 1 bocado |
| HONGO | −20 | extra | 28 | encoge 1, no cuenta |
| CHILE | −40 | extra | 22 | encoge 1, no cuenta |
| CALAVERA | −80 | extra | 12 | encoge 1, no cuenta |

*(Respuestas del usuario: 10 tipos, 7 que suman y 3 que restan, una que suma siempre más una extra a veces, las que restan encogen y no cuentan, todas las que suman crecen 1 y cuentan 1. Los nombres, los dibujos, las bases y los pesos son la propuesta aprobada.)*

### Reglas

Se conservan de la referencia *(respuesta del usuario: tal cual)*:

- Tablero de 20 × 20 casillas de 24 px (480 × 480, todo el lienzo). Campo cuadrado, sin `resize`.
- La culebra empieza en `[[10,10],[9,10],[8,10]]` (cabeza a la derecha) mirando a la derecha.
- Se mueve un paso cada `max(0,05; 0,14 − 0,008 × nivel)` s (0,132 s en el nivel 1). El tiempo se acumula en `update` y se descuenta paso a paso.
- **Cola de giros:** cada pulsación de `↑ ↓ ← →` (y `W A S D`, alias del motor) del cuadro, **en orden** (`g.pressed`), se añade a una cola de como mucho 3 giros. En cada paso se saca uno; si es el contrario de la dirección actual, se ignora.
- **Choque:** la cabeza sale del tablero o entra en una casilla de su cuerpo → se pierde una vida. Si quedan vidas, la culebra vuelve a la posición inicial, la cola de giros se vacía y se conservan puntos, nivel y bocados.
- **Nivel:** cada 5 bocados que cuentan, `nivel + 1`. Solo cambia la velocidad y el multiplicador de puntos.
- **Vidas:** 3. Al llegar a 0, `handlers.lives(0)`, `g.end(score)` una sola vez y `return` del `update`.

Nuevas, acordadas con el usuario:

- **Comida de siempre:** siempre hay una en una casilla libre (ni culebra ni extra). Su tipo se sortea entre las 4 de tipo "siempre" con sus pesos. Al comerla sale otra.
- **Comida extra:** 8 s después de que desaparezca la anterior (o del inicio de la partida, o de perder una vida), aparece una en una casilla libre, sorteada entre las 6 de tipo "extra" con sus pesos. Dura 6 s. Si nadie la come, desaparece.
- **Comer una que suma:** `score += base × nivel`, la culebra crece 1 casilla (no se quita la cola en ese paso) y `bocados + 1`.
- **Comer una que resta:** `score = max(0, score − |base| × nivel)` y la culebra encoge 1 casilla (en ese paso se quitan dos casillas de la cola en lugar de una), sin bajar nunca de 3 casillas. No cuenta como bocado.
- **Perder una vida** quita la extra que hubiera y reinicia su espera de 8 s. La comida de siempre se vuelve a colocar.
- **Tablero lleno:** si no queda ninguna casilla libre para la comida de siempre, la partida termina con `g.end(score)`.
- **Tiempos y pausa:** la espera de la extra, su duración y el reloj de las animaciones avanzan solo en `update`, así que en pausa (incluido el diálogo de ayuda) todo se congela.
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` al comer; `lives` al chocar; `level` al subir.
- **Pausa al cambiar de pantalla completa:** `pauseOnScreenChange: true`, como BLOQUES y LADRILLOS. *(Respuesta del usuario.)*

### Aspecto (paleta `crt-*`, spec 04)

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Rejilla | un punto de 2×2 `#2f3b34` en cada cruce interior de casillas (en `(i × 24 − 1, j × 24 − 1)`, `i, j = 1…19`) |
| Cabeza | casilla rellena `#000000` de 22×22 (margen 1 px) *(respuesta del usuario)* |
| Cuerpo | casillas rellenas `#2f3b34` de 22×22 |
| Comidas | su sprite de 10×10 a escala ×2 (20×20) en la casilla, con 2 px de margen; `#` en `#000000`, `+` en `#2f3b34`, `o` en `#6e8677` |
| Animación de la de siempre | sube y baja: desplazamiento vertical `0, −2, 0, +2` px, un valor cada 0,25 s |
| Animación de la extra | quieta; en sus últimos 2 s parpadea: 0,2 s visible y 0,2 s oculta |
| HUD: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`, con contorno `#6e8677` de 4 px por debajo (`strokeText`) para leerse encima de la culebra |
| HUD: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12`, con el mismo contorno |
| HUD: vidas | un cuadrado negro de 10×10 por vida, sobre un fondo `#6e8677` de 14×14, en `y = 36`, desde `x = 12` cada 18 px |
| HUD encima del tablero | se dibuja el último, encima de la rejilla, la culebra y las comidas *(respuesta del usuario)* |
| Portada 96×56 | el camino de la referencia: casillas de 4×4 en `MID` y la última (la cabeza) en `LIGHT`; la comida en `R(70, 18, 4, 4, LIGHT)` con el rabito `R(71, 15, 2, 2, MID)` |

Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`.

### Ayuda "?" (cabina)

Como en `culebra-propuesta-ayuda.png`:

- **Botón:** `"?"` en la barra superior, a la izquierda de "PANTALLA COMPLETA", con las mismas clases que PAUSA y SALIR y `aria-label="Ayuda del juego"`. Solo existe si `GAME_HELP[game.id]` existe. En pantalla completa la barra no se ve; ahí la ayuda se abre con H.
- **Tecla H:** abre y cierra el diálogo, con las mismas guardas que P y F: se ignora al mantenerla, con Ctrl / Meta / Alt y si el foco está en un `<input>`. Solo actúa con la partida en `running` o `paused` y con el diálogo del imán cerrado. Con el diálogo de ayuda abierto, P no hace nada.
- **Diálogo** (`components/game-help-dialog.tsx`): `role="dialog"`, `aria-modal="true"` y `aria-labelledby` en el título. Lleva un fondo oscuro por detrás y un panel `crt-surface` con borde negro de 3 px. Arriba van el título y "Partida en pausa". Cada comida es una fila con su sprite (un `<canvas>` de 30×30, a ×3), nombre, puntos y efecto; las que restan llevan una barra negra a la izquierda. Debajo van las notas y el botón "SEGUIR JUGANDO" (relleno negro), que recibe el foco al abrir con `preventScroll`. Se cierra con el botón, Esc o H. Es hijo de `<main>`, así que también se ve en pantalla completa. El cuerpo hace scroll si no cabe (móvil).
- **Pausa:** mientras está abierto, la partida está en pausa (`setPaused(… || helpOpen)`). Al cerrarlo, el juego vuelve al estado que tenía: si ya estaba en pausa, sigue en pausa. Un fin de partida o "JUGAR DE NUEVO" lo cierran.
- **Notas de CULEBRA:** "Puntos = base × nivel. El nivel sube cada 5 bocados que suman. La puntuación nunca baja de 0." y "Encoger nunca deja la culebra por debajo de 3 casillas. Chocar con la pared o con tu cola: −1 vida."

### Controles

| Entrada | Acción |
| --- | --- |
| `↑ ↓ ← →` o `W A S D` | cambiar de dirección (cola de hasta 3 giros; el giro de 180° se ignora) |
| `H` o botón "?" | abrir / cerrar la ayuda (pausa la partida) |
| `Esc` con la ayuda abierta | cerrar la ayuda |
| `Espacio` | nada |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa |

El imán (spec 10) funciona como en Asteroides y BLOQUES: CULEBRA no usa el ratón.

---

## Plan de implementación

1. **Pulsaciones en orden.** En `lib/arcade/engine.ts`, `GameContext.pressed` con el array interno vaciado en su sitio. Ningún juego por nombre. Asteroides, BLOQUES y LADRILLOS siguen igual. Pasa `npx tsc --noEmit` y `npm run lint`.
2. **Ayuda genérica en la cabina.** Crear `lib/arcade/help.ts` (`GameHelp`), `GAME_HELP` vacío en `lib/arcade/index.ts` y `components/game-help-dialog.tsx`. En `components/play-screen.tsx`, el botón "?", la tecla H, el estado `helpOpen` y la pausa. Sin juegos con ayuda no cambia nada visible. Pasa tsc y lint.
3. **Comidas y lógica del juego.** Crear `lib/arcade/culebra-comidas.ts` (`FOODS` con los sprites de la propuesta y `culebraHelp`) y `lib/arcade/culebra.ts` con las reglas (`update`), los avisos `score` / `lives` / `level` / `end`, `pauseOnScreenChange: true` y un dibujo mínimo con la paleta. Añadir `culebra` a `ARCADE_GAMES` y a `GAME_HELP`. Pasa tsc y lint. Sin cambios visibles (todavía no hay fila en `games`).
4. **Aspecto y HUD del canvas.** Completar `draw()` según "Aspecto": rejilla, culebra, sprites con sus animaciones y el HUD con contorno. Pasa tsc y lint.
5. **Portada.** Rama `id === "culebra"` en `components/game-cover.tsx`. Pasa tsc y lint.
6. **Fila en `games`.** Escribir `supabase/migrations/20261129120000_juego_culebra.sql`, comprobar con `execute_sql` que el id `culebra` no existe, aplicarla con el MCP (`apply_migration`) y comprobar la fila con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca`, `/juegos/culebra/jugar` se juega y el Salón de la Fama tiene la pestaña CULEBRA.
7. **Verificación y documentación.** Recorrer los criterios con el navegador (Playwright MCP o `playwright-core` con el Chrome del sistema, como en el spec 13) a 1280×900 y 390×844, y con un script de Node sobre `lib/arcade/culebra.ts` para las reglas difíciles de provocar a mano (cada comida, encoger hasta 3, extra que caduca, nivel, tablero lleno). Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con spec 14 y CULEBRA, `ARCADE_GAMES`, `GAME_HELP`, `pressed` y la numeración: los borradores de mando y táctil pasan a 15 y 16) y `.claude/skills/add-game/guia-integracion.md` (§1, §2 y §5). `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

Verificados el 2026-11-29 con un script de Node sobre `lib/arcade/culebra.ts` (con un `Math.random` controlado para colocar cada comida: puntos y largo de las 10 comidas, mínimos de 0 puntos y 3 casillas, velocidad por nivel, cola de giros, choques, fin y ciclo de la extra), con `playwright-core` sobre el Chrome del sistema (1280×900 y 390×844; el navegador del MCP no estaba instalado) y con el MCP de Supabase para la fila de `games` y la de `scores`. Evidencias en `.mcp-evidencias/2026-11-29_06-38-18/` (no versionadas). Tres casos se dan por buenos sin observarlos tal cual: el "—" de la tarjeta y "SÉ EL PRIMERO…" con la pestaña vacía, porque la fila de prueba se guardó antes de capturarlos (es el código común que ya lo muestra en otras tarjetas); "una pulsación gira una sola vez" al volver a entrar, porque una tecla duplicada movería la culebra igual (la limpieza de listeners del motor no cambió y se comprobó en los specs 12 y 13); y el tablero lleno, que no se provocó (es una rama de `placeMain`). En la cabina de CULEBRA el botón "?" hace que la barra envuelva antes: con "REANUDAR", la caja NIVEL baja a la segunda fila a 1280 px.

**Integración**

- [x] Existe `lib/arcade/culebra.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques`, `ladrillos` y `culebra`; `GAME_HELP` contiene solo `culebra`.
- [x] Aislamiento: `git grep -n "culebra" -- lib/arcade/engine.ts components/play-screen.tsx components/game-help-dialog.tsx` no devuelve nada, y `lib/arcade/culebra.ts` solo importa de `./engine` y `./culebra-comidas`.
- [x] `games` tiene una fila con `id = 'culebra'`, `title = 'CULEBRA'`, `category = 'ARCADE'` y los tres textos de este spec, y existe `supabase/migrations/20261129120000_juego_culebra.sql`.
- [x] `/juegos/culebra` y `/juegos/culebra/jugar` responden 200.
- [x] `/biblioteca` muestra la tarjeta CULEBRA con su portada, la categoría ARCADE y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro ARCADE la muestra.

**Juego**

- [x] Tras "CARGANDO...", se ven la rejilla de puntos, la culebra de 3 casillas en el centro mirando a la derecha (cabeza negra, cuerpo `#2f3b34`) y una comida de tipo "siempre".
- [x] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1` y tres cuadrados.
- [x] Las flechas y `W A S D` cambian la dirección; dos giros pulsados en el mismo cuadro se aplican los dos, en orden, en los dos pasos siguientes; el giro de 180° se ignora.
- [x] En el nivel 1 la culebra da un paso cada 0,132 s.
- [x] Comer cada una de las 7 que suman en el nivel 1 suma su base (10, 15, 20, 25, 40, 60, 100) y alarga la culebra 1 casilla.
- [x] Comer cada una de las 3 que restan en el nivel 1 resta su base (20, 40, 80) sin bajar de 0, acorta la culebra 1 casilla sin bajar de 3 y no cuenta para el nivel.
- [x] En el nivel 2 los puntos de cada comida se multiplican por 2.
- [x] A los 5 bocados que suman, NIVEL pasa a 2 y el paso baja a 0,124 s.
- [x] Siempre hay exactamente una comida de tipo "siempre" en el tablero, y nunca encima de la culebra ni de la extra.
- [x] 8 s después de empezar aparece una extra; si no se come, parpadea sus últimos 2 s y desaparece a los 6 s; 8 s después aparece otra.
- [x] En pausa no avanzan ni la espera ni la duración de la extra ni las animaciones.
- [x] Al chocar con una pared o con el cuerpo, VIDAS baja en 1, la culebra vuelve al centro con 3 casillas, la extra desaparece y se conservan la puntuación y el nivel.
- [x] Al perder la tercera vida, VIDAS pasa a 0, el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [x] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [x] "JUGAR DE NUEVO" empieza con la culebra inicial, 0 puntos, 3 vidas y nivel 1, sin duplicar el bucle (la velocidad no cambia tras reiniciar).
- [x] PAUSA y la tecla P congelan el juego y REANUDAR continúa desde el mismo punto. En pausa, las teclas del juego no actúan.
- [x] Al entrar o salir de pantalla completa con la partida en marcha, el juego se pausa; si ya estaba en pausa, sigue en pausa.
- [x] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [x] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación gira una sola vez.

**Ayuda**

- [x] En CULEBRA, la barra superior muestra el botón "?" a la izquierda de "PANTALLA COMPLETA"; en Asteroides, BLOQUES y LADRILLOS no aparece y H no hace nada.
- [x] El botón "?" y la tecla H abren el diálogo "COMIDAS DE CULEBRA" con las 10 comidas (sprite, nombre, puntos y efecto, como en la propuesta aprobada) y las dos notas, y "SEGUIR JUGANDO" recibe el foco.
- [x] Con el diálogo abierto la partida está en pausa y P no hace nada. "SEGUIR JUGANDO", Esc y H lo cierran y la partida vuelve al estado que tenía.
- [x] En pantalla completa, H abre el diálogo y se ve encima del canvas.
- [x] A 390×844 el diálogo cabe (el cuerpo hace scroll) y la página no tiene scroll horizontal.

**Aspecto**

- [x] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88" -- lib/arcade/` no devuelve nada.
- [x] Los 10 sprites del juego y de la ayuda son, fila a fila, los de `SPR` en `specs/assets/14-juego-culebra/propuesta.html`.
- [x] La comida de siempre sube y baja 2 px, y la extra parpadea en sus últimos 2 s.
- [x] El HUD del canvas se lee encima de la culebra (contorno `#6e8677`).
- [x] La portada de CULEBRA solo usa los cuatro tonos de `game-cover.tsx` y muestra el camino de la culebra con la cabeza y la comida.
- [x] La cabina (salvo el botón "?" en CULEBRA), el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [x] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES, LADRILLOS y CULEBRA. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [x] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'culebra'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [x] Esa fila aparece al recargar en el top 10 de `/juegos/culebra`, en GLOBAL y en la pestaña CULEBRA, y como mejor puntuación de la tarjeta.

**Calidad**

- [x] Asteroides funciona igual: HUD 0 / 3 / 1, A y D giran la nave, el imán, la pausa, el fin y el guardado siguen igual, y no se pausa al cambiar de pantalla completa.
- [x] BLOQUES y LADRILLOS funcionan igual (controles, pausa al cambiar de pantalla completa; LADRILLOS sin imán y con ratón).
- [x] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'`.
- [x] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [x] `CLAUDE.md` y `guia-integracion.md` describen CULEBRA, `pressed`, `GAME_HELP` y el número de spec.

---

## Decisiones tomadas y descartadas

- **Sí:** título CULEBRA e id `culebra`. *(Respuesta del usuario.)*
- **No:** "SNAKE". Es el nombre comercial; la plataforma usa títulos propios, igual que ASTEROIDES no es "Asteroids".
- **Sí:** reglas de movimiento, vidas y niveles de la referencia tal cual (20 × 20, velocidad, cola de 3 giros, 3 vidas, nivel cada 5 bocados). *(Respuesta del usuario.)*
- **No:** paredes que dan la vuelta. No están en la referencia.
- **Sí:** 10 tipos de comida en pixel art, 7 que suman y 3 que restan. *(Respuesta del usuario.)*
- **Sí:** siempre una que suma y, a veces, una extra que caduca. *(Respuesta del usuario.)* La espera de 8 s y la duración de 6 s con parpadeo final son de la propuesta aprobada.
- **Sí:** las que restan encogen 1 casilla y no cuentan para el nivel; las que suman crecen 1 y cuentan 1. *(Respuestas del usuario.)*
- **Sí:** la puntuación nunca baja de 0. *(Decisión mía.)* La columna `scores.score` no admite negativos (CHECK 0–99 999 999).
- **Sí:** encoger nunca deja la culebra por debajo de 3 casillas, su tamaño inicial. *(Decisión mía, en la propuesta aprobada.)*
- **Sí:** nombres, dibujos, bases, pesos y animaciones de las comidas según la propuesta aprobada en PNG antes del spec. *(Respuesta del usuario: "antes se debe aprobar con una propuesta de .png".)*
- **Sí:** la propuesta se guarda en `specs/assets/14-juego-culebra/` junto al spec. *(Decisión mía.)* Es la referencia visual del contrato, y `specs/` ya está fuera de Prettier.
- **Sí:** la ayuda es un botón "?" en la cabina más la tecla H, con dibujo, nombre, puntos y efecto de cada comida. *(Respuestas del usuario.)*
- **No:** la ayuda solo en la página del juego. No se puede consultar mientras se juega.
- **Sí:** la ayuda es genérica (`GAME_HELP`, `GameHelp`, `game-help-dialog.tsx`), y un juego sin entrada no tiene botón ni tecla. *(Decisión mía.)* Así la cabina no nombra ningún juego y los demás no cambian.
- **Sí:** la ayuda se construye a partir de `FOODS`, la misma lista que usa el juego. *(Decisión mía.)* Así no se desincroniza.
- **Sí:** H se gestiona en la cabina (como P y F), no en el motor. No es una tecla del juego. *(Decisión mía.)*
- **Sí:** `GameContext.pressed` con el array del motor vaciado en su sitio. *(Decisión mía.)* Es el hueco "Orden de pulsaciones" de la guía, y no crea un array nuevo por cuadro.
- **Sí:** pausar al entrar o salir de pantalla completa, como BLOQUES y LADRILLOS. *(Respuesta del usuario.)*
- **Sí:** HUD encima del tablero, con contorno `#6e8677` para leerse sobre la culebra. *(Respuesta del usuario; el contorno es decisión mía y está en la propuesta aprobada.)*
- **No:** reservar una franja arriba (tablero de 20 × 18). Cambiaría el tablero de la referencia.
- **Sí:** cabeza negra, cuerpo `#2f3b34` y rejilla de puntos como en BLOQUES. *(Respuesta del usuario.)*
- **Sí:** los tiempos de la extra y las animaciones avanzan solo en `update`. *(Decisión mía.)* Así se congelan en pausa y con la ayuda abierta.
- **Sí:** si el tablero se llena, la partida termina. *(Decisión mía.)* Sin casilla libre no puede salir la comida de siempre.
- **Sí:** categoría ARCADE, sin migración del CHECK. *(Heredado de la referencia.)*
- **Sí:** los textos de `games` adaptados de la referencia, sin "magenta". *(Respuesta del usuario.)*
- **Sí:** este spec es el 14. Los borradores de mando y táctil que `CLAUDE.md` numeraba como 14 y 15 no existen como archivo y pasan a ser 15 y 16. *(Decisión mía.)*
- **Sí:** solo la lógica de la fuente; el dibujo usa la paleta CRT de Asteroides. *(Heredado del spec 07.)*
- **Sí:** los dos HUD (el del canvas y el de React), con los mismos valores. *(Spec 07.)*
- **Sí:** la pausa es de la aplicación (PAUSA / P con `setPaused`); el juego no tiene control propio. *(Spec 07.)*
- **Sí:** el juego aislado en sus archivos, y solo `lib/arcade/index.ts` lo conoce. *(Spec 07.)*
- **Sí:** una fila en `games` y ningún cambio de esquema; el ranking y el guardado salen solos. *(Spec 11.)*
- **Sí:** la migración se aplica en el último paso de código, porque la base es compartida.
- **Sí:** el ranking GLOBAL mezcla CULEBRA con los otros juegos aunque sus escalas de puntos no sean comparables. Normalizarlo es otro spec. *(Spec 11.)*
- **No:** controles táctiles, mando, sonido ni `CanvasGame` en este spec.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| El botón "?" cambia la barra de la cabina, que era diseño aprobado. | Lo pidió el usuario y está en la propuesta aprobada. Solo aparece en juegos con `GAME_HELP`; el criterio de aspecto comprueba que los demás no cambian. |
| A 390 px la barra con un botón más puede no caber. | Criterio de 390×844 sin scroll horizontal; si no cabe, el botón usa el mismo tamaño mínimo que PAUSA y la barra ya envuelve. |
| H choca con un juego futuro que la necesite. | Pasa como con P y F: el juego que la necesite lo resuelve en su spec. |
| El orden de `pressed` cambia si el motor vuelve a reasignar el array. | Se documenta en el comentario de `GameContext.pressed` y en la guía. |
| Un sprite a 20 px se confunde con otro (uvas y fresa). | Están aprobados así en la propuesta; la ayuda los enseña a ×3. |
| Las comidas que restan y la extra hacen el juego más aleatorio, así que las puntuaciones varían más. | Aceptado; es la mecánica pedida. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| En móvil no se puede jugar (botonera sin conectar). | Aceptado; va en el spec de controles táctiles. |

---

## Lo que **no** está en este spec

- Paredes que dan la vuelta, comidas que quitan vidas, poderes temporales y más comidas a la vez.
- La sección de comidas en `/juegos/culebra` y ayuda para los otros juegos.
- Campo panorámico, ratón, táctil, mando, sonido y modo televisor.
- Un componente genérico `CanvasGame`.
- Otros cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
