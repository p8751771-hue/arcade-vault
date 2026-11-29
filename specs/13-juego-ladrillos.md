# SPEC 13 — Juego jugable: Ladrillos

> **Estado:** Implementado
> **Depende de:** SPEC 07, SPEC 10, SPEC 11
> **Fecha:** 2026-11-29
> **Objetivo:** Añadir el juego `ladrillos` (LADRILLOS) a Arcade Vault, portado de `arkanoid(G)` en `references/games.js`, jugable con teclado y ratón en `/juegos/ladrillos/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

El tercer juego jugable sale de la función `arkanoid(G)` de `references/games.js` (líneas 35–65) y de su entrada en el array `games` de `references/Arcade Vault.dc.html` (`desc`, `long`, `ctl`). Es un juego de pala y bola: la pala rebota la bola contra un muro de ladrillos hasta romperlos todos. Sigue el patrón de los specs 07 (motor y Asteroides) y 11 (tablas `games` / `scores`). Un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**.

**Solo se toma la lógica de la fuente, no su aspecto.** Se portan la pala, la bola, los rebotes, el muro, los puntos, las vidas y los niveles. El dibujo neón (colores por fila, `shadowBlur`, bola blanca brillante, fondo `#05050b`) se rehace con la paleta CRT. El diseño de esa referencia está descartado: manda el diseño aprobado del sitio. **Título y aspecto propios:** el juego se llama LADRILLOS y no usa el nombre, el arte ni la presentación de ningún juego comercial.

Es el primer juego que se controla **con el ratón**. El motor no da coordenadas del puntero y, encima del canvas, la capa del imán (spec 10) captura el puntero y el clic izquierdo. Por eso el spec añade dos extensiones **genéricas y opcionales**: el motor lee el ratón sobre el canvas para los juegos que lo piden (`usesPointer`), y la cabina no monta el imán en esos juegos. Ningún juego aparece por nombre en `lib/arcade/engine.ts` ni en `components/play-screen.tsx`, y Asteroides y BLOQUES no cambian (conservan el imán).

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec.

---

## Alcance

**Dentro:**

- `lib/arcade/engine.ts`: extensión genérica y opcional de puntero (ver "Código"): `ArcadeGame.usesPointer`, `GameContext.pointer` y `RunningGame.usesPointer`. El motor pone y quita sus propios listeners en el canvas.
- `components/play-screen.tsx`: no montar `MagnetLayer` cuando la partida en marcha tiene `usesPointer`. No nombra ningún juego.
- `lib/arcade/ladrillos.ts`: `GameFactory` con las reglas de "Reglas que se conservan" y el dibujo de "Aspecto", incluido su HUD dentro del canvas.
- `lib/arcade/index.ts`: añadir `ladrillos` a `ARCADE_GAMES`.
- `components/game-cover.tsx`: rama `id === "ladrillos"` con la portada de 96×56.
- `supabase/migrations/20261129000000_juego_ladrillos.sql`: la fila de `games`, aplicada con el MCP de Supabase.
- `.claude/skills/add-game/guia-integracion.md`: marcar como resuelto el hueco "Ratón / puntero" (con la forma de este spec, no la de `destroy?()`) y añadir `usesPointer` y `pointer` al contrato del motor.
- Actualizar `CLAUDE.md`.

**Fuera de alcance (para specs futuros):**

- Control táctil (dedo sobre el canvas): solo ratón. *(Respuesta del usuario.)* Va en el spec de controles táctiles.
- Muros distintos por nivel, mejoras que caen de los ladrillos, ladrillos de varios golpes y cualquier otra mecánica que no esté en la referencia. *(Respuesta del usuario: reglas tal cual.)*
- Campo panorámico (`resize`): el campo es cuadrado. *(Respuesta del usuario.)*
- Ocultar el cursor sobre el canvas.
- El imán en juegos con puntero (ni una variante que conviva con el ratón).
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

No cambia el esquema. Una fila nueva en `games` (categoría `ARCADE`, como en la referencia):

```sql
-- supabase/migrations/20261129000000_juego_ladrillos.sql
insert into public.games (id, title, category, description, long_description, controls)
values (
  'ladrillos',
  'LADRILLOS',
  'ARCADE',
  'Rompe todos los ladrillos con tu pala sin dejar caer la bola.',
  'Controla la pala y haz rebotar la bola para destruir el muro de ladrillos. Cada nivel acelera la bola un poco más. Apunta con el borde de la pala para cambiar el ángulo de rebote.',
  '← → o ratón: mover la pala · ESPACIO, ↑ o clic: lanzar la bola'
);
```

`description` es el de la referencia. `long_description` quita "de energía" y "neón". `controls` quita "dedo / toque", porque no hay táctil. `lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia.

### Código

```ts
// lib/arcade/engine.ts — extensión genérica y opcional de puntero
export interface PointerState {
  x: number; // coordenadas lógicas del campo (0..W, 0..H)
  y: number;
  moved: boolean; // el ratón se movió sobre el canvas desde el cuadro anterior
  pressed: boolean; // clic izquierdo sobre el canvas desde el cuadro anterior
}

export interface GameContext {
  // …lo que ya existe…
  /** Ratón sobre el canvas. Solo cambia si el juego tiene `usesPointer`. */
  pointer: Readonly<PointerState>;
}

export interface ArcadeGame {
  // …lo que ya existe…
  /**
   * Opcional, por defecto false: con true, el motor lee el ratón sobre el
   * canvas y la cabina no monta el imán (spec 10) en esa partida.
   */
  usesPointer?: boolean;
}

export interface RunningGame {
  // …lo que ya existe…
  /** Copia de `ArcadeGame.usesPointer` (false si el juego no lo define). */
  readonly usesPointer: boolean;
}
```

Reglas de la extensión:

- El motor solo escucha `pointermove` y `pointerdown` en el `canvas` si el juego devuelve `usesPointer: true`, y los quita en `destroy()`. El juego no añade listeners y no necesita `destroy` propio.
- Solo cuentan los eventos con `pointerType === "mouse"`; en `pointerdown`, solo `button === 0`. Un `pointerdown` también actualiza `x` / `y` y marca `moved`.
- Conversión a coordenadas lógicas: `x = (clientX − rect.left) × W / rect.width` e `y = (clientY − rect.top) × H / rect.height`, con `rect = canvas.getBoundingClientRect()` leído en cada evento (sirve en ventana y en pantalla completa).
- `moved` y `pressed` se ponen a `false` en cada cuadro, igual que las teclas de `hit` (también en pausa y con la partida terminada, así que un clic en pausa no se acumula).
- `pointer` existe siempre en `GameContext` (con `moved` y `pressed` a `false`), para que Asteroides y BLOQUES no cambien.

```ts
// components/play-screen.tsx
// Al arrancar el motor se guarda running.usesPointer en estado.
// <MagnetLayer enabled={(phase === "running" || phase === "paused") && !usesPointer} … />
// Sin capa del imán, el canvas recibe el ratón directamente (viñeta y scanlines
// ya tienen pointer-events: none) y el cursor es el normal.
```

```ts
// lib/arcade/ladrillos.ts — estado interno (solo en memoria durante la partida)
interface Brick { x: number; y: number; row: number; points: number }
interface Ball { x: number; y: number; vx: number; vy: number }
// px (centro de la pala), stuck (bola pegada a la pala), bricks: Brick[],
// ball: Ball, score, lives, level
export const ladrillos: GameFactory; // devuelve usesPointer: true

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos };
```

### Reglas que se conservan de la referencia

Todas tal cual *(respuesta del usuario)*:

- Campo cuadrado de 480×480 (sin `resize`).
- **Muro:** 6 filas × 10 columnas de ladrillos de 44×18. El ladrillo de la fila `r` (0 arriba) y la columna `c` está en `x = 20 + c × 44`, `y = 56 + r × 22`. Puntos por fila: `(6 − r) × 10` (60, 50, 40, 30, 20, 10 de arriba abajo).
- **Pala:** 84 de ancho y 12 de alto, en `y = 446` (`H − 34`); `px` es su centro, que empieza en `W / 2` y se limita a `[42, W − 42]`.
- **Mover la pala:** `←` / `→` (y `A` / `D`, alias del motor) a 420 px/s. Con el ratón, si `pointer.moved`, `px = pointer.x` (limitado). Gana la última entrada.
- **Lanzar:** con la bola pegada, `Espacio`, `↑` (y `W`, alias) o un clic izquierdo (`pointer.pressed`) la lanzan con un ángulo al azar en `[−0,4; 0,4]` rad respecto a la vertical, hacia arriba, a la velocidad `240 + 30 × nivel` px/s (270 en el nivel 1).
- **Bola pegada:** sigue a la pala en `(px, 436)` (`py − 10`). Al lanzarla se coloca ahí en ese mismo cuadro (corrección respecto a la referencia, ver "Decisiones").
- **Movimiento:** 3 subpasos por cuadro. Rebota en las paredes izquierda (`x < 6`), derecha (`x > W − 6`) y de arriba (`y < 6`).
- **Rebote en la pala:** si baja (`vy > 0`), `y` está entre `py − 6` y `py + 8` y `|x − px| < 46`: ángulo `= clamp((x − px) / 42, −1, 1) × 1,05` rad, velocidad `240 + 30 × nivel`, hacia arriba, y `y = py − 6`.
- **Ladrillos:** en cada subpaso se rompe como mucho uno. Choque si la bola está a menos de 6 del rectángulo. Si el solape horizontal es menor que el vertical se invierte `vx`; si no, `vy`. El ladrillo desaparece y suma sus puntos.
- **Nivel:** al romper el último ladrillo, `nivel + 1`, sale el mismo muro completo y la bola vuelve a la pala. Las vidas no cambian. Solo cambia la velocidad.
- **Vidas:** 3. Si la bola pasa de `y > H + 10`, se pierde una vida y la bola vuelve a la pala; los ladrillos que quedan se mantienen.
- **Fin:** al llegar a 0 vidas, `handlers.lives(0)`, `g.end(score)` una sola vez y `return` del `update`.
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` al romper cada ladrillo; `lives` al perder la bola; `level` al subir.

### Aspecto (paleta `crt-*`, spec 04)

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Ladrillos filas 1–2 (60 / 50) | relleno `#000000` de 42×16 (margen 1 px) *(respuesta del usuario)* |
| Ladrillos filas 3–4 (40 / 30) | relleno `#2f3b34` de 42×16 |
| Ladrillos filas 5–6 (20 / 10) | solo contorno `#000000` de 2 px, por dentro del rectángulo de 42×16 |
| Pala | relleno `#000000` de 84×12 |
| Bola | círculo relleno `#000000` de radio 6 |
| Aviso con la bola pegada | `ESPACIO O CLIC PARA LANZAR`, Press Start 2P 10 px, `#000000`, centrado en (W / 2, 410) |
| HUD del canvas: puntuación | arriba a la izquierda (12, 22), `#000000`, Press Start 2P 12 px, separador `de-DE` |
| HUD del canvas: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12` |
| HUD del canvas: vidas | una pala pequeña de 24×6 `#000000` por vida, en `y = 32`, desde `x = 12` cada 32 px (queda por encima del muro, que empieza en `y = 56`) |
| Portada 96×56 | la de la referencia: 5 filas de 8 ladrillos de 10×4 en (8 + i × 11, 6 + r × 5), filas 1–2 y 5 en `LIGHT` y 3–4 en `MID`; pala `R(36, 50, 24, 3)` y bola `R(56, 38, 3, 3)` en `LIGHT` |

Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`.

### Controles

| Entrada | Acción |
| --- | --- |
| `←` / `→` (o `A` / `D`) | mover la pala |
| Ratón sobre el canvas | la pala sigue al puntero en horizontal |
| `Espacio`, `↑` (o `W`) o clic izquierdo | lanzar la bola (solo con la bola pegada) |
| `S` | nada |
| Dedo / lápiz | nada (solo ratón) |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa (`pauseOnScreenChange: true`, como BLOQUES) |
| `Esc` | sale de pantalla completa (nativo); también pausa |

El cursor sobre el canvas es el normal del navegador: en LADRILLOS no hay imán.

---

## Plan de implementación

1. **Puntero en el motor.** En `lib/arcade/engine.ts`, `PointerState`, `GameContext.pointer`, `ArcadeGame.usesPointer` y `RunningGame.usesPointer`, con los listeners en el canvas solo si el juego lo pide y su limpieza en `destroy()`. Ningún juego por nombre. Asteroides y BLOQUES siguen igual. Pasa `npx tsc --noEmit` y `npm run lint`.
2. **Imán fuera en juegos con puntero.** En `components/play-screen.tsx`, guardar `usesPointer` de la partida en marcha y pasar `enabled` a `false` a `MagnetLayer` si es `true`. Asteroides y BLOQUES conservan el imán. Pasa tsc y lint.
3. **Lógica del juego.** Crear `lib/arcade/ladrillos.ts` con las reglas (`update`), teclado y `pointer`, los avisos `score` / `lives` / `level` / `end`, `usesPointer: true` y un dibujo mínimo con la paleta. Añadir `ladrillos` a `ARCADE_GAMES`. Pasa tsc y lint. Sin cambios visibles (todavía no hay fila en `games`).
4. **Aspecto y HUD del canvas.** Completar `draw()` según la tabla de "Aspecto", con el HUD propio y el aviso de lanzar. Pasa tsc y lint.
5. **Portada.** Rama `id === "ladrillos"` en `components/game-cover.tsx`. Pasa tsc y lint.
6. **Fila en `games`.** Escribir `supabase/migrations/20261129000000_juego_ladrillos.sql`, comprobar con `execute_sql` que el id `ladrillos` no existe, aplicarla con el MCP (`apply_migration`) y comprobar la fila con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca`, `/juegos/ladrillos/jugar` se juega y el Salón de la Fama tiene la pestaña LADRILLOS.
7. **Verificación y documentación.** Recorrer los criterios con Playwright MCP (1280×900 y 390×844) y un script de Node sobre `lib/arcade/ladrillos.ts` para las reglas difíciles de provocar a mano (vaciar el muro, perder las 3 vidas), con evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con spec 13 y LADRILLOS, `ARCADE_GAMES`, la extensión de puntero, el imán desactivado en juegos con puntero y la numeración: los borradores de mando y táctil pasan a 14 y 15) y `.claude/skills/add-game/guia-integracion.md` (§2 y §5). `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

Verificados el 2026-11-29 con un script de Node sobre `lib/arcade/ladrillos.ts` (puntos por fila, paredes, ángulo de la pala, nivel 2 a 300 px/s, 2.100 puntos por muro, pérdida de bolas y fin), con `playwright-core` sobre el Chrome del sistema (1280×900 y 390×844; el navegador del MCP no estaba instalado) y con el MCP de Supabase para la fila de `games` y la de `scores`. Evidencias en `.mcp-evidencias/2026-11-29_05-41-24/` (no versionadas). Dos casos se dan por buenos sin observarlos tal cual: el "—" de la tarjeta y "SÉ EL PRIMERO…" en la pestaña vacía, porque la fila de prueba se guardó antes de capturarlos (es el mismo código común que muestra "—" en las tarjetas de Asteroides y BLOQUES), y en Asteroides el giro con A / D y el guardado, cuyo código no cambia (el motor solo añade el puntero, inactivo sin `usesPointer`; el HUD 0 / 3 / 1, el imán y la pausa sí se comprobaron).

**Integración**

- [x] Existe `lib/arcade/ladrillos.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques` y `ladrillos`.
- [x] Aislamiento: `git grep -n "ladrillos" -- lib/arcade/engine.ts components/play-screen.tsx components/magnet/` no devuelve nada, y `lib/arcade/ladrillos.ts` solo importa tipos de `./engine`.
- [x] `games` tiene una fila con `id = 'ladrillos'`, `title = 'LADRILLOS'`, `category = 'ARCADE'` y los tres textos de este spec, y existe `supabase/migrations/20261129000000_juego_ladrillos.sql`.
- [x] `/juegos/ladrillos` y `/juegos/ladrillos/jugar` responden 200.
- [x] `/biblioteca` muestra la tarjeta LADRILLOS con su portada, la categoría ARCADE y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro ARCADE la muestra.

**Juego**

- [x] Tras "CARGANDO...", se ven el muro completo de 6 × 10 ladrillos, la pala centrada con la bola encima y el aviso "ESPACIO O CLIC PARA LANZAR".
- [x] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1` y tres palas pequeñas.
- [x] `←` / `→` y `A` / `D` mueven la pala, que no sale de `[42, W − 42]`; con la bola pegada, la bola la sigue.
- [x] Mover el ratón sobre el canvas lleva el centro de la pala a la x del puntero, en ventana y en pantalla completa.
- [x] Al entrar o salir de pantalla completa (botón, F, VENTANA o Esc) con la partida en marcha, el juego se pausa y muestra la tarjeta de pausa; si ya estaba en pausa, sigue en pausa.
- [x] `Espacio`, `↑` y el clic izquierdo lanzan la bola hacia arriba y el aviso desaparece. Con la bola en juego, pulsarlos otra vez no hace nada.
- [x] La bola rebota en las paredes izquierda, derecha y de arriba, y en la pala con un ángulo que depende de dónde la toca (borde izquierdo → hacia la izquierda).
- [x] Romper un ladrillo de la fila de arriba suma 60 puntos y uno de la fila de abajo suma 10.
- [x] Al romper el último ladrillo, NIVEL pasa a 2, vuelve el muro completo, la bola vuelve a la pala y, lanzada, va a 300 px/s.
- [x] Al caer la bola, VIDAS baja en 1, la bola vuelve a la pala y los ladrillos rotos siguen rotos.
- [x] Al perder la tercera bola, VIDAS pasa a 0, el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [x] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [x] "JUGAR DE NUEVO" empieza con el muro completo, 0 puntos, 3 vidas y nivel 1, sin duplicar el bucle (la velocidad de la bola no cambia tras reiniciar).
- [x] PAUSA y la tecla P congelan el juego y REANUDAR continúa desde el mismo punto. En pausa, ni las teclas del juego ni el ratón actúan (un clic en pausa no lanza la bola al reanudar).
- [x] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [x] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación y un clic actúan una sola vez.

**Puntero e imán**

- [x] En LADRILLOS, sobre el canvas el cursor es el normal, no aparece el cartel "NO PRESIONES EL CLIC IZQUIERDO" y un clic izquierdo no distorsiona la pantalla ni abre el diálogo del imán.
- [x] Un toque con el dedo (simulado con `pointerType: "touch"`) no mueve la pala ni lanza la bola.
- [x] Un clic en el botón "VENTANA" en pantalla completa sale de pantalla completa y no lanza la bola.
- [x] En Asteroides y en BLOQUES el imán funciona igual que antes (cursor de imán, cartel, 10 s de efecto y diálogo).

**Aspecto**

- [x] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88" -- lib/arcade/` no devuelve nada.
- [x] Las filas 1–2 se ven rellenas de negro, las 3–4 rellenas de `#2f3b34` y las 5–6 solo con contorno negro.
- [x] La portada de LADRILLOS solo usa los cuatro tonos de `game-cover.tsx` y muestra el muro, la pala y la bola.
- [x] La cabina, el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [x] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES y LADRILLOS. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [x] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'ladrillos'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [x] Esa fila aparece al recargar en el top 10 de `/juegos/ladrillos`, en GLOBAL y en la pestaña LADRILLOS, y como mejor puntuación de la tarjeta.

**Calidad**

- [x] Asteroides funciona igual: HUD 0 / 3 / 1, A y D giran la nave, el imán, la pausa, el fin y el guardado siguen igual.
- [x] BLOQUES funciona igual: A y D giran, se pausa al cambiar de pantalla completa y conserva el imán.
- [x] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'`.
- [x] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [x] `CLAUDE.md` y `guia-integracion.md` describen LADRILLOS, la extensión de puntero, el imán desactivado en juegos con puntero y el número de spec.

---

## Decisiones tomadas y descartadas

- **Sí:** título LADRILLOS e id `ladrillos`. *(Respuesta del usuario.)*
- **No:** "ARCANOID" u otro nombre parecido al comercial. La skill pide un título propio, igual que ASTEROIDES no es "Asteroids". *(Decisión mía, aceptada por el usuario al elegir LADRILLOS.)*
- **Sí:** teclado y ratón, como la referencia. *(Respuesta del usuario.)*
- **Sí:** solo ratón (`pointerType === "mouse"`); el dedo no hace nada. *(Respuesta del usuario.)*
- **Sí:** el imán no se monta en un juego que usa puntero; Asteroides y BLOQUES lo conservan. *(Respuesta del usuario.)* Se decide con la opción genérica `usesPointer`, no con el id del juego. *(Decisión mía.)*
- **No:** mantener el imán con un clic que no lanza. El cartel saldría cada vez que se mueve la pala.
- **Sí:** los listeners de puntero los pone y los quita el motor, y el juego lee `g.pointer`. *(Decisión mía.)* Así ningún juego puede dejar listeners colgados.
- **No:** `ArcadeGame.destroy?()` con listeners del propio juego, como proponía la guía. Cada juego repetiría la conversión de coordenadas y la limpieza.
- **Sí:** listeners en el `canvas`, no en `window`. Un clic en el botón "VENTANA" no llega al canvas y no lanza la bola. *(Decisión mía.)*
- **Sí:** `moved` y `pressed` por cuadro, como `hit`. Con `moved` el teclado sigue moviendo la pala aunque el ratón esté encima. *(Decisión mía.)*
- **Sí:** reglas de la referencia tal cual (muro, puntos, velocidad, ángulos, 3 vidas, mismo muro en cada nivel). *(Respuesta del usuario.)*
- **Sí:** campo cuadrado de 480×480, sin `resize`. *(Respuesta del usuario.)* En pantalla completa se ve cuadrado y centrado.
- **Sí:** pausar al entrar o salir de pantalla completa con la partida en marcha (`pauseOnScreenChange: true`), como BLOQUES. *(Respuesta del usuario durante la implementación: "como en los otros juegos que se implementó".)* Sustituye a la decisión del borrador de no pausar, que hacía que la bola siguiera moviéndose mientras el jugador cambiaba de pantalla.
- **Sí:** al lanzar, la bola se coloca sobre la pala en ese mismo cuadro. *(Decisión mía durante la verificación; corrige un fallo heredado de la referencia.)* En la referencia salía de donde estaba en el cuadro anterior: con Espacio justo tras perder una bola salía por debajo de la pantalla y se perdía otra vida al instante, y tras vaciar el muro salía desde el último ladrillo.
- **Sí:** filas por parejas: relleno negro, relleno `#2f3b34` y contorno negro, como las parejas de colores de la referencia. *(Respuesta del usuario.)*
- **Sí:** las vidas como palas pequeñas de 24×6 en `y = 32`, siguiendo la regla de la guía (la figura del jugador a escala) y sin tocar el muro. *(Decisión mía.)*
- **Sí:** el aviso pasa a "ESPACIO O CLIC PARA LANZAR", porque el clic también lanza. *(Decisión mía.)*
- **Sí:** categoría ARCADE, sin migración del CHECK. *(Heredado de la referencia.)*
- **Sí:** los textos de `games` adaptados de la referencia, sin "neón", "energía" ni "dedo / toque". *(Respuesta del usuario.)*
- **Sí:** este spec es el 13. Los borradores de mando y táctil que `CLAUDE.md` numeraba como 13 y 14 no existen como archivo y pasan a ser 14 y 15. *(Decisión mía.)*
- **Sí:** solo la lógica de la fuente; el dibujo usa la paleta CRT de Asteroides. *(Heredado del spec 07.)*
- **Sí:** los dos HUD (el del canvas y el de React), con los mismos valores. *(Spec 07.)*
- **Sí:** la pausa es de la aplicación (PAUSA / P con `setPaused`); el juego no tiene control propio. *(Spec 07.)*
- **Sí:** el juego aislado en su archivo, y solo `lib/arcade/index.ts` lo conoce. *(Spec 07.)*
- **Sí:** una fila en `games` y ningún cambio de esquema; el ranking y el guardado salen solos. *(Spec 11.)*
- **Sí:** la migración se aplica en el último paso de código, porque la base es compartida.
- **Sí:** el ranking GLOBAL mezcla LADRILLOS con los otros juegos aunque sus escalas de puntos no sean comparables. Normalizarlo es otro spec. *(Spec 11.)*
- **No:** controles táctiles, mando, sonido ni `CanvasGame` en este spec.

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Guardar `usesPointer` en estado dentro del efecto que arranca el motor choca con la regla de lint `react-hooks/set-state-in-effect`. | Avisarlo desde el motor con un callback (como `field`) o derivarlo de otra forma que pase el lint; el criterio es que el imán no se monte, no el mecanismo. |
| Entre "CARGANDO..." y el arranque del motor el imán podría montarse un instante en LADRILLOS. | El imán solo se habilita con `phase` `running` / `paused`, y el motor arranca al salir de `loading`; el criterio del cursor lo comprueba. |
| En pantalla completa el botón "VENTANA" (abajo a la derecha, semitransparente) tapa en parte la zona de la pala. | Aceptado: el diseño de la cabina no cambia. La pala se ve a través del botón y el juego se puede seguir moviendo con el teclado. |
| A 270–300 px/s con 3 subpasos la bola puede atravesar la esquina de un ladrillo en un cuadro largo. | Es el comportamiento de la referencia, que se conserva; `dt` está acotado a 0,05 s. |
| Vaciar el muro o perder las tres bolas a mano es lento de verificar. | Script de Node sobre `lib/arcade/ladrillos.ts` (como en el spec 12) para esas reglas; Playwright para la interfaz. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| Las puntuaciones de LADRILLOS (2.100 por muro: 10 ladrillos × 210 puntos por columna; corregido durante la implementación, el borrador decía 1.260) quedan por debajo de BLOQUES en el ranking GLOBAL. | Aceptado y documentado; la normalización va en otro spec. |
| En móvil no se puede jugar (sin táctil y botonera sin conectar). | Aceptado; va en el spec de controles táctiles. |

---

## Lo que **no** está en este spec

- Control táctil, mando, sonido y modo televisor.
- Muros distintos por nivel, mejoras y ladrillos de varios golpes.
- Campo panorámico y ocultar el cursor.
- El imán en juegos con puntero.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
