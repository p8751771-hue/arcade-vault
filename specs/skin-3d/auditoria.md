# Skin 3D inmersiva: estado por juego

> Última auditoría: 2026-12-01 (skin-designer-3d) · Base: Implementado en la rama `spec-16-skin-3d-base` (`specs/16-skin-3d-base.md`, aún sin PR ni merge a `main`)

## Resumen

| Juego | Carpeta | Propuesta | Spec vivo | Opción 3D (A) | Marca (B) | Calidad (C) | Siguiente paso |
| ----- | ------- | --------- | --------- | ------------- | --------- | ----------- | -------------- |
| (base) | `specs/skin-3d/base/` | Promovida (spec único) | `specs/16-skin-3d-base.md` (Implementado, 2 criterios sin cumplir) | mecanismo listo | kit en la paleta | ✔ | Revisar la rama `spec-16-skin-3d-base`, abrir su PR y decidir las dos preguntas abiertas |
| CULEBRA (`culebra`) | `specs/skin-3d/culebra/` | Sin elegir (recomienda A, coste M): recinto amurallado | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar A o B (primero en implementarse) |
| BLOQUES (`bloques`) | `specs/skin-3d/bloques/` | Sin elegir (recomienda A, coste M): torre en una plaza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar tras ajustar el spec al kit real (4 extensiones pedidas) |
| ASTEROIDES (`asteroides`) | `specs/skin-3d/asteroides/` | Sin elegir (recomienda A, coste L): campo espacial con radar | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar (pide `rig.shift`, que el kit no tiene) |
| LADRILLOS (`ladrillos`) | `specs/skin-3d/ladrillos/` | Sin elegir (recomienda A, coste M): patio de una fortaleza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar A o B |

El spec base está implementado: three.js 0.187.0 con `import()`, contrato de vista en el motor, botones y teclas V / C, `av_view` / `av_camera`, fallback, kit low-poly (`lib/arcade/3d/kit/`), monumento del ranking y escena de prueba (`?skin3d=prueba`, fuera de producción). Ningún juego tiene todavía escena 3D, así que A1 sale ✘ en todos y casi todo lo demás ~ ("el mecanismo cumple con la escena de prueba; falta la escena del juego"). La cuenta "(N ~)" son los criterios parciales.

## ASTEROIDES (`asteroides`)

Propuesta: `specs/skin-3d/asteroides/` (spec-a y spec-b en Borrador, sin elegir). Campo espacial con plano de vuelo a 48, franja de envoltura y radar de 8 sectores (recomienda A, coste L).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `asteroides` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V (`components/play-screen.tsx` l. 354 y 498), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/asteroides.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera y libre (`lib/arcade/3d/kit/cameras.ts`), tecla C, general que encuadra el campo en ventana y pantalla completa, indicadores en el borde: verificado con la escena de prueba. Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán, pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 57 (rama `asteroides`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit`, `npx eslint` y `next build` limpios el 2026-12-01 en la rama `spec-16-skin-3d-base`. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx` y `use-view-3d.ts` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador: se juega, puntúa, pausa y no da errores con `av_view = 3d` guardado y sin escena (capturas `5*-asteroides-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina y kit verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`); falta la escena del juego. |

## BLOQUES (`bloques`)

Propuesta: `specs/skin-3d/bloques/` (spec-a y spec-b en Borrador, sin elegir). El pozo como torre low-poly en una plaza; PLANO en el HUD como ayuda principal (recomienda A, coste M).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `bloques` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V (`components/play-screen.tsx` l. 354 y 498), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/bloques.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera y libre (`lib/arcade/3d/kit/cameras.ts`), tecla C, general que encuadra el campo en ventana y pantalla completa, indicadores en el borde: verificado con la escena de prueba. Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán, pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 98 (rama `bloques`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit`, `npx eslint` y `next build` limpios el 2026-12-01 en la rama `spec-16-skin-3d-base`. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx` y `use-view-3d.ts` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador: se juega, puntúa, pausa y no da errores con `av_view = 3d` guardado y sin escena (capturas `5*-bloques-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina y kit verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`); falta la escena del juego. |

## LADRILLOS (`ladrillos`)

Propuesta: `specs/skin-3d/ladrillos/` (spec-a y spec-b en Borrador, sin elegir). Patio de una fortaleza; la pala sigue al puntero con `unproject` (recomienda A, coste M).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `ladrillos` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V (`components/play-screen.tsx` l. 354 y 498), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/ladrillos.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera y libre (`lib/arcade/3d/kit/cameras.ts`), tecla C, general que encuadra el campo en ventana y pantalla completa, indicadores en el borde: verificado con la escena de prueba. Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán, pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. En 3D el ratón sigue moviendo la pala por `unproject` y la libre gira con el botón derecho (verificado). |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 123 (rama `ladrillos`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit`, `npx eslint` y `next build` limpios el 2026-12-01 en la rama `spec-16-skin-3d-base`. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx` y `use-view-3d.ts` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador: se juega, puntúa, pausa y no da errores con `av_view = 3d` guardado y sin escena (capturas `5*-ladrillos-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina y kit verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`); falta la escena del juego. |

## CULEBRA (`culebra`)

Propuesta: `specs/skin-3d/culebra/` (spec-a y spec-b en Borrador, sin elegir). Recinto amurallado; teclas absolutas con rosa de teclas en el HUD (recomienda A, coste M). El más sencillo: primero en pasar a 3D.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `culebra` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V (`components/play-screen.tsx` l. 354 y 498), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/culebra.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera y libre (`lib/arcade/3d/kit/cameras.ts`), tecla C, general que encuadra el campo en ventana y pantalla completa, indicadores en el borde: verificado con la escena de prueba. Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán, pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 134 (rama `culebra`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit`, `npx eslint` y `next build` limpios el 2026-12-01 en la rama `spec-16-skin-3d-base`. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx` y `use-view-3d.ts` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador: se juega, puntúa, pausa y no da errores con `av_view = 3d` guardado y sin escena (capturas `5*-culebra-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina y kit verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`); falta la escena del juego. |

## Pendientes

0. **Validación con Playwright (2026-12-01, escena `?skin3d=prueba` en ASTEROIDES):** V y las 4 cámaras funcionan sin cambiar puntuación, vidas ni nivel; vuelta a 2D correcta; pausa en 3D correcta; ~30 fps con WebGL por software (SwiftShader), así que los 60 fps siguen sin medirse en GPU real; paleta 4,31 % fuera en GENERAL (tope 3 %, por la rejilla exterior); **el imán se activa con un clic en GENERAL / TERCERA / PRIMERA** (impedimento). Propuesta nueva: `specs/skin-3d/herramientas/` (menú radial con tecla configurable, modo libre con WASD, Shift, Espacio y C con el juego en pausa, imán apagado por defecto en 3D). Capturas en `.mcp-evidencias/validacion-3d/`.

1. Revisar la rama `spec-16-skin-3d-base` (10 commits sobre `main`) y abrir su PR. Hasta que esté en `main`, la rama de cada juego sale de ella.
2. Decidir los dos criterios del spec 16 que no se cumplen o no se han podido medir:
   - Paleta ≤ 3 %: la rejilla del suelo exterior (2 400 × 2 400, cada 48) da un 5–7 % de antialias con DPR 1 (1,4–3,6 % con DPR 2). Recomendación: un cambio del spec que limite la rejilla a 600 unidades alrededor del campo o que cuente aparte el antialias de la rejilla.
   - 60 fps: medir la escena de prueba en un portátil con GPU (`/juegos/asteroides/jugar?skin3d=prueba`, V y C).
3. Ajustar los specs de juego (Borrador) a las firmas reales del kit antes de aprobarlos: `createEdgeKit()` en vez de `createEdges`, `createRankingBoard(ctx, anchor, edges, renderer)` con `anchor` en coordenadas lógicas, `createHud(font, field)` + `setPainter`, `rig.update(realDt, target, frozen)`. Y añadir al spec base (cambio posterior, no hecho) las extensiones que piden:
   - ASTEROIDES: `rig.shift(dx, dy)` para mover la cámara sin transición al envolver.
   - BLOQUES: `CameraRigOptions.pose` (`fovDeg`, `shiftX` / `setViewOffset`), `CameraRigOptions.libre.target`, `createStage(field, { fieldFloor, lowWall, center })` y `anchor` del monumento en unidades de escena; umbral del material por caras 0,34.
   - CULEBRA: `pitchDeg` y `ahead` opcionales en la primera persona; opción `hollow` en `createOffscreenMarkers` (solo B).
   - LADRILLOS: `rig.unproject` que acepte puntos fuera del campo.
4. Elegir y aprobar una variante de `specs/skin-3d/culebra/` (primer juego); `/skin-3d` la promueve e implementa.
5. Lo mismo con bloques, ladrillos y asteroides.
6. Decidir la equidad del ranking 2D/3D (recomendación del spec 16: columna `view` en `scores`); mientras tanto se comparte ranking y el esquema no cambia.
7. Cuando se añada PASILLOS (`specs/15-juego-pasillos.md`, Borrador) a `ARCADE_GAMES`, escribir su spec 3D.
