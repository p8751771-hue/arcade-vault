# SPEC 22 — Mobile: el modal de fin no abre el teclado del móvil

> **Estado:** Implementado
> **Depende de:** SPEC 04 (paleta), SPEC 11 (guardar puntuación desde el modal de fin), SPEC 20 (gamepad táctil, `useCoarsePointer`, paso 11)
> **Fecha:** 2026-12-05
> **Objetivo:** Que, con puntero táctil, terminar una partida no abra el teclado virtual ni lo deje escribiendo en "TU NOMBRE" sin pedirlo; con ratón y teclado el foco automático sigue igual.

---

## Por qué existe este spec

Promovido desde `specs/mobile/fin-partida-teclado-tactil/`; la propuesta y los vídeos originales siguen allí.

La auditoría mobile del 2026-12-05 (`specs/mobile/auditoria.md`, alcance `culebra`, 3D) lo vio en el Chrome del emulador Android (Medium Phone API 37, `wm size 720x1600`, `wm density 280` → 411 × 914 CSS):

- El `<input>` "TU NOMBRE" del modal de fin lleva `autoFocus` (`components/play-screen.tsx:1391`, desde el spec 01, paso 10). En Android ese foco abre el teclado virtual.
- **Vertical:** el teclado empieza en y = 935 de 1600 px físicos y tapa 380 px CSS. JUGAR DE NUEVO y VOLVER AL VAULT quedan debajo.
- **Horizontal en ventana:** el teclado empieza en y = 263 de 720 px físicos y deja **70 px CSS** de página. No se ve ningún botón del modal. Sin teclado, el modal cabe y se desliza (spec 20, paso 11).
- Un dedo que sigue sobre la cruceta al acabar la partida escribe en el nombre. En la prueba quedó "MOB-TEST-USERH".
- En Playwright táctil (390 × 844, 844 × 390 y 914 × 307, 3D GENERAL) `document.activeElement` es ese `<input>` en cuanto aparece el modal.

Vídeos "antes" (las capturas originales eran imágenes y no se promueven; se grabaron de nuevo en vídeo en la auditoría del 2026-12-05): `specs/assets/22-mobile-fin-partida-teclado-tactil/` (`emu-bloques-jugar-fin-vertical.mp4` @ 0:36, teclado abierto en vertical; `emu-culebra-jugar-fin-horizontal.mp4` @ 0:16, teclado abierto en pantalla completa horizontal y una "W" escrita sin querer; `jugar-390x844-tactil.webm` @ 0:16 y `jugar-914x307-tactil.webm` @ 0:11, Playwright táctil con el foco en el campo al abrirse el modal).

## Alcance

**Dentro:**

- El `autoFocus` del campo "TU NOMBRE" del modal de fin en `components/play-screen.tsx`: solo sin puntero táctil (`autoFocus={!coarse}`, con el `coarse` que la cabina ya calcula con `useCoarsePointer()`).
- Vale para los cuatro juegos, porque el modal es el de la cabina común, en 2D y en 3D.

**Fuera de alcance:**

- El tamaño, la posición y el desplazamiento del modal (spec 20, paso 11), y el guardado, los estados y `av_player_name` (spec 11).
- Recolocar el modal cuando el jugador sí abre el teclado (lo resuelve el navegador al desplazar hasta el campo).
- Teclados físicos con puntero táctil (fuera de alcance en el spec 20).
- El escritorio: con ratón el campo sigue enfocándose solo.

## Plan de implementación

1. **Foco solo sin táctil.** En `components/play-screen.tsx`, el `<input>` "TU NOMBRE" pasa de `autoFocus` a `autoFocus={!coarse}`, con un comentario que cite este spec. Verificar con `npx tsc --noEmit` y Playwright: táctil a 390 × 844 y 914 × 307 (3D), y ratón a 390 × 844 y 1280 × 800 (2D y 3D).
2. **Documentación.** `.claude/rules/juegos.md`, apartado "Saving a score": una frase que diga que con puntero táctil el campo no se enfoca solo (para que no se abra el teclado virtual). Si cambia cómo se revisa en el emulador, una línea en `docs/pruebas-mobile-android.md` ("Qué revisar en cada tamaño": al acabar la partida no se abre el teclado).

## Criterios de aceptación

- [x] Con puntero táctil (Playwright `hasTouch` + `isMobile`) a 390 × 844, 844 × 390 y 914 × 307, en 2D y en 3D, al abrirse el modal de fin `document.activeElement` no es el `<input>` "TU NOMBRE".
- [x] En esos tamaños, tocar el campo lo enfoca, se puede escribir y GUARDAR PUNTUACIÓN se activa con un nombre (sin guardar nada, o solo como `USUARIO-TEST`).
- [x] Con ratón a 1280 × 800 y a 390 × 844 nada cambia: al abrirse el modal el foco está en "TU NOMBRE" y Enter envía el formulario, como antes.
- [ ] En el emulador (Medium Phone, vertical y horizontal), al terminar una partida de CULEBRA en 3D no aparece el teclado virtual y JUGAR DE NUEVO se ve o se alcanza desplazando el modal. **Pendiente de la revisión manual:** en esta sesión (modalidad 2D) se comprobó en el emulador con BLOQUES 2D en vertical y en horizontal en ventana: el teclado no se abre (`mInputShown=false`) y el modal se ve o se desliza hasta JUGAR DE NUEVO (`.mcp-evidencias/2026-12-05_06-11-34/spec22/emu-bloques-fin-vertical.mp4` @ 0:34, `emu-bloques-fin-horizontal.mp4` @ 0:20). CULEBRA en 3D queda para la revisión manual.
- [x] `npx tsc --noEmit` y `npm run build` (con `next dev` parado) terminan sin errores.

Verificado el 2026-12-05 (`.mcp-evidencias/2026-12-05_06-11-34/spec22/`): con puntero táctil a 390 × 844, 844 × 390 y 914 × 307, en 2D (BLOQUES) y en 3D (CULEBRA), `document.activeElement` es `BODY` al abrirse el modal; tocar el campo lo enfoca, se escribe `USUARIO-TEST` y GUARDAR PUNTUACIÓN se activa (sin guardar). Con ratón a 1280 × 800 y 390 × 844 (2D) y 1280 × 800 (3D) el foco está en el campo y Enter envía el formulario (inserción interceptada con `page.route`: no se guardó ninguna fila). `npx tsc --noEmit` y `npm run build` (con `next dev` parado) sin errores.

## Decisiones tomadas y descartadas

- **Sí:** quitar el foco automático solo con puntero táctil, con el `coarse` de JS que ya tiene la cabina. `autoFocus` es un atributo de React y no se puede condicionar con una variante de Tailwind. El spec 20 ya permite `useCoarsePointer` para lo que el CSS no resuelve. (Decisión mía.)
- **No:** mover el foco al título o al contenedor del modal en táctil. Un foco programático en un elemento que no es un campo no abre el teclado, pero añade un contorno o un `tabIndex` sin que ningún criterio lo pida. (Decisión mía.)
- **No:** `inputMode="none"` ni `readOnly` hasta tocar el campo. Esconden el teclado también cuando el jugador quiere escribir. (Decisión mía.)
- **No:** retrasar el `autoFocus` unos milisegundos para esquivar el dedo de la cruceta. Al final se abre igual el teclado y tapa el modal. (Decisión mía.)

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `coarse` vale `false` al hidratar y el campo se enfocaría en táctil. | El modal se monta al terminar la partida, mucho después de hidratar. Lo comprueba el primer criterio. |
| Un portátil táctil con ratón da `pointer: coarse` en algunos navegadores y pierde el foco automático. | Se acepta: basta con un clic en el campo. Es el mismo criterio que usa el gamepad del spec 20. |

## Preguntas abiertas

- Ninguna que bloquee.

## Verificación

- Playwright (`playwright-core` del caché de npx con `/usr/bin/google-chrome` headless, `--use-angle=swiftshader --enable-unsafe-swiftshader` para el 3D), contexto táctil (`hasTouch`, `isMobile`, `deviceScaleFactor: 2`) y los dos de ratón. Se termina la partida y se lee `document.activeElement` al abrirse el modal. Evidencias en `.mcp-evidencias/<AAAA-MM-DD_HH-MM-SS>/`.
- Revisión manual en el emulador siguiendo `docs/pruebas-mobile-android.md` (`adb reverse tcp:3000 tcp:3000`, vertical y horizontal), obligatoria por `CLAUDE.md`.
