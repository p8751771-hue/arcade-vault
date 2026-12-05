# SPEC 21 — Mobile: bajada rápida de BLOQUES en el gamepad táctil

> **Estado:** Implementado
> **Depende de:** SPEC 04 (paleta), SPEC 12 (BLOQUES), SPEC 20 (gamepad táctil, `TOUCH_PADS`)
> **Fecha:** 2026-12-05
> **Objetivo:** Que en BLOQUES el brazo de abajo de la cruceta táctil, mantenido, haga la bajada rápida igual que `↓` en el teclado.

---

## Por qué existe este spec

Promovido desde `specs/mobile/bloques-gamepad-sin-bajar/`; la propuesta y los vídeos originales siguen allí.

La auditoría mobile del 2026-12-05 (`specs/mobile/auditoria.md`, alcance `bloques`, 2D) encontró que el gamepad de BLOQUES no ofrece una tecla que el juego lee:

- `lib/arcade/bloques.ts:339` acelera la caída ×12 con `ArrowDown` mantenida (`SOFT_DROP_SPEED`, línea 86), como pide el spec 12 (tabla de controles, línea 184, y criterio de la línea 224). La ficha `/juegos/bloques` lo anuncia: "↓: bajar rápido".
- `TOUCH_PADS.bloques` (`lib/arcade/index.ts:36-43`) solo declara `ArrowLeft` / `ArrowRight`, porque la tabla del spec 20 (línea 110) se escribió con la nota "No usa `ArrowDown`" (línea 114), que no es cierta.
- Medido en Playwright táctil a 360 × 800, 390 × 844, 844 × 390, 914 × 307 y 1280 × 800: los botones del gamepad son "Izquierda: MOVER", "Derecha: MOVER", "A: ROTAR", "B: ROTAR IZQ" y "X: CAER"; el brazo de abajo se dibuja rayado y no hace nada. Lo mismo en el Chrome del emulador Android (411 × 914 CSS).

Vídeos "antes": `specs/assets/21-mobile-bloques-gamepad-sin-bajar/` (`jugar-360x800-tactil.webm` @ 0:01, `ficha-360x800-tactil.webm` @ 0:03, `emu-jugar-vertical.mp4` @ 0:20).

## Alcance

**Dentro:**

- `ArrowDown: ""` en `TOUCH_PADS.bloques.dirs` (`lib/arcade/index.ts`).
- La nota de la integración de juegos que repite la tabla, si la repite (`.claude/skills/add-game/guia-integracion.md` o `.claude/rules/juegos.md`), para que no vuelva a copiarse el error.

**Fuera de alcance:**

- Cambiar el spec 20 (se queda como está; este spec corrige su fila de BLOQUES).
- Etiqueta "BAJAR" bajo la cruceta (cambiaría la altura del gamepad; ver Decisiones).
- Las reglas de BLOQUES, el teclado, el escritorio y los otros tres juegos.
- Cualquier otro control que falte en otros juegos (se audita aparte con `/mobile-port <id>`).

## Modelo de datos

No hay datos nuevos. Solo cambia una constante:

```ts
// lib/arcade/index.ts
bloques: {
  dirs: { ArrowLeft: "MOVER", ArrowRight: "MOVER", ArrowDown: "" },
  actions: [
    { code: "ArrowUp", label: "ROTAR" },
    { code: "KeyA", label: "ROTAR IZQ" },
    { code: "Space", label: "CAER" },
  ],
},
```

| Juego   | Cruceta (hueco → etiqueta)               | Acciones (tecla → etiqueta)                       |
| ------- | ---------------------------------------- | ------------------------------------------------- |
| BLOQUES | ← MOVER · → MOVER · ↓ (sin etiqueta)     | ArrowUp → ROTAR · KeyA → ROTAR IZQ · Space → CAER |

## Comportamiento

- Mantener el brazo de abajo pulsa `ArrowDown` con `RunningGame.input("ArrowDown", true)`; levantar el dedo, `pointercancel`, pausa, fin de partida, `blur` o pestaña oculta lo sueltan (lo que ya hace `useTouchKeys`).
- Mientras está pulsado, la pieza cae ×12 y no suma puntos (spec 12). Arrastrar fuera no lo suelta.
- El brazo deja de dibujarse rayado; su `aria-label` es "Abajo".

## Plan de implementación

1. **Declaración.** Añadir `ArrowDown: ""` a `TOUCH_PADS.bloques` y actualizar el comentario de la entrada si hace falta. Verificar con `npx tsc --noEmit` y Playwright táctil a 360 × 800: el botón "Abajo" existe y mide ≥ 48 × 48; mantenerlo 700 ms hace bajar la pieza varias filas sin cambiar la puntuación del HUD.
2. **Documentación.** Si `.claude/skills/add-game/guia-integracion.md` o `.claude/rules/juegos.md` repiten la tabla de `TOUCH_PADS` con BLOQUES sin `↓`, corregirla. Añadir a "Qué revisar en cada tamaño" de `docs/pruebas-mobile-android.md` que BLOQUES baja rápido con ↓ mantenida.
3. **Verificación.** Criterios de abajo con `playwright-core` y `/usr/bin/google-chrome` (táctil y ratón), vídeos en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`. Después, preguntar a la persona si quiere revisarlo en el emulador (obligatorio por `CLAUDE.md`).

## Criterios de aceptación

- [x] Con puntero táctil a 360 × 800 y a 844 × 390, la cabina de BLOQUES tiene un botón "Abajo" visible, sin rayado, de al menos 48 × 48 px.
- [x] Mantener "Abajo" 700 ms a 360 × 800 baja la pieza al menos 5 filas más que sin pulsar en el mismo tiempo, y la puntuación no cambia.
- [x] Levantar el dedo, `touchCancel` o `blur` sueltan "Abajo" (no queda pulsado).
- [x] Los botones del gamepad de BLOQUES son exactamente: Izquierda, Derecha, Abajo, A: ROTAR, B: ROTAR IZQ, X: CAER.
- [x] La altura de la cruceta y la posición de PAUSA / PANTALLA no cambian a 360 × 800, 844 × 390 y 914 × 307 (diferencia 0 px con la medida de la auditoría: PAUSA en y = 731 a 360 × 800, cruceta izquierda en y = 165,5 a 914 × 307).
- [x] Con ratón a 1280 × 800 y a 390 × 844 nada cambia: no hay gamepad, y ↓ del teclado sigue bajando rápido.
- [x] Los otros tres juegos tienen los mismos botones que antes.
- [x] `npx tsc --noEmit` pasa.

Verificado el 2026-12-05 (`.mcp-evidencias/2026-12-05_06-11-34/spec21/`): botón "Abajo" de 50,6 × 49,7 px a 360 × 800 y 49,9 × 49 a 844 × 390 y 914 × 307; mantenerlo 700 ms baja la pieza 11 filas (1 sin pulsar) y la puntuación sigue en 0; PAUSA en y = 731 a 360 × 800 y la cruceta en y = 165,5 a 914 × 307, como antes; con ratón no hay gamepad y ↓ baja 11 filas; en el emulador, mantener ▼ 0,9 s lleva la pieza al fondo (`emu-bloques-bajada-vertical.mp4`).

## Decisiones

- **Sin etiqueta.** `TouchCross` solo dibuja la etiqueta de abajo si no está vacía, y esa etiqueta ocupa una fila de 16 px (`h-4`) bajo la cruceta. Con `""` el gamepad mide lo mismo que hoy; la flecha se entiende sola y la ficha explica "↓: bajar rápido". (Decisión mía.)
- **No se toca el spec 20.** Los specs implementados no se reescriben; este spec deja escrita la corrección de su tabla.

## Riesgos

- Toques que caen en el brazo de abajo sin querer aceleran la pieza: mismo tamaño de brazo que CULEBRA, que ya usa los cuatro.

## Preguntas abiertas

- Ninguna.

## Verificación

- Playwright táctil (`hasTouch`, `isMobile`) a 360 × 800, 390 × 844, 844 × 390 y 914 × 307, y con ratón a 390 × 844 y 1280 × 800; varios dedos y `touchCancel` con CDP `Input.dispatchTouchEvent`. Evidencias en vídeo en `.mcp-evidencias/`.
- Revisión en el emulador siguiendo `docs/pruebas-mobile-android.md`: abrir `/juegos/bloques/jugar`, mantener el brazo de abajo con `adb shell input swipe x y x y 800` y ver la pieza bajar rápido en vertical y en horizontal.
