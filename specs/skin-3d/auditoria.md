# Skin 3D inmersiva: estado por juego

> Última auditoría: 2026-12-02 (skin-designer-3d) · Base: Implementado y en `main` (`specs/16-skin-3d-base.md`, PR #25) · Herramientas: Implementado en la rama `spec-17-skin-3d-herramientas` (`specs/17-skin-3d-herramientas.md`, sin PR)

## Resumen

| Juego | Carpeta | Propuesta | Spec vivo | Opción 3D (A) | Marca (B) | Calidad (C) | Siguiente paso |
| ----- | ------- | --------- | --------- | ------------- | --------- | ----------- | -------------- |
| (base) | `specs/skin-3d/base/` | Promovida (spec único) | `specs/16-skin-3d-base.md` (Implementado, en `main`) | mecanismo listo | kit en la paleta | ✔ | Nada |
| (herramientas) | `specs/skin-3d/herramientas/` | Promovida (spec único) | `specs/17-skin-3d-herramientas.md` (Implementado, 11/11 criterios) | menú radial, modo libre, imán apagado en 3D | menú en la paleta, contraste 7,67:1 | ✔ | Revisar la rama `spec-17-skin-3d-herramientas` y abrir su PR |
| CULEBRA (`culebra`) | `specs/skin-3d/culebra/` | Sin elegir (recomienda A, coste M): recinto amurallado | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar A o B (primero en implementarse) |
| BLOQUES (`bloques`) | `specs/skin-3d/bloques/` | Sin elegir (recomienda A, coste M): torre en una plaza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar (pide 4 extensiones del kit) |
| ASTEROIDES (`asteroides`) | `specs/skin-3d/asteroides/` | Sin elegir (recomienda A, coste L): campo espacial con radar | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar (pide `rig.shift`) |
| LADRILLOS (`ladrillos`) | `specs/skin-3d/ladrillos/` | Sin elegir (recomienda A, coste M): patio de una fortaleza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar A o B |

Base (spec 16) en `main` y herramientas (spec 17) implementadas en su rama: three.js 0.187.0 con `import()`, contrato de vista en el motor, botón y tecla V, botón "MENÚ 3D" y **menú radial** (Q, configurable con `av_radial_key`), **modo libre** (cámara `vuelo`: W A S D, Shift, Espacio, C, partida en pausa), **imán apagado en 3D** hasta encenderlo en el menú, `av_view` / `av_camera`, fallback, kit low-poly y escena de prueba (`?skin3d=prueba`). Ningún juego tiene todavía escena 3D, así que A1 sale ✘ en todos y casi todo lo demás ~ ("el mecanismo cumple con la escena de prueba; falta la escena del juego"). La cuenta "(N ~)" son los criterios parciales. Los 8 specs de juego (Borrador) tienen desde hoy un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)".

## ASTEROIDES (`asteroides`)

Propuesta: `specs/skin-3d/asteroides/` (spec-a y spec-b en Borrador, sin elegir). Campo espacial con plano de vuelo a 48, franja de envoltura y radar de 8 sectores (recomienda A, coste L).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `asteroides` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V, y el sector VISTA 2D del menú radial (`components/play-screen.tsx`), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/asteroides.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera, libre y `vuelo` (`lib/arcade/3d/kit/cameras.ts`); desde el spec 17 se eligen en el menú radial (C ya no cicla) y el modo libre vuela con la partida en pausa; general que encuadra el campo, indicadores en el borde: verificado con la escena de prueba. La órbita `libre` no tiene sector en el menú (pregunta abierta del spec 17). Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán (apagado en 3D hasta el sector IMÁN, spec 17), menú radial en pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 57 (rama `asteroides`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-17-skin-3d-herramientas` (`next build` del 2026-12-01, spec 16). |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador del 2026-12-02 (spec 17): se juega, puntúa, pausa, Q y C no hacen nada en 2D, sin errores (`.mcp-evidencias/spec17/10-asteroides-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina, kit, menú radial y modo libre verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`, `.mcp-evidencias/spec17/`); falta la escena del juego. |

## BLOQUES (`bloques`)

Propuesta: `specs/skin-3d/bloques/` (spec-a y spec-b en Borrador, sin elegir). El pozo como torre low-poly en una plaza; PLANO en el HUD como ayuda principal (recomienda A, coste M).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `bloques` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V, y el sector VISTA 2D del menú radial (`components/play-screen.tsx`), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/bloques.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera, libre y `vuelo` (`lib/arcade/3d/kit/cameras.ts`); desde el spec 17 se eligen en el menú radial (C ya no cicla) y el modo libre vuela con la partida en pausa; general que encuadra el campo, indicadores en el borde: verificado con la escena de prueba. La órbita `libre` no tiene sector en el menú (pregunta abierta del spec 17). Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán (apagado en 3D hasta el sector IMÁN, spec 17), menú radial en pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 98 (rama `bloques`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-17-skin-3d-herramientas` (`next build` del 2026-12-01, spec 16). |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador del 2026-12-02 (spec 17): se juega, puntúa, pausa, Q y C no hacen nada en 2D, sin errores (`.mcp-evidencias/spec17/10-bloques-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina, kit, menú radial y modo libre verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`, `.mcp-evidencias/spec17/`); falta la escena del juego. |

## LADRILLOS (`ladrillos`)

Propuesta: `specs/skin-3d/ladrillos/` (spec-a y spec-b en Borrador, sin elegir). Patio de una fortaleza; la pala sigue al puntero con `unproject` (recomienda A, coste M).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `ladrillos` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V, y el sector VISTA 2D del menú radial (`components/play-screen.tsx`), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/ladrillos.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera, libre y `vuelo` (`lib/arcade/3d/kit/cameras.ts`); desde el spec 17 se eligen en el menú radial (C ya no cicla) y el modo libre vuela con la partida en pausa; general que encuadra el campo, indicadores en el borde: verificado con la escena de prueba. La órbita `libre` no tiene sector en el menú (pregunta abierta del spec 17). Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán (apagado en 3D hasta el sector IMÁN, spec 17), menú radial en pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. En 3D el ratón sigue moviendo la pala por `unproject` y la libre gira con el botón derecho (verificado). |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 123 (rama `ladrillos`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-17-skin-3d-herramientas` (`next build` del 2026-12-01, spec 16). |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador del 2026-12-02 (spec 17): se juega, puntúa, pausa, Q y C no hacen nada en 2D, sin errores (`.mcp-evidencias/spec17/10-ladrillos-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina, kit, menú radial y modo libre verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`, `.mcp-evidencias/spec17/`); falta la escena del juego. |

## CULEBRA (`culebra`)

Propuesta: `specs/skin-3d/culebra/` (spec-a y spec-b en Borrador, sin elegir). Recinto amurallado; teclas absolutas con rosa de teclas en el HUD (recomienda A, coste M). El más sencillo: primero en pasar a 3D.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` existe (`lib/arcade/index.ts` l. 29) pero está vacío: `culebra` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | La cabina tiene "VISTA 3D" con `aria-pressed` y tecla V, y el sector VISTA 2D del menú radial (`components/play-screen.tsx`), verificado con `?skin3d=prueba`; sin entrada en el registro el botón no aparece para este juego. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` con `try/catch` (`lib/view-preference.ts` l. 6–41), verificado al recargar y con `localStorage` bloqueado; falta la escena del juego. |
| A4 Fallback sin WebGL | ~ | Import fallido, fábrica que lanza o `webglcontextlost` → 2D sin reiniciar y "3D NO DISPONIBLE" (`components/use-view-3d.ts` l. 136–176), verificado con `--disable-webgl` y `loseContext()`; falta la escena del juego. |
| A5 Carga diferida | ~ | Solo `import()` (`lib/arcade/index.ts` l. 35); chunk 3D de 156,4 kB gzip, fuera del chunk de la cabina (medido con `next build`); falta la escena del juego. |
| A6 Misma partida | ~ | Con vista, el motor llama a `update` igual y solo cambia `draw` por `view.render` (`lib/arcade/engine.ts` l. 366); cambiar de vista o cámara no tocó el HUD en la prueba. Falta `snapshot()` en `lib/arcade/culebra.ts`. |
| A7 Cámaras | ~ | Rig con general, tercera, primera, libre y `vuelo` (`lib/arcade/3d/kit/cameras.ts`); desde el spec 17 se eligen en el menú radial (C ya no cicla) y el modo libre vuela con la partida en pausa; general que encuadra el campo, indicadores en el borde: verificado con la escena de prueba. La órbita `libre` no tiene sector en el menú (pregunta abierta del spec 17). Faltan las cámaras y ayudas propias del juego. |
| A8 Ranking en el mundo | ~ | Monumento con el top real sin caché ni reintento (`lib/scores-client.ts` l. 24), "NO SE PUDO CARGAR" y fila destacada tras guardar con `USUARIO-TEST`, verificado con la prueba en CULEBRA. Falta el sitio del monumento en el escenario del juego. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán (apagado en 3D hasta el sector IMÁN, spec 17), menú radial en pantalla completa y liberación (`disposeAll` + `forceContextLoss`, `lib/arcade/3d/kit/dispose.ts` l. 30) verificados con la prueba: 1 canvas 3D vivo y +0,6 MB de heap tras 10 cambios de vista, 20 de cámara y 5 recargas. |
| A10 Rendimiento | ~ | `devicePixelRatio` ≤ 2 (`renderer.ts` l. 7) y rebajas bajo 30 fps (`perf.ts` l. 7); los 60 fps no se han podido medir (solo WebGL por software, 24–27 fps). |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D` (`palette.ts` l. 3); en la prueba el 5–7 % de los píxeles con DPR 1 son antialias de la rejilla del suelo (tope 3 %). Sin escena del juego. |
| B2 Sin neón | ~ | Material por caras cuantizado en el shader, sin luces, `emissive`, niebla ni bloom (`facet-material.ts`). Sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos del juego todavía (los define su spec). |
| B4 HUD | ~ | Capa de HUD con `drawPlatedText` (Press Start 2P negro sobre placa `#6e8677`, `hud.ts`); falta el HUD del juego en 3D. |
| B5 Capa de televisor | ~ | La viñeta y las scanlines de la cabina quedan encima del canvas 3D (capturas de la prueba); sin escena del juego. |
| B6 Movimiento reducido | ~ | Cámara inicial general y transiciones instantáneas (`use-view-3d.ts` l. 75, `cameras.ts` l. 306), verificado; faltan las animaciones del juego. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 134 (rama `culebra`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-17-skin-3d-herramientas` (`next build` del 2026-12-01, spec 16). |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador del 2026-12-02 (spec 17): se juega, puntúa, pausa, Q y C no hacen nada en 2D, sin errores (`.mcp-evidencias/spec17/10-culebra-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina, kit, menú radial y modo libre verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`, `.mcp-evidencias/spec17/`); falta la escena del juego. |

## Pendientes

1. Revisar la rama `spec-17-skin-3d-herramientas` (sale de `main` con el spec 16 ya mergeado) y abrir su PR.
2. Decidir qué pasa con la cámara **LIBRE en órbita** del spec 16, que ya no se puede elegir (C no cicla y el menú no tiene sector). Recomendación: sustituirla por el modo libre en todos los juegos (quitarla de `scene.cameras`) en un spec pequeño.
3. Medir los 60 fps en un portátil con GPU (`/juegos/asteroides/jugar?skin3d=prueba`); en headless solo hay WebGL por software.
4. Elegir y aprobar una variante de `specs/skin-3d/culebra/` (primer juego, el más sencillo); `/skin-3d` la promueve e implementa. Sus specs ya leen las firmas reales del kit y el spec 17 (apartado "Ajuste al kit real").
5. Lo mismo con bloques, ladrillos y asteroides (por este orden de dificultad). Extensiones del kit que piden y aún no existen: `rig.shift` (asteroides); `CameraRigOptions.pose`, `libre.target`, opciones de `createStage` y umbral 0,34 (bloques); `pitchDeg` / `ahead` en primera y `hollow` en los indicadores (culebra, B); `unproject` fuera del campo (ladrillos).
6. Decidir la equidad del ranking 2D/3D (recomendación del spec 16: columna `view` en `scores`); mientras tanto se comparte ranking y el esquema no cambia.
7. Cuando se añada PASILLOS (`specs/15-juego-pasillos.md`, Borrador) a `ARCADE_GAMES`, escribir su spec 3D.
