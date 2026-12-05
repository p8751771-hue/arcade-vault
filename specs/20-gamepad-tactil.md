# SPEC 20 — Gamepad táctil para todos los juegos

> **Estado:** Implementado
> **Depende de:** SPEC 04 (paleta), SPEC 07 (cabina y botonera sin conectar), SPEC 08 (pantalla completa), SPEC 09 (campo panorámico), SPEC 12, 13 y 14 (BLOQUES, LADRILLOS, CULEBRA), SPEC 16 y 17 (vista 3D y menú radial), SPEC 19 (modalidades)
> **Fecha:** 2026-12-05
> **Objetivo:** Que los cuatro juegos se puedan jugar con el dedo en un móvil o una tablet, en vertical y en horizontal, con un solo gamepad táctil común a todos los juegos en el que cada juego declara sus botones.

---

## Por qué existe este spec

En móvil hoy no se puede jugar. La botonera de `components/play-screen.tsx` (`PAD_BUTTONS`: `<`, `^`, `v`, `>`, `ACCIÓN`) está "sin conectar a ningún juego" desde el spec 07. Además solo se ve con un ancho menor de 760 px y se oculta en pantalla completa. Los specs 12, 13 y 14 dejaron el táctil, de forma explícita, para "el spec de controles táctiles": es este.

La persona pidió tres propuestas de gamepad dibujadas en vertical y en horizontal (seis imágenes), con el diseño actual del sistema, y que una pudiera ir transparente delante del juego. Durante la definición añadió: **"aplicar una solución para todos los juegos"**. Todas las decisiones de abajo salen de sus respuestas del 2026-12-04.

## Variante elegida

> **Variante elegida:** **C · Consola portátil** (elegida por la persona el 2026-12-05). Solo se implementa C; A y B quedan descartadas en "Decisiones". Las secciones de A y B se mantienen como registro de lo que se comparó.

Las imágenes muestran ASTEROIDES, que es el juego que usa más botones a la vez (girar, empujar y disparar). Las genera `specs/assets/20-gamepad-tactil/propuesta.html` (`?img=1..6`, renderizado con `google-chrome --headless --force-device-scale-factor=2`): 390 × 844 px CSS en vertical y 844 × 390 en horizontal, a ×2. Los dedos dibujados como círculos discontinuos marcan dos toques a la vez (EMPUJE + DISPARA): así se ve el multitáctil y el estado pulsado (botón invertido, negro con texto `crt-invert`).

### A · Clásica (opaca, fuera del canvas)

![A vertical](assets/20-gamepad-tactil/gamepad-a-vertical.png) ![A horizontal](assets/20-gamepad-tactil/gamepad-a-horizontal.png)

- **Vertical** (`gamepad-a-vertical.png`): la cabina queda igual que hoy (HUD de React, botones, marco con el canvas). Debajo hay un panel `crt-surface` con borde negro de 3 px y el título "MANDO · ASTEROIDES". A la izquierda va la cruceta de botones cuadrados sueltos, a la derecha un botón de acción grande. El hueco de una dirección que el juego no declara se dibuja con borde discontinuo y no hace nada.
- **Horizontal** (`gamepad-a-horizontal.png`): en pantalla completa hay dos columnas opacas de unos 184 px, la cruceta a la izquierda y las acciones a la derecha, con PAUSA y VENTANA arriba a la derecha. El canvas va entre las dos y nunca queda tapado.
- **A favor:** no tapa nada del juego y es lo más cercano a la botonera actual. **En contra:** en horizontal se pierden unos 370 px de ancho para el campo.

### B · Overlay translúcido (delante del canvas)

![B vertical](assets/20-gamepad-tactil/gamepad-b-vertical.png) ![B horizontal](assets/20-gamepad-tactil/gamepad-b-horizontal.png)

- **Vertical** (`gamepad-b-vertical.png`): el canvas ocupa todo el ancho, sin marco. El HUD se reduce a una fila de placas translúcidas ("004500 · NV 2", modalidad, PAUSA, COMPLETA). La cruceta y un botón de acción redondo flotan sobre las esquinas de abajo del canvas, con relleno `crt-surface` al 45 % y borde negro de 2 px. Pulsado, el relleno pasa a negro al 72 %.
- **Horizontal** (`gamepad-b-horizontal.png`): en pantalla completa el canvas es el campo panorámico del spec 09 (bandas a los lados si la pantalla es más ancha que 16:9). La cruceta va abajo a la izquierda y la acción abajo a la derecha, encima del canvas. PAUSA y VENTANA van en las bandas laterales.
- **A favor:** el campo más grande en las dos orientaciones. **En contra:** tapa las esquinas de abajo del campo, donde también hay juego (rocas de ASTEROIDES, la pala de LADRILLOS en los bordes).

### C · Consola portátil

![C vertical](assets/20-gamepad-tactil/gamepad-c-vertical.png) ![C horizontal](assets/20-gamepad-tactil/gamepad-c-horizontal.png)

- **Vertical** (`gamepad-c-vertical.png`): toda la pantalla es una carcasa `crt-surface` con esquinas redondeadas. Arriba van "ARCADE VAULT", SALIR y una línea de marcadores ("004500 · VIDAS 3 · NIVEL 2 · 2D"). La pantalla va dentro de un bisel `crt-line` con el nombre del juego. Debajo hay una cruceta de una pieza (el brazo sin uso va rayado), botones de acción redondos A / B (un botón no declarado se dibuja discontinuo, con "SIN USO") y botones-píldora PAUSA y PANTALLA. VISTA 3D solo existe en juegos con vista 3D (hoy CULEBRA); la imagen lo muestra para enseñar dónde iría. La rejilla de altavoz es decorativa.
- **Horizontal** (`gamepad-c-horizontal.png`): la pantalla queda en el centro, la cruceta en el agarre izquierdo y A / B en el derecho, con píldoras arriba. Esta imagen está **en ventana** y muestra el aviso "TOCA: PANTALLA COMPLETA" sobre el bisel.
- **A favor:** la que más se parece a "una máquina de juegos" y la más reconocible. **En contra:** la carcasa y el bisel restan espacio al campo en vertical, y cambia más la cabina actual.

Las tres variantes comparten modelo de datos, motor, reglas de visibilidad, 3D, vibración y orientación. Solo cambian el componente visual y la disposición.

---

## Alcance

**Dentro:**

- **Motor:** `RunningGame.input(code, down)` en `lib/arcade/engine.ts`. Pulsa y suelta una `KeyCode` por la misma vía que el teclado (`press` / `release` internos), así que `keys`, `hit` y `pressed` se comportan igual. No crea `KeyboardEvent` sintéticos.
- **Declaración por juego:** `TOUCH_PADS` en `lib/arcade/index.ts` (junto a `GAME_HELP`) con los tipos de `lib/arcade/touch-pad.ts`, y una entrada para cada uno de los cuatro juegos.
- **Componente** `components/touch-pad.tsx`, que sustituye a `PAD_BUTTONS` y a su `<div>` en `play-screen.tsx`, con la variante elegida en vertical y en horizontal.
- **Multitáctil:** cada botón sigue su propio `pointerId` (`setPointerCapture`), con `touch-action: none` y sin selección ni menú contextual. Se pueden mantener varios botones a la vez.
- **Visibilidad por tipo de puntero:** el gamepad aparece con `(pointer: coarse)` (variante `pointer-coarse:` de Tailwind v4), en cualquier ancho y también en pantalla completa. Con ratón no aparece aunque la ventana sea estrecha. Desaparece `min-[760px]:hidden`.
- **Orientación:** variantes `portrait:` / `landscape:` de Tailwind, sin `window.innerWidth` (regla del proyecto).
- **Botones de cabina táctiles:** PAUSA / REANUDAR y PANTALLA COMPLETA / VENTANA siempre al alcance del dedo en las dos orientaciones, en el sitio que marca la variante.
- **Horizontal en ventana:** se juega igual y aparece un aviso discreto "TOCA: PANTALLA COMPLETA" (botón que entra en pantalla completa). Solo se ve con puntero táctil, en horizontal, fuera de pantalla completa y si `supported`.
- **Bloqueo de orientación:** al entrar en pantalla completa con puntero táctil, `screen.orientation.lock("landscape")`; al salir, `unlock()`. Un rechazo o una API ausente se ignoran.
- **Vibración:** `navigator.vibrate(10)` al apoyar el dedo en un botón del gamepad, solo si existe y sin `prefers-reduced-motion` (leído en vivo). Sin interruptor.
- **3D en táctil:** VISTA 3D y MENÚ 3D funcionan con un toque. El menú radial se abre con un toque y un sector se elige tocándolo. El gamepad juega igual en 3D (la misma `input`; `Scene3D.mapKey` también se aplica a las pulsaciones del gamepad). **MODO LIBRE queda deshabilitado con puntero táctil**: sector con etiqueta discontinua, `disabled` y texto "NO TÁCTIL".
- **Documentación:** `CLAUDE.md`, `.claude/rules/juegos.md` y `.claude/skills/add-game/guia-integracion.md` (un juego nuevo declara su entrada en `TOUCH_PADS`).

**Fuera de alcance (para specs futuros):**

- Vuelo 3D táctil (joystick para MODO LIBRE, arrastrar para mirar).
- Dedo sobre el canvas: LADRILLOS se juega solo con el gamepad. `usesPointer` sigue siendo solo ratón.
- Mandos físicos (Gamepad API) y teclado Bluetooth específico.
- Que el jugador elija entre las tres variantes en tiempo de ejecución, y el interruptor de vibración.
- Imán táctil (el spec 10 lo deja solo con ratón; no cambia).
- Sonido, botones reubicables por el jugador y tamaño de botones configurable.

---

## Modelo de datos

No hay tablas, migraciones ni `localStorage` nuevos. Solo tipos y una constante de código.

```ts
// lib/arcade/touch-pad.ts
import type { KeyCode } from "./engine";

/** Un botón del gamepad táctil. `code` es la tecla que pulsa en el motor. */
export interface TouchButton {
  code: KeyCode;
  /** Texto del botón (Press Start 2P, mayúsculas). En "dir" va bajo la flecha. */
  label: string;
}

/** Lo que declara un juego: direcciones de la cruceta y de 1 a 3 acciones. */
export interface TouchPad {
  /** Huecos de la cruceta que usa el juego; el resto se dibuja sin uso. */
  dirs: Partial<Record<"ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight", string>>;
  /** Botones de acción, en orden de importancia (el primero es el grande / A). */
  actions: readonly TouchButton[]; // 1..3
}
```

```ts
// lib/arcade/index.ts, junto a GAME_HELP
export const TOUCH_PADS: Partial<Record<GameId, TouchPad>> = { /* tabla de abajo */ };
```

| Juego      | Cruceta (hueco → etiqueta)                     | Acciones (tecla → etiqueta)                                   |
| ---------- | ---------------------------------------------- | ------------------------------------------------------------- |
| ASTEROIDES | ← GIRAR · → GIRAR · ↑ EMPUJE                   | Space → DISPARA                                               |
| BLOQUES    | ← MOVER · → MOVER                              | ArrowUp → ROTAR · KeyA → ROTAR IZQ · Space → CAER             |
| LADRILLOS  | ← MOVER · → MOVER                              | Space → LANZAR                                                |
| CULEBRA    | ← · ↑ · ↓ · → (sin etiqueta)                   | — (ninguna: el panel de acciones no se muestra)               |

- La tabla sale del código actual: ASTEROIDES lee `ArrowLeft` / `ArrowRight` / `ArrowUp` y `hit("Space")`; BLOQUES `ArrowLeft` / `ArrowRight` (con repetición al mantener), `ArrowUp` / `KeyD` (horario), `KeyA` (antihorario) y `Space` (caída). No usa `ArrowDown`. LADRILLOS lee `keys.ArrowLeft` / `ArrowRight` y lanza con `Space` / `ArrowUp`; CULEBRA lee `g.pressed` con las cuatro flechas.
- BLOQUES tiene `wasdAsArrows: false`: `input("KeyA", …)` llega como `KeyA` porque `input` recibe ya una `KeyCode` y no pasa por `KEY_ALIASES`.
- Un juego de `ARCADE_GAMES` sin entrada en `TOUCH_PADS` no muestra gamepad (y el criterio de aceptación exige que los cuatro la tengan). El placeholder de un juego sin motor tampoco lo muestra.
- En la variante C, las acciones son los botones redondos A, B y X en ese orden; con una sola acción, B se dibuja discontinuo con "SIN USO" (como en la imagen). En A y B, la primera acción es el botón grande y las demás van más pequeñas encima.

**Motor:**

```ts
// lib/arcade/engine.ts — RunningGame
/**
 * Pulsa (`down` true) o suelta una tecla del juego como si viniera del teclado
 * (spec 20). Una pulsación repetida sin soltar no cuenta como nueva (`hit`).
 */
input(code: KeyCode, down: boolean): void;
```

---

## Comportamiento

- **Pulsar:** `pointerdown` en un botón: `setPointerCapture`, `input(code, true)`, estado pulsado (invertido) y vibración. **Soltar:** `pointerup`, `pointercancel` o `lostpointercapture` → `input(code, false)`. Arrastrar el dedo fuera del botón **no** lo suelta (lo retiene la captura). Se suelta al levantar el dedo.
- **Soltar todo:** al pasar a `paused` o `over`, al desmontar el gamepad, con `visibilitychange` oculto y con `blur`, el gamepad suelta todos sus botones mantenidos (ninguna tecla se queda pegada; el motor ya suelta las suyas en `blur`).
- Con la partida en pausa (también la de la ayuda, el imán o el menú radial) el gamepad sigue visible, pero no llama a `input`: solo pulsa con la fase `running` y sin nada que pause la partida. El motor, en cambio, sí registra las teclas en pausa (`press` no mira `paused`), así que el filtro va en el gamepad. Con el modal de fin abierto el gamepad se oculta, igual que hoy.
- **Tamaño:** cada botón mide al menos 48 × 48 px CSS a 360 px de ancho.
- **Colores:** solo `crt-*`. Texto `crt-ink`, o `crt-invert` sobre negro. Los translúcidos de B son `bg-crt-surface/45` y `bg-crt-ink/70`, con el texto siempre ≥ 4,5:1 sobre el fondo resultante.
- **Pantalla completa con gamepad:** el aspecto que se envía con `setScreenAspect` es el del **hueco del canvas**, no el de la ventana. En A horizontal es la ventana menos las dos columnas; en B, la ventana; en C, el interior del bisel. Así el campo panorámico (spec 09) no queda tapado ni estirado. En vertical el campo sigue cuadrado (el mínimo es 480).
- **Puntero táctil en JavaScript:** la disposición es solo CSS. Solo MODO LIBRE, el bloqueo de orientación y el aspecto de pantalla completa necesitan saberlo en JS: un hook `components/use-coarse-pointer.ts` con `useSyncExternalStore` sobre `matchMedia("(pointer: coarse)")` (`false` en el servidor y al hidratar, como `supported` en `use-fullscreen.ts`).
- **Teclado y ratón no cambian:** P, F, H, V y Q, el imán y `usesPointer` siguen como estaban.

---

## Plan de implementación

Cada paso deja la app funcionando.

1. **Motor.** `input(code, down)` en `RunningGame`, reutilizando `press` / `release`. Ningún juego cambia. Comprobar con un script que una secuencia de `input` da la misma puntuación que las mismas teclas.
2. **Declaración.** `lib/arcade/touch-pad.ts` y `TOUCH_PADS` con los cuatro juegos de la tabla.
3. **Gamepad vertical.** `components/touch-pad.tsx` con la variante elegida en vertical, multitáctil, pulsado invertido y "soltar todo"; sustituye a `PAD_BUTTONS` en `play-screen.tsx` y se muestra con `pointer-coarse:`.
4. **Horizontal y pantalla completa.** Disposición `landscape:` de la variante, gamepad visible en pantalla completa, aspecto del hueco del canvas, aviso "TOCA: PANTALLA COMPLETA" en ventana, bloqueo / desbloqueo de orientación en `components/use-fullscreen.ts`.
5. **Botones de cabina y vibración.** PAUSA / REANUDAR y PANTALLA COMPLETA / VENTANA en el sitio de la variante; `navigator.vibrate(10)` sin movimiento reducido.
6. **3D táctil.** Comprobar que VISTA 3D, MENÚ 3D y los sectores del radial funcionan con `pointerType: "touch"` (y arreglar en `components/radial-menu.tsx` lo que no funcione); `mapKey` aplicado a `input`; MODO LIBRE deshabilitado con `use-coarse-pointer`.
7. **Documentación.** `CLAUDE.md` (resumen con spec 20 y "touch"), `.claude/rules/juegos.md` (sustituir "Touch does nothing yet" por el contrato de `input` / `TOUCH_PADS`) y `.claude/skills/add-game/guia-integracion.md` (un juego nuevo declara su `TOUCH_PADS`).
8. **Verificación.** Criterios de abajo con `playwright-core` y `/usr/bin/google-chrome` en contexto móvil, `npx tsc --noEmit`, `npm run build` (con `next dev` parado), evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`. Después, **preguntar a la persona si quiere revisarlo en emuladores** siguiendo `docs/pruebas-mobile-android.md` (obligatorio por `CLAUDE.md`).
9. **Cabecera en horizontal táctil.** Con puntero táctil la cabecera del sitio usa la disposición móvil (hamburguesa, sin enlaces ni créditos) hasta 1199 px de ancho, no solo hasta 840 px: la de escritorio mide 1034 px (1116 con un nombre de sesión de 14 letras) y en un teléfono en horizontal (914 px CSS) desborda, Chrome aleja el zoom para que quepa y al volver a vertical deja la página ampliada (×1,13) y cortada. Dos variantes Tailwind en `app/globals.css` (`nav-movil` / `nav-escritorio`) sustituyen a `max-[841px]:` / `min-[841px]:` en `components/site-header.tsx`; con ratón el corte sigue en 840 px como la referencia. Verificar en el emulador: entrar en horizontal, salir del juego al menú, volver a vertical y que el zoom sea 1.
10. **Cámara elegida tras reiniciar.** Con movimiento reducido la escena 3D arranca en GENERAL (spec 16), así que "CAMBIAR Y REINICIAR" (spec 19) hacia TERCERA o PRIMERA reiniciaba en GENERAL y la elección se perdía. Se vio en el emulador con las animaciones de Android a 0, que Chrome lee como `prefers-reduced-motion`. `components/use-view-3d.ts` recuerda la última cámara elegida a mano en la visita (`chosenCamera`) y, con movimiento reducido, `initialCamera` / `expectedCamera` la usan en vez de GENERAL; sin elección sigue siendo GENERAL. `docs/pruebas-mobile-android.md` avisa de que quitar las animaciones activa el movimiento reducido.
11. **Radial y fin de partida en horizontal.** En horizontal en ventana la pantalla de la consola mide ~240 px y el radial (328 px fijos) se cortaba por los lados: `components/radial-menu.tsx` hace de su capa un contenedor de tamaño y el dial mide `min(328px, 100cqmin)` (el SVG escala con su `viewBox`; la elección por ángulo ya usa el centro real). En horizontal en pantalla completa el modal de fin en 3D (458 px) era más alto que la pantalla (307 px), se cortaba por arriba y tapaba VISTA 3D / MENÚ 3D: el modal lleva `max-h-full overflow-y-auto` y, con `pointer-coarse:landscape:`, en 3D va centrado y más compacto.
12. **Panel del menú en horizontal.** Con la cabecera móvil en horizontal (paso 9) el panel de la hamburguesa mide 399 px de contenido en una pantalla de 307 px: "Iniciar Sesión" y "CRÉDITOS · 03" quedaban fuera y, al ser un panel fijo, no se podían alcanzar. El `<aside>` de `components/site-header.tsx` lleva `overflow-y-auto` y se desliza por dentro; en vertical cabe y no cambia nada.

---

## Criterios de aceptación

**Jugar con el dedo**

- [x] Con contexto móvil (`hasTouch`, `isMobile`) a 390 × 844 y a 844 × 390, cada uno de los cuatro juegos se puede jugar de principio a fin solo con toques en el gamepad: la puntuación sube y la partida termina en el modal de fin.
- [x] Los botones de cada juego son exactamente los de la tabla de `TOUCH_PADS`; los huecos sin uso no hacen nada.
- [x] En ASTEROIDES, mantener EMPUJE y tocar DISPARA a la vez hace las dos cosas (dos `pointerId` simultáneos).
- [x] Mantener ← en BLOQUES repite el movimiento igual que con el teclado; ROTAR IZQ gira en sentido antihorario.
- [x] Arrastrar el dedo fuera de un botón mantenido no lo suelta; levantarlo sí. Tras `pointercancel` ninguna tecla queda pulsada.
- [x] Al pausar, al terminar la partida o al ocultar la pestaña, ningún botón queda pulsado al volver.

**Visibilidad y disposición**

- [x] Con puntero táctil el gamepad se ve en cualquier ancho (también a 1280 × 800 en horizontal); con ratón no se ve, ni siquiera a 390 px de ancho.
- [x] La disposición vertical y la horizontal coinciden con las imágenes de la variante elegida (posiciones y estilos; el contenido del canvas varía).
- [x] En pantalla completa horizontal el gamepad sigue visible, el canvas no se estira y (en A y C) ningún botón queda encima del canvas.
- [x] En horizontal en ventana aparece "TOCA: PANTALLA COMPLETA" y al tocarlo se entra en pantalla completa; con ratón o en vertical no aparece.
- [x] Todos los botones miden al menos 48 × 48 px a 360 px de ancho.
- [x] Solo hay colores `crt-*` y ninguno de los colores prohibidos de `CLAUDE.md`. El texto es `crt-ink` o `crt-invert` sobre negro, con contraste ≥ 4,5:1 (también sobre los translúcidos de B si se elige B).

**Cabina, orientación y vibración**

- [x] PAUSA / REANUDAR y PANTALLA COMPLETA / VENTANA se pueden tocar en las dos orientaciones.
- [x] Al entrar en pantalla completa con puntero táctil se llama a `screen.orientation.lock("landscape")` y al salir a `unlock()`. Si la API falta o rechaza, no hay error en consola y el juego sigue.
- [x] Al tocar un botón del gamepad se llama a `navigator.vibrate(10)`; con `prefers-reduced-motion: reduce` no se llama.

**3D táctil**

- [x] En CULEBRA, VISTA 3D cambia la vista con un toque, MENÚ 3D abre el radial y un toque en un sector lo elige.
- [x] El gamepad juega en 3D, y en TERCERA / PRIMERA las flechas del gamepad pasan por `mapKey` igual que las del teclado.
- [x] Con puntero táctil, MODO LIBRE aparece deshabilitado ("NO TÁCTIL", etiqueta discontinua) y no se puede elegir; con ratón funciona como antes.

**Cabecera en horizontal táctil**

- [x] Con puntero táctil a 914 × 411 (teléfono en horizontal) ninguna página del sitio es más ancha que la pantalla y la cabecera muestra la hamburguesa; al pasar de horizontal a vertical la escala de `visualViewport` es 1.
- [x] Con puntero táctil a 1200 px o más, y con ratón a 841 px o más, la cabecera es la de escritorio como antes.

**Cámara tras reiniciar**

- [x] Con `prefers-reduced-motion: reduce`, la primera escena 3D arranca en GENERAL; tras elegir PRIMERA en el radial y "CAMBIAR Y REINICIAR", la partida nueva es 3D PRIMERA (escena y modalidad), y lo mismo con TERCERA.

**Radial y fin de partida en horizontal**

- [x] Con puntero táctil a 914 × 307 en ventana, el radial cabe dentro de la pantalla del juego (239 px) y tocar un sector lo elige.
- [x] En 3D en horizontal con pantalla completa, el modal de fin cabe en la pantalla (se desplaza si hace falta) y no tapa los botones de los lados; con ratón el radial sigue midiendo 328 px y el modal sigue abajo a la izquierda.

**Panel del menú en horizontal**

- [x] Con puntero táctil a 914 × 307 el panel del menú se desliza por dentro y se alcanzan "Iniciar Sesión" y "CRÉDITOS · 03"; en vertical a 411 × 810 el panel no tiene barra de desplazamiento.

**Sin regresiones**

- [x] Con teclado y ratón, en escritorio, todo funciona igual que antes: teclas, P / F / H / V / Q, imán, LADRILLOS con ratón, pantalla completa y modal de fin.
- [x] `npx tsc --noEmit` y `npm run build` terminan sin errores.

---

## Decisiones tomadas y descartadas

- **Sí:** tres propuestas (A Clásica, B Overlay, C Consola) con seis imágenes; la persona elige una y solo esa se implementa. *(Respuesta de la persona.)*
- **Sí:** variante **C · Consola portátil**. **No:** A · Clásica ni B · Overlay. *(Elección de la persona, 2026-12-05.)*
- **No:** implementar las tres y dejar que el jugador elija; triplica el código y las pruebas en emulador. *(Respuesta de la persona.)*
- **No:** un spec solo de imágenes con la implementación aparte. *(Respuesta de la persona.)*
- **Sí:** un único gamepad para todos los juegos, y cada juego solo declara qué teclas usa y con qué etiqueta ("aplicar una solución para todos los juegos"). *(Respuesta de la persona.)*
- **No:** un pad idéntico con botones inactivos en cada juego, porque confunde: ¿por qué hay un ↓ en ASTEROIDES? *(Respuesta de la persona.)*
- **Sí:** `TOUCH_PADS` como constante junto a `GAME_HELP`, no como opción de `ArcadeGame`. La cabina necesita los botones antes de crear la partida y sin instanciar el juego. *(Decisión mía.)*
- **Sí:** `RunningGame.input` en el motor en vez de `KeyboardEvent` sintéticos. Evita que el gamepad dependa del `preventDefault`, de los atajos de la cabina y de la captura de `use-view-3d.ts`. *(Decisión mía.)*
- **Sí:** las imágenes muestran ASTEROIDES y una tabla da los botones de los demás. *(Respuesta de la persona.)*
- **Sí:** LADRILLOS solo con gamepad; el dedo sobre el canvas queda para otro spec. *(Respuesta de la persona.)*
- **Sí:** mostrar el gamepad con `(pointer: coarse)` y no por ancho. *(Respuesta de la persona.)*
- **Sí:** PAUSA y PANTALLA COMPLETA táctiles, vibración, bloqueo de orientación y 3D en táctil. *(Respuesta de la persona.)*
- **Sí:** vibración fija de 10 ms, sin interruptor, y sin vibración con movimiento reducido. *(Respuesta de la persona.)*
- **Sí:** 3D con un toque (vista, menú y sectores), pero MODO LIBRE deshabilitado en táctil; el vuelo táctil va a otro spec. *(Respuesta de la persona.)*
- **Sí:** en horizontal en ventana se juega igual y aparece un aviso de pantalla completa. **No:** tapar el juego con un cartel, ni que el horizontal exista solo en pantalla completa. *(Respuesta de la persona.)*

- **Sí:** con puntero táctil la cabecera usa la disposición móvil hasta 1199 px. **No:** cambiar el corte de 840 px también con ratón (la referencia manda en escritorio) ni bloquear el zoom con `maximum-scale` (rompe la accesibilidad). *(Respuesta de la persona: añadirlo al spec 20, 2026-12-05.)*
- **Sí:** con movimiento reducido, una cámara elegida a mano se mantiene en las partidas siguientes de la visita; solo la primera escena arranca en GENERAL. **No:** ignorar el movimiento reducido ni guardar esa elección más allá de la visita (eso ya lo hace `av_camera` sin movimiento reducido). *(Respuesta de la persona: añadirlo al spec 20, 2026-12-05.)*
- **Sí:** el radial se encoge para caber y el modal de fin en 3D se centra en horizontal táctil, aunque tape el monumento. *(Respuesta de la persona: incluirlo en el spec 20, 2026-12-05.)*
- **Sí:** el panel del menú se desliza por dentro cuando no cabe. **No:** compactar sus enlaces en horizontal (cambia el diseño de la referencia). *(Respuesta de la persona: arreglarlo en una rama corta y anotarlo en el spec 20, 2026-12-05.)*
---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| iPhone no tiene Fullscreen API para elementos, ni `navigator.vibrate`, ni `screen.orientation.lock`. | Degradado aceptado: el horizontal funciona en ventana, el aviso no sale sin `supported`, la vibración y el bloqueo se omiten sin error. |
| B tapa las esquinas de abajo del campo, donde hay juego. | Se acepta si se elige B; se mide en el emulador con los cuatro juegos. Los botones de B son los más pequeños que permiten los 48 px. |
| `pointercancel` (gesto del sistema, notificación, llamada) deja una tecla pulsada. | "Soltar todo" en `pointercancel`, `lostpointercapture`, `blur` y `visibilitychange`; está en los criterios. |
| El aspecto del hueco cambia con la variante, y un error deja el campo tapado o con bandas de más. | Criterio de canvas no estirado y sin botones encima en A / C; se prueba a 844 × 390 y a 1280 × 800. |
| Doble toque o pellizco hacen zoom o seleccionan texto mientras se juega. | `touch-action: none`, `select-none` y `onContextMenu` cancelado en el gamepad. |
| Un juego futuro necesita más de tres acciones. | El tipo admite 1–3; un juego que necesite más lo resuelve en su propio spec. |
