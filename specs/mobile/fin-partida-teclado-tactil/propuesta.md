# El modal de fin abre el teclado del móvil · propuesta mobile

> **Estado:** Promovida → specs/22-mobile-fin-partida-teclado-tactil.md
> **Dónde:** `/juegos/culebra/jugar` (y la misma cabina de los cuatro juegos) · **Tamaños:** 411 × 914 y 914 × 411 (emulador), 390 × 844, 844 × 390 y 914 × 307 (Playwright) · **Puntero:** táctil · **Gravedad:** se ve mal · **Fecha:** 2026-12-05 · **Coste:** S

## Qué pasa

Al terminar la partida, el campo "TU NOMBRE" del modal de fin recibe el foco solo (`autoFocus`) y, en el Chrome del emulador Android (Medium Phone, 411 × 914 CSS), se abre el teclado virtual sin que el jugador lo pida:

- **Vertical:** el teclado (con su barra de autocompletar) empieza en y = 935 px físicos de 1600 y tapa 380 px CSS de 914. Solo queda a la vista la parte de arriba del modal. Para llegar a JUGAR DE NUEVO hay que cerrar antes el teclado.
- **Horizontal (en ventana):** el teclado empieza en y = 263 px físicos de 720. Entre la barra de Chrome y el teclado solo quedan **70 px CSS** de página. No se ve ningún botón del modal, que sí cabe y se desliza cuando no hay teclado.
- **Teclas fantasma:** si el dedo sigue tocando la cruceta cuando acaba la partida, el toque cae en el teclado y escribe en el nombre. En la prueba quedó "MOB-TEST-USERH": una "H" que nadie quiso escribir.

En Playwright táctil (390 × 844, 844 × 390 y 914 × 307, 3D GENERAL), `document.activeElement` es el `<input type="text">` justo al abrirse el modal en los tres tamaños. Headless no dibuja teclado virtual, así que el teclado solo se ve en el emulador.

## Por qué

`components/play-screen.tsx:1391`: el `<input>` del nombre lleva `autoFocus` sin condición. Viene del spec 01 (paso 10), pensado para el teclado del escritorio, donde se termina la partida y se escribe sin tocar el ratón. Ningún criterio de un spec exige ese foco.

## Arreglo propuesto

`autoFocus={!coarse}` en ese `<input>`. `coarse` ya existe en la cabina (`components/play-screen.tsx:291`, `useCoarsePointer()` del spec 20), así que no hace falta CSS nuevo ni `window.innerWidth`. Con puntero táctil el modal se abre sin foco en el campo: el jugador toca "TU NOMBRE" si quiere guardar, o JUGAR DE NUEVO si no.

**No cambia:** con ratón y teclado (escritorio, y una ventana estrecha con ratón) el campo sigue enfocándose solo y Enter guarda como hoy. El modal, sus tamaños, el guardado y `av_player_name` no cambian.

## Criterios afectados

- **M3.4** (el modal de fin cabe en la pantalla y no tapa los botones): con el teclado abierto no se cumple en el emulador.
- Spec 20, criterio `[x]` "En 3D en horizontal con pantalla completa, el modal de fin cabe en la pantalla (se desplaza si hace falta)…": en Playwright se cumple, pero en un móvil real el teclado que se abre solo lo tapa. El spec 20 no se toca; este spec lo completa.

## Vídeos

Las capturas `.png` de la primera auditoría se sustituyeron por vídeos (2026-12-05, regla de evidencias en vídeo):

- `assets/emu-bloques-jugar-fin-vertical.mp4` @ 0:36: emulador en vertical, el teclado se abre al terminar BLOQUES.
- `assets/emu-culebra-jugar-fin-horizontal.mp4` @ 0:16: emulador en pantalla completa horizontal, CULEBRA 2D; se abre el teclado y un toque del gamepad escribe una "W" en el nombre.
- `assets/jugar-390x844-tactil.webm` @ 0:16: Playwright táctil, LADRILLOS, foco en "TU NOMBRE" al abrirse el modal.
- `assets/jugar-914x307-tactil.webm` @ 0:11: Playwright táctil, BLOQUES, el campo enfocado (doble borde) en horizontal.

## También en BLOQUES (auditoría del 2026-12-05, 2D)

- Emulador (411 × 914 CSS), vertical: tras JUGAR DE NUEVO y perder la partida, el campo "TU NOMBRE" se enfoca y se abre el teclado (`mInputShown=true` en `dumpsys input_method`). Vídeo: `assets/emu-bloques-jugar-fin-vertical.mp4` @ 0:36.
- En el primer fin de partida, en horizontal (914 × 411), no se abrió el teclado (`mInputShown=false`).
- Playwright táctil en 2D: `document.activeElement` es el `<input>` a 360 × 800, 390 × 844 y 1280 × 800, pero es `BODY` a 844 × 390 y 914 × 307. El foco automático, por tanto, no es estable en horizontal; con `autoFocus={!coarse}` deja de importar.

## Riesgos

- Con puntero táctil y un teclado Bluetooth, el jugador tendrá que tocar el campo antes de escribir. Se acepta: el spec 20 deja fuera los teclados físicos en el móvil.
- `coarse` vale `false` durante la hidratación (spec 20). El modal solo se monta al terminar la partida, cuando ya está hidratado, así que en táctil vale `true` y en escritorio `false`. Lo comprueba un criterio.

## Cómo aprobar

Abre `spec.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/mobile-port`: lo promueve a `specs/NN-…` y lo implementa.
