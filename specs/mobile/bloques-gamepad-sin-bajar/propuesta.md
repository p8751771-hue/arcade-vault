# BLOQUES no deja bajar rápido con el dedo · propuesta mobile

> **Estado:** Promovida → specs/21-mobile-bloques-gamepad-sin-bajar.md
> **Dónde:** `/juegos/bloques/jugar` (y el texto de controles de `/juegos/bloques`) · **Tamaños:** todos con puntero táctil (medido a 360 × 800, 390 × 844, 844 × 390, 914 × 307 y 1280 × 800 en Playwright, y a 411 × 914 / 914 × 411 en el emulador) · **Puntero:** táctil · **Gravedad:** detalle (se puede jugar, pero falta un control del juego) · **Fecha:** 2026-12-05 · **Coste:** S

## Qué pasa

BLOQUES lee `↓` mantenida para que la pieza caiga 12 veces más rápido (bajada rápida, sin puntos). Con teclado funciona, y la ficha lo anuncia ("↓: bajar rápido"). En el gamepad táctil el brazo de abajo de la cruceta está rayado y no hace nada: con el dedo solo se puede mover, girar y dejar caer de golpe (CAER). En Playwright los botones visibles son exactamente cinco ("Izquierda: MOVER", "Derecha: MOVER", "A: ROTAR", "B: ROTAR IZQ", "X: CAER") en los cinco tamaños táctiles; no hay botón "Abajo". La puntuación no cambia (la bajada rápida no da puntos), pero el jugador táctil no tiene la forma de acelerar una pieza sin soltarla de golpe.

## Por qué

- `lib/arcade/bloques.ts:339`: `acc += dt * (k.ArrowDown ? SOFT_DROP_SPEED : 1);` (y `:86`, `SOFT_DROP_SPEED = 12`), desde el spec 12 (paso 3; criterio `[x]` "`↓` mantenida acelera la caída sin sumar puntos", `specs/12-juego-bloques.md:224`).
- `lib/arcade/index.ts:36-43`: la entrada `bloques` de `TOUCH_PADS` declara solo `ArrowLeft` y `ArrowRight` en `dirs`.
- El origen es un error en la tabla del spec 20: `specs/20-gamepad-tactil.md:114` dice que BLOQUES "No usa `ArrowDown`", y la tabla de la línea 110 lo deja fuera.

## Arreglo propuesto

Añadir `ArrowDown: ""` a `dirs` de `bloques` en `TOUCH_PADS`. El brazo de abajo deja de estar rayado, se llama "Abajo" para lectores de pantalla y, mantenido, pulsa `ArrowDown` con `RunningGame.input` como el teclado. Es una línea de datos: el gamepad ya sabe dibujar y retener el brazo de abajo (lo usa CULEBRA).

Sin etiqueta a propósito (Decisión mía): `TouchCross` solo dibuja la etiqueta de abajo si no está vacía (`components/touch-pad.tsx`, rama `pad.dirs.ArrowDown ? <span className="h-4 …">`); con "BAJAR" la columna de la cruceta crecería 16 px y cambiaría la disposición medida en vertical y en horizontal. La flecha ya dice lo que hace y la ficha lo explica.

**No cambia:** el teclado, el ratón y el escritorio (el gamepad no se ve con ratón), las reglas y las puntuaciones de BLOQUES, ni los otros tres juegos.

## Criterios afectados

- **M2.1** (los botones de cada juego son los que el juego lee): hoy ~, porque coincide con la tabla del spec 20 pero la tabla omite una tecla que el juego lee.
- **Spec 20**: la tabla de `TOUCH_PADS` (línea 110) y la nota de la línea 114 ("No usa `ArrowDown`") son incorrectas para BLOQUES. El criterio `[x]` "Los botones de cada juego son exactamente los de la tabla de `TOUCH_PADS`" sigue cumpliéndose con la tabla vieja; este spec cambia la fila de BLOQUES. El spec 20 no se toca.
- **Spec 12**, criterio `[x]` "`↓` mantenida acelera la caída sin sumar puntos": con puntero táctil no se puede cumplir.

## Vídeos

- `assets/jugar-360x800-tactil.webm` @ 0:01: cabina de BLOQUES a 360 × 800 táctil, brazo de abajo rayado (sin uso).
- `assets/ficha-360x800-tactil.webm` @ 0:03: la ficha anuncia "↓: bajar rápido" en CONTROLES.
- `assets/emu-jugar-vertical.mp4` @ 0:20: Chrome del emulador (411 × 914 CSS), partida en marcha con el brazo de abajo rayado.

## Riesgos

- Un toque en el brazo de abajo que el jugador quería en ← o → acelera la pieza. Los brazos miden lo mismo que hoy (≥ 48 px a 360) y CULEBRA ya usa los cuatro, así que el riesgo es el mismo que con teclado.
- Si el jugador mantiene `↓` cuando la pieza se fija, la siguiente también baja rápido mientras siga el dedo: es lo mismo que pasa con el teclado (`k.ArrowDown` se lee cada fotograma).

## Cómo aprobar

Abre `spec.md`, cambia `**Estado:** Borrador` por `**Estado:** Aprobado` y vuelve a ejecutar `/mobile-port`: lo promueve a `specs/NN-…` y lo implementa.
