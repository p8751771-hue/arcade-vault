# SPEC 15 — Juego jugable: Pasillos

> **Estado:** Borrador
> **Depende de:** SPEC 07, SPEC 11
> **Fecha:** 2026-12-01
> **Objetivo:** Añadir el juego `pasillos` (PASILLOS) a Arcade Vault, portado de `pacman(G)` en `references/games.js`, jugable en `/juegos/pasillos/jugar` con el aspecto de la pantalla de Asteroides, con su fila en la tabla `games` y su puntuación guardada en `scores` y visible en los rankings.

---

## Por qué existe este spec

El quinto juego jugable sale de la función `pacman(G)` de `references/games.js` (líneas 171–220) y de su entrada en el array `games` de `references/Arcade Vault.dc.html` (`desc`, `long`, `ctl`). Es un juego de persecución en laberinto: se recorren los pasillos recogiendo puntos mientras tres perseguidores dan caza al jugador, y las pastillas grandes los asustan durante unos segundos. Lo propuso el agente `game-planner` porque la categoría `LABERINTO` (una de las cuatro del CHECK de `games`) no tiene ningún juego, la lógica de referencia ya existe y no necesita ninguna extensión del motor. Sigue el patrón de los specs 07 (motor y Asteroides), 11 (tablas `games` / `scores`), 12, 13 y 14 (BLOQUES, LADRILLOS y CULEBRA). Un juego es jugable cuando tiene **su fila en `games` y su entrada en `ARCADE_GAMES`**.

**Solo se toma la lógica de la fuente, no su aspecto.** Se portan el laberinto, el movimiento por casillas, el giro inmediato hacia atrás, la elección de rumbo de los perseguidores, los puntos, el susto, las vidas y los niveles. El dibujo neón (muros `#07122e` con contorno cian, jugador amarillo con boca, perseguidores de colores, `shadowBlur`, fondo `#05050b`) se rehace con la paleta CRT. **Título, personajes y aspecto propios:** el juego se llama PASILLOS; el jugador es un rombo y los perseguidores son "sombras" cuadradas. No se usan el nombre, la figura con boca, la silueta de fantasma ni ningún arte, música o nivel de un juego comercial.

**Sin huecos del motor.** La referencia lee las pulsaciones en orden (`G.q`), que ya existe como `GameContext.pressed` (spec 14). Usa flechas y `W A S D` como alias, 3 vidas y un campo cuadrado de 480 × 480. Ni `lib/arcade/engine.ts` ni `components/play-screen.tsx` cambian.

**Contrato técnico.** La implementación sigue `.claude/skills/add-game/guia-integracion.md` (motor, portada, migración, paleta y verificación). Si la guía y el código no coinciden, manda el código, y la guía se corrige en este mismo spec.

**Escrito por un subagente.** Este spec lo redactó `game-planner` sin poder preguntar a la persona. Cada decisión que no viene de la referencia ni de un spec anterior está marcada "(Decisión mía.)", y lo que no se pudo decidir sin inventar está en "Preguntas abiertas". Hay que resolverlas antes de aprobarlo.

---

## Alcance

**Dentro:**

- `lib/arcade/pasillos.ts`: `GameFactory` con las reglas de "Reglas que se conservan" y el dibujo de "Aspecto", incluido su HUD dentro del canvas.
- `lib/arcade/index.ts`: añadir `pasillos` a `ARCADE_GAMES`.
- `components/game-cover.tsx`: rama `id === "pasillos"` con la portada de 96×56.
- `supabase/migrations/20261201000000_juego_pasillos.sql`: la fila de `games`, aplicada con el MCP de Supabase.
- Actualizar `CLAUDE.md` (y la numeración de los borradores de mando y táctil, que pasan a 16 y 17).

**Fuera de alcance (para specs futuros):**

- Ayuda "?" (`GAME_HELP`) para PASILLOS: sus sprites necesitarían una propuesta aprobada, como en el spec 14 (ver "Preguntas abiertas").
- Túneles laterales, fruta de bonificación, casa central de los perseguidores, personalidades distintas por perseguidor, más laberintos y cualquier otra mecánica que no esté en la referencia.
- Límite de velocidad de los perseguidores en niveles altos (ver "Preguntas abiertas").
- Campo panorámico (`resize`): el laberinto es cuadrado.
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

No cambia el esquema. Una fila nueva en `games` (categoría `LABERINTO`, como en la referencia; ya está en el CHECK y en `CATEGORY_FILTERS`):

```sql
-- supabase/migrations/20261201000000_juego_pasillos.sql
insert into public.games (id, title, category, description, long_description, controls)
values (
  'pasillos',
  'PASILLOS',
  'LABERINTO',
  'Recoge los puntos del laberinto y escapa de las sombras.',
  'Recorre los pasillos recogiendo todos los puntos mientras tres sombras te persiguen. Las pastillas grandes las asustan unos segundos y puedes atraparlas para ganar puntos extra. Limpia el tablero para pasar de nivel.',
  '← ↑ ↓ → o WASD: elegir dirección'
);
```

`description` y `long_description` adaptan los de la referencia cambiando "fantasmas" por "sombras" y "bolas grandes" por "pastillas grandes". `controls` es el de la referencia. `lib/supabase/database.types.ts` no se regenera, porque el esquema no cambia.

### Código

```ts
// lib/arcade/pasillos.ts — estado interno (solo en memoria durante la partida)
type Dir = readonly [number, number]; // [1,0] derecha, [-1,0] izquierda, [0,1] abajo, [0,-1] arriba
interface Mover {
  cx: number; cy: number; // casilla de salida
  nx: number; ny: number; // casilla de llegada
  t: number;              // avance 0…1 entre las dos
  dir: Dir | null;
}
interface Shadow extends Mover {
  sx: number; sy: number; // casilla inicial (vuelve aquí al ser atrapada)
  safe: number;           // s de inmunidad tras volver
}
// maze: string[] (20 filas de 20, la mitad de la referencia reflejada)
// dots: number[][] (0 vacío, 1 punto, 2 pastilla), left, player: Mover, want: Dir,
// shadows: Shadow[3], fright, combo, inv, clock (reloj de animación, avanza solo en update),
// score, lives, level
export const pasillos: GameFactory; // devuelve pauseOnScreenChange: true

// lib/arcade/index.ts
export const ARCADE_GAMES = { asteroides, bloques, ladrillos, culebra, pasillos };
```

`GAME_HELP` no cambia (PASILLOS no tiene ayuda en este spec). No hay extensiones del motor.

### Reglas que se conservan de la fuente

- **Laberinto:** 20 × 20 casillas de 24 px (480 × 480, todo el lienzo). Es la mitad `HF` de la referencia (10 columnas) reflejada en horizontal, copiada fila a fila. `#` es muro, `.` punto, `o` pastilla. Fuera del tablero cuenta como muro (no hay túneles).
- **Contenido:** 216 puntos y 4 pastillas (en (1, 1), (18, 1), (1, 18) y (18, 18)). Al llenar el tablero se quitan los puntos que no se alcanzan desde (9, 11) (con este laberinto, ninguno).
- **Jugador:** empieza en la casilla (9, 11), quieto. Avanza 4,8 casillas/s.
- **Dirección:** cada pulsación de `→ ← ↓ ↑` del cuadro, **en orden** (`g.pressed`), cambia la dirección deseada (gana la última). Al llegar a una casilla, si la deseada no da contra un muro se toma; si no, sigue la actual si puede; si tampoco, se para. Si la deseada es la contraria de la actual y el jugador está entre dos casillas, da la vuelta en el acto (intercambia salida y llegada y `t = 1 − t`).
- **Comer:** al llegar a una casilla con punto, `+10`; con pastilla, `+50`, susto de 6 s y `combo = 0`. La casilla inicial no se come hasta volver a entrar en ella.
- **Sombras:** 3, empiezan en (18, 1), (1, 8) y (18, 8). Avanzan `3,4 + 0,2 × nivel` casillas/s, o 2,4 durante el susto. En cada casilla eligen entre las salidas que no son muro y no son darse la vuelta (si no hay ninguna, cualquiera que no sea muro). Durante el susto, con inmunidad, o con probabilidad 0,35, eligen al azar; si no, la salida que deja menos distancia Manhattan a la casilla del jugador.
- **Choque:** jugador y sombra chocan si sus posiciones interpoladas están a menos de 0,7 casillas.
  - Con susto y la sombra sin inmunidad: `+200 × 2^combo` (200, 400, 800…), `combo + 1`, y la sombra vuelve a su casilla inicial con 2 s de inmunidad.
  - Si no, y el jugador no es invulnerable ni la sombra inmune: `−1 vida`. Si quedan vidas, todos vuelven a su casilla inicial y el jugador tiene 2 s de invulnerabilidad. Los puntos que quedan, la puntuación y el nivel se conservan.
- **Nivel:** al comer el último punto o pastilla, `nivel + 1`, el tablero se llena de nuevo y todos vuelven a su casilla inicial (2 s de invulnerabilidad). El nivel solo cambia la velocidad de las sombras. El susto en curso no se corta (como en la referencia).
- **Vidas:** 3. Al llegar a 0, `handlers.lives(0)`, `g.end(score)` una sola vez y `return` del `update`.
- **Puntuación máxima por tablero sin sombras:** 216 × 10 + 4 × 50 = 2.360. Los puntos no se multiplican por el nivel.
- **Avisos:** `score(0)`, `lives(3)` y `level(1)` al empezar; `score` al comer o atrapar; `lives` al chocar; `level` al subir.

Cambios respecto a la referencia, todos sin efecto en las reglas:

- El reloj de las animaciones (pulso de las pastillas, parpadeo) avanza solo en `update`, no con `performance.now()`, para que se congele en pausa. *(Decisión mía, como en el spec 14.)*
- `pauseOnScreenChange: true`, como BLOQUES, LADRILLOS y CULEBRA. *(Decisión mía.)*

### Aspecto (paleta `crt-*`, spec 04)

| Elemento | Dibujo |
| --- | --- |
| Fondo del lienzo | `#6e8677` (`crt-well`) |
| Muros | cada casilla `#` rellena `#2f3b34` entera (24×24), así los muros contiguos forman bloques |
| Punto | cuadrado `#000000` de 4×4 en el centro de la casilla (desde `x × 24 + 10`) |
| Pastilla | círculo relleno `#000000` en el centro, radio `4 + 2 × sin(reloj × 8)` px |
| Jugador | rombo relleno `#000000` de 20×20 centrado en su posición interpolada, con un "ojo" `#6e8677` de 4×4 desplazado 4 px hacia su dirección (en el centro si está quieto) |
| Jugador invulnerable | parpadea: visible cuando `floor(inv × 8)` es par |
| Sombra normal | cuadrado relleno `#2f3b34` de 18×18 con contorno `#000000` de 2 px y dos ojos `#000000` de 3×3 desplazados 2 px hacia su dirección |
| Sombra asustada | solo contorno `#000000` de 2 px, discontinuo (`setLineDash([3, 3])`), sin relleno, con los mismos ojos |
| Últimos 2 s del susto | las sombras asustadas alternan entre asustada y normal 6 veces por segundo |
| HUD: puntuación | arriba a la izquierda (12, 22), Press Start 2P 12 px, `#000000`, `toLocaleString("de-DE")`, con contorno `#6e8677` de 4 px por debajo (`strokeText`) para leerse sobre la fila de muro |
| HUD: nivel | arriba a la derecha, `NIVEL n`, alineado a `W − 12`, con el mismo contorno |
| HUD: vidas | un rombo negro de 10×10 por vida, sobre un fondo `#6e8677` de 14×14, en la fila de muro inferior (`y = 468` de centro), desde `x = 18` cada 18 px; nunca en la esquina inferior derecha (botón "VENTANA") |
| HUD encima del tablero | se dibuja el último |
| Portada 96×56 | un tramo de pasillo: dos muros horizontales en `MID` (`R(6, 12, 84, 4, MID)` y `R(6, 40, 84, 4, MID)`), el rombo del jugador en `LIGHT` hacia `x = 22`, tres puntos `LIGHT` de 2×2 en `x = 38, 46, 54` (`y = 27`) y una sombra cuadrada de 12×12 en `MID` con dos ojos `LIGHT` hacia `x = 70` |

Sin `shadowBlur`, sin `shadowColor`, sin `globalAlpha` y sin los colores neón prohibidos por `CLAUDE.md`. Las scanlines y la viñeta las pone `play-screen.tsx`.

### Controles

| Entrada | Acción |
| --- | --- |
| `↑ ↓ ← →` o `W A S D` | elegir dirección (se toma en la siguiente casilla en la que se pueda; la contraria, al momento) |
| `Espacio` | nada |
| `P` o botón PAUSA | pausar / reanudar (de la aplicación) |
| `F` | pantalla completa (de la aplicación); al entrar o salir con la partida en marcha, el juego se pausa |

El imán (spec 10) funciona como en Asteroides y CULEBRA: PASILLOS no usa el ratón. No hay botón "?" ni tecla H.

---

## Plan de implementación

1. **Lógica del juego.** Crear `lib/arcade/pasillos.ts` con el laberinto, las reglas (`update`), los avisos `score` / `lives` / `level` / `end`, `pauseOnScreenChange: true` y un dibujo mínimo con la paleta (muros, puntos, jugador y sombras como cuadrados). Añadir `pasillos` a `ARCADE_GAMES`. Pasa `npx tsc --noEmit` y `npm run lint`. Sin cambios visibles (todavía no hay fila en `games`).
2. **Aspecto y HUD del canvas.** Completar `draw()` según la tabla de "Aspecto": rombo con ojo, sombras normal / asustada / parpadeo, pastillas que laten y el HUD con contorno. Pasa tsc y lint.
3. **Portada.** Rama `id === "pasillos"` en `components/game-cover.tsx`. Pasa tsc y lint.
4. **Fila en `games`.** Escribir `supabase/migrations/20261201000000_juego_pasillos.sql`, comprobar con `execute_sql` que el id `pasillos` no existe, aplicarla con el MCP (`apply_migration`) y comprobar la fila con `execute_sql` y `get_advisors` (solo se espera el aviso de `public.rls_auto_enable()`). Manual: la tarjeta aparece en `/biblioteca` (también con el filtro LABERINTO), `/juegos/pasillos/jugar` se juega y el Salón de la Fama tiene la pestaña PASILLOS.
5. **Verificación y documentación.** Recorrer los criterios con el navegador (Playwright MCP o `playwright-core` con el Chrome del sistema, como en los specs 13 y 14) a 1280×900 y 390×844, y con un script de Node sobre `lib/arcade/pasillos.ts` para las reglas difíciles de provocar a mano (combo de sombras, vaciar el tablero, perder las tres vidas). Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/` y filas de prueba solo como `USUARIO-TEST`. Actualizar `CLAUDE.md` (resumen con spec 15 y PASILLOS, `ARCADE_GAMES`, la primera categoría LABERINTO y la numeración: los borradores de mando y táctil pasan a 16 y 17). `npm run build` sin errores (con `next dev` parado).

---

## Criterios de aceptación

**Integración**

- [ ] Existe `lib/arcade/pasillos.ts` y `ARCADE_GAMES` contiene `asteroides`, `bloques`, `ladrillos`, `culebra` y `pasillos`; `GAME_HELP` sigue con solo `culebra`.
- [ ] Aislamiento: `git grep -n "pasillos" -- lib/arcade/engine.ts components/play-screen.tsx` no devuelve nada, y `lib/arcade/pasillos.ts` solo importa de `./engine`.
- [ ] `games` tiene una fila con `id = 'pasillos'`, `title = 'PASILLOS'`, `category = 'LABERINTO'` y los tres textos de este spec, y existe `supabase/migrations/20261201000000_juego_pasillos.sql`.
- [ ] `/juegos/pasillos` y `/juegos/pasillos/jugar` responden 200.
- [ ] `/biblioteca` muestra la tarjeta PASILLOS con su portada, la categoría LABERINTO y "—" como mejor puntuación si no hay filas en `scores` para el juego. El filtro LABERINTO la muestra y es la única tarjeta de ese filtro.

**Juego**

- [ ] Tras "CARGANDO...", se ven el laberinto de 20 × 20, 216 puntos, 4 pastillas en las esquinas interiores, el jugador quieto en (9, 11) y las 3 sombras en (18, 1), (1, 8) y (18, 8).
- [ ] El HUD de React empieza en PUNTUACIÓN 0, VIDAS 3 y NIVEL 1, y el del canvas muestra 0, `NIVEL 1` y tres rombos.
- [ ] Las flechas y `W A S D` eligen la dirección; una dirección contra un muro se guarda y se toma en la primera casilla en la que es posible; la contraria da la vuelta en el acto, entre casillas.
- [ ] El jugador recorre 4,8 casillas por segundo y no atraviesa muros.
- [ ] Comer un punto suma 10 y una pastilla suma 50.
- [ ] Tras una pastilla, durante 6 s las sombras se dibujan asustadas y van a 2,4 casillas/s, y en los últimos 2 s parpadean.
- [ ] Atrapar sombras durante un mismo susto suma 200, 400 y 800, y cada sombra atrapada vuelve a su casilla inicial.
- [ ] Una sombra que acaba de volver no se puede atrapar ni quita vida durante 2 s.
- [ ] Al chocar con una sombra no asustada, VIDAS baja en 1, todos vuelven a su casilla inicial, el jugador parpadea 2 s sin poder perder otra vida, y se conservan la puntuación, el nivel y los puntos que quedaban.
- [ ] Al comer el último punto o pastilla, NIVEL pasa a 2, el tablero vuelve a tener 216 puntos y 4 pastillas, todos vuelven a su casilla inicial y las sombras van a 3,8 casillas/s.
- [ ] Al perder la tercera vida, VIDAS pasa a 0, el juego avisa (`over`) y el modal "FIN DEL JUEGO" muestra la puntuación del HUD.
- [ ] Dentro del canvas se ve el HUD del juego y fuera el de React, y los dos muestran la misma puntuación, las mismas vidas y el mismo nivel en todo momento.
- [ ] "JUGAR DE NUEVO" empieza con el tablero lleno, 0 puntos, 3 vidas y nivel 1, sin duplicar el bucle (la velocidad no cambia tras reiniciar).
- [ ] PAUSA y la tecla P congelan el juego (también el pulso de las pastillas y el tiempo del susto) y REANUDAR continúa desde el mismo punto. En pausa, las teclas del juego no actúan.
- [ ] Al entrar o salir de pantalla completa con la partida en marcha, el juego se pausa; si ya estaba en pausa, sigue en pausa.
- [ ] Con el modal de fin abierto, `Enter` y `Espacio` activan el botón enfocado.
- [ ] "SALIR" y "VOLVER AL VAULT" dejan la ruta sin errores en la consola y sin listeners colgados: al volver a entrar, una pulsación cambia la dirección una sola vez.

**Aspecto**

- [ ] En el lienzo solo se usan `#6e8677`, `#000000` y `#2f3b34`, y `git grep -nE "shadowBlur|shadowColor|globalAlpha|#00f5ff|#ff006e|#f5ff00|#39ff88|#00ff88|#07122e|#3355ff|#ff7a00" -- lib/arcade/` no devuelve nada.
- [ ] El jugador es un rombo negro con ojo, las sombras normales son cuadrados `#2f3b34` con contorno negro y las asustadas solo un contorno discontinuo: se distinguen sin color.
- [ ] El HUD del canvas se lee encima de las filas de muro (contorno `#6e8677`) y no hay nada del HUD en la esquina inferior derecha.
- [ ] La portada de PASILLOS solo usa los cuatro tonos de `game-cover.tsx` y muestra el pasillo con el jugador, los puntos y una sombra.
- [ ] La cabina, el HUD de React, el modal y las páginas se ven igual que antes de este spec.

**Leaderboard**

- [ ] El Salón de la Fama tiene las pestañas GLOBAL, ASTEROIDES, BLOQUES, LADRILLOS, CULEBRA y PASILLOS. La nueva muestra "SÉ EL PRIMERO EN ENTRAR AL SALÓN DE LA FAMA" mientras no tiene filas.
- [ ] Al guardar con el nombre "Usuario-test", se crea en `scores` una fila con `game_id = 'pasillos'`, `player_name = 'USUARIO-TEST'`, la puntuación exacta del modal y `user_id` nulo.
- [ ] Esa fila aparece al recargar en el top 10 de `/juegos/pasillos`, en GLOBAL y en la pestaña PASILLOS, y como mejor puntuación de la tarjeta.

**Calidad**

- [ ] Asteroides funciona igual: HUD 0 / 3 / 1, el imán, la pausa, el fin y el guardado siguen igual, y no se pausa al cambiar de pantalla completa.
- [ ] BLOQUES, LADRILLOS y CULEBRA funcionan igual (controles, pausa al cambiar de pantalla completa, LADRILLOS sin imán y con ratón, CULEBRA con su ayuda "?").
- [ ] En PASILLOS no aparece el botón "?" y la tecla H no hace nada.
- [ ] En `scores` solo quedan filas de prueba con `player_name = 'USUARIO-TEST'`.
- [ ] `npx tsc --noEmit`, `npm run lint` y `npm run build` terminan sin errores.
- [ ] `CLAUDE.md` describe PASILLOS, el número de spec y la nueva numeración de los borradores.

---

## Decisiones tomadas y descartadas

- **Sí:** portar `pacman(G)` de `references/games.js`. *(Decisión mía.)* Es la única categoría del CHECK sin juego (`LABERINTO`), la lógica ya existe y no necesita extensiones del motor.
- **No:** INVASORES (`invaders(G)`) como quinto juego. Repetiría `DISPAROS`; queda como alternativa en `references/game-suggestions-todo.md`.
- **Sí:** título PASILLOS e id `pasillos`. *(Decisión mía.)* Nombre propio genérico en español, como CULEBRA o LADRILLOS.
- **No:** "PAC-MAN" ni "COMECOCOS". El primero es la marca; el segundo es su nombre popular en España y remite al mismo juego comercial.
- **No:** "LABERINTO" como título. Se confundiría con el chip de la categoría en `/biblioteca`.
- **Sí:** jugador en forma de rombo con un ojo y perseguidores cuadrados llamados "sombras". *(Decisión mía.)* Evita la figura con boca y la silueta de fantasma, que son el arte del juego comercial.
- **Sí:** las sombras se distinguen por relleno vs. contorno discontinuo, no por color. *(Decisión mía.)* En la referencia las tres tienen colores distintos pero el mismo comportamiento, así que no hace falta distinguirlas entre sí.
- **Sí:** muros como casillas rellenas `#2f3b34`. *(Decisión mía.)* El contorno interior de la referencia, casilla a casilla, haría una rejilla muy cargada.
- **Sí:** HUD encima de las filas de muro, con contorno `#6e8677` como en CULEBRA, y las vidas en la fila inferior a la izquierda. *(Decisión mía.)* El laberinto ocupa todo el lienzo; bajo la puntuación (`y ≈ 44`) estaría el primer pasillo.
- **No:** reservar una franja para el HUD (laberinto de 20 × 18). Cambiaría el laberinto de la referencia.
- **Sí:** reglas, velocidades, puntos, vidas y niveles de la referencia tal cual, incluido que el susto no se corte al pasar de nivel. *(Decisión mía: con una referencia, `/add-game` recomienda conservarla.)*
- **Sí:** el reloj de animación avanza solo en `update`. *(Decisión mía, como en el spec 14.)* Así se congela en pausa.
- **Sí:** `pauseOnScreenChange: true`. *(Decisión mía, como BLOQUES, LADRILLOS y CULEBRA.)*
- **Sí:** categoría LABERINTO, sin migración del CHECK. *(Heredado de la referencia.)*
- **Sí:** textos de `games` adaptados de la referencia ("sombras" y "pastillas grandes"). *(Decisión mía.)*
- **Sí:** este spec es el 15. Los borradores de mando y táctil que `CLAUDE.md` numera como 15 y 16 no existen como archivo y pasan a ser 16 y 17, como ya se hizo en el spec 14. *(Decisión mía.)*
- **No:** ayuda "?" en este spec. *(Decisión mía.)* Sus sprites necesitarían una propuesta aprobada en PNG, como en el spec 14.
- **Sí:** solo la lógica de la fuente; el dibujo usa la paleta CRT de Asteroides. *(Heredado del spec 07.)*
- **Sí:** título, personajes y aspecto propios, sin el nombre, los personajes ni el arte de un juego comercial concreto.
- **Sí:** los dos HUD (el del canvas y el de React), con los mismos valores. *(Spec 07.)*
- **Sí:** la pausa es de la aplicación (PAUSA / P con `setPaused`); el juego no tiene control propio. *(Spec 07.)*
- **Sí:** el juego aislado en su archivo, y solo `lib/arcade/index.ts` lo conoce. *(Spec 07.)*
- **Sí:** una fila en `games` y ningún cambio de esquema; el ranking y el guardado salen solos. *(Spec 11.)*
- **Sí:** la migración se aplica en el último paso de código, porque la base es compartida.
- **Sí:** el ranking GLOBAL mezcla PASILLOS con los otros juegos aunque sus escalas de puntos no sean comparables. Normalizarlo es otro spec. *(Spec 11.)*
- **No:** controles táctiles, mando, sonido ni `CanvasGame` en este spec.
- **Definición rápida sin aclaraciones detalladas:** el spec lo escribió un subagente que no puede preguntar. Las preguntas pendientes están abajo.

---

## Preguntas abiertas

Hay que resolverlas (y corregir el spec si cambia algo) antes de pasarlo a `Aprobado`:

1. **Título.** ¿PASILLOS te vale, o prefieres otro nombre propio (p. ej. GALERÍAS o SOMBRAS)? El id cambia con él.
2. **Velocidad de las sombras.** En la referencia no tiene tope: en el nivel 7 igualan al jugador (4,8 casillas/s) y desde el 8 lo superan, así que la partida se vuelve casi imposible. ¿Se conserva tal cual (recomendado por `/add-game`) o se limita, por ejemplo a 4,6?
3. **Aspecto de los personajes.** ¿Te vale el rombo con ojo para el jugador y el cuadrado para las sombras, o quieres una propuesta en PNG antes de implementarlo, como se hizo con las comidas del spec 14?
4. **Ayuda "?".** ¿PASILLOS lleva ayuda (punto 10, pastilla 50, sombras 200 / 400 / 800) en este spec o en uno posterior?

---

## Riesgos identificados

| Riesgo | Mitigación |
| --- | --- |
| Sin tope de velocidad, las sombras superan al jugador desde el nivel 8. | Pregunta abierta 2. Si se conserva, las partidas largas terminan solas, lo que no rompe el ranking. |
| El HUD sobre la fila de muro `#2f3b34` se lee mal. | Contorno `#6e8677` de 4 px, ya probado en CULEBRA; criterio de aspecto. |
| Un rombo y un cuadrado de 18–20 px se confunden en móvil. | Relleno negro vs. `#2f3b34` con contorno; criterio de que se distinguen sin color. |
| El aspecto recuerda demasiado a un juego comercial. | Sin figura con boca ni silueta de fantasma, sin colores y con nombre propio; pregunta abierta 3. |
| La fila de `games` hace visible el juego en otros entornos antes del merge. | Se aplica en el último paso; un entorno sin el código muestra el placeholder y no guarda nada. |
| Las puntuaciones de PASILLOS (unos 2.400 por tablero, más las sombras) dominan o desaparecen del ranking GLOBAL. | Aceptado y documentado; la normalización va en otro spec. |
| En móvil no se puede jugar (botonera sin conectar). | Aceptado; va en el spec de controles táctiles. |

---

## Lo que **no** está en este spec

- Túneles, fruta, casa central, personalidades de las sombras, más laberintos y tope de velocidad.
- Ayuda "?" de PASILLOS.
- Campo panorámico, ratón, táctil, mando, sonido y modo televisor.
- Un componente genérico `CanvasGame`.
- Cambios en la cabina, las páginas, el header o los estilos.
- Cambios de esquema en `scores`, anti-trampas y normalización del ranking GLOBAL.
- Tests automatizados.

Cada uno de esos puntos, si se hace, va en su propio spec.
