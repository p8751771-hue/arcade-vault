# Skin 3D inmersiva: estado por juego

> Última auditoría: 2026-12-07 (skin-designer-3d, alcance: `cruce`) · Base: Implementado y en `main` (`specs/16-skin-3d-base.md`, PR #25) · Herramientas: Implementado y en `main` (`specs/17-skin-3d-herramientas.md`, PR #26) · CULEBRA: Implementado y en `main` (`specs/18-skin-3d-culebra.md`, PR #27) · Modalidades: `specs/19-modalidades-y-categorias.md` en `main` (un ranking por modalidad; órbita LIBRE retirada)
>
> La auditoría del 2026-12-07 solo revisó CRUCE (rama `spec-23-juego-cruce`, sin mergear); las secciones de ASTEROIDES, BLOQUES, LADRILLOS y CULEBRA son las del 2026-12-02 y no se han vuelto a comprobar.

## Resumen

| Juego | Carpeta | Propuesta | Spec vivo | Opción 3D (A) | Marca (B) | Calidad (C) | Siguiente paso |
| ----- | ------- | --------- | --------- | ------------- | --------- | ----------- | -------------- |
| (base) | `specs/skin-3d/base/` | Promovida (spec único) | `specs/16-skin-3d-base.md` (Implementado, en `main`) | mecanismo listo | kit en la paleta | ✔ | Nada |
| (herramientas) | `specs/skin-3d/herramientas/` | Promovida (spec único) | `specs/17-skin-3d-herramientas.md` (Implementado, en `main`) | menú radial, modo libre, imán apagado en 3D | menú en la paleta, contraste 7,67:1 | ✔ | Nada |
| CULEBRA (`culebra`) | `specs/skin-3d/culebra/` | Promovida (variante B) | `specs/18-skin-3d-culebra.md` (Implementado, 28/34 criterios, en `main` por el PR #27) | ✔ 9/10 (1 ~) | ✔ 6/8 (2 ~) | ✔ 4/4 | Medir fps con GPU |
| BLOQUES (`bloques`) | `specs/skin-3d/bloques/` | Sin elegir (recomienda A, coste M): torre en una plaza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar (pide 4 extensiones del kit) |
| ASTEROIDES (`asteroides`) | `specs/skin-3d/asteroides/` | Sin elegir (recomienda A, coste L): campo espacial con radar | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar (pide `rig.shift`) |
| LADRILLOS (`ladrillos`) | `specs/skin-3d/ladrillos/` | Sin elegir (recomienda A, coste M): patio de una fortaleza | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ~ 3/4 | Aprobar A o B |
| CRUCE (`cruce`) | `specs/skin-3d/cruce/` (nueva, 2026-12-07) | Sin elegir (recomienda A, coste M): cruce con muro de refugios, río y carretera; radar de carriles | — | ✘ 0/10 (9 ~) | ~ 1/8 (5 ~) | ✔ 3/4 (1 ~) | Aprobar A o B (pide una migración de datos: 3 filas en `game_modes`) |

Base (spec 16) y herramientas (spec 17) en `main`: three.js 0.187.0 con `import()`, contrato de vista en el motor, botón y tecla V, botón "MENÚ 3D" y **menú radial** (Q, configurable con `av_radial_key`), **modo libre** (cámara `vuelo`: W A S D, Shift, Espacio, C, partida en pausa), **imán apagado en 3D** hasta encenderlo en el menú, `av_view` / `av_camera`, fallback, kit low-poly y escena de prueba (`?skin3d=prueba`). CULEBRA tiene la primera escena de juego (spec 18, variante B, en la rama `spec-18-skin-3d-culebra`). Los otros tres juegos no tienen escena, así que A1 sale ✘ en ellos y casi todo lo demás ~ ("el mecanismo cumple con la escena de prueba; falta la escena del juego"). La cuenta "(N ~)" son los criterios parciales. Los 8 specs de juego (Borrador) tienen desde hoy un apartado "Ajuste al kit real (SPEC 16) y a las herramientas 3D (SPEC 17)".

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
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-18-skin-3d-culebra`, con `next build` sin errores. |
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
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-18-skin-3d-culebra`, con `next build` sin errores. |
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
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint` limpios el 2026-12-02 en la rama `spec-18-skin-3d-culebra`, con `next build` sin errores. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i` de los cuatro ids en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Regresión en navegador del 2026-12-02 (spec 17): se juega, puntúa, pausa, Q y C no hacen nada en 2D, sin errores (`.mcp-evidencias/spec17/10-ladrillos-2d.png`). |
| C4 Verificación en navegador | ~ | Cabina, kit, menú radial y modo libre verificados con `?skin3d=prueba` (`.mcp-evidencias/2026-12-01_22-24-19/`, `.mcp-evidencias/spec17/`); falta la escena del juego. |

## CULEBRA (`culebra`)

Spec vivo: `specs/18-skin-3d-culebra.md` (variante B, inmersión completa), **Implementado** en la rama `spec-18-skin-3d-culebra` (sale de `main`, sin PR). Recinto amurallado con torres, almenas, plaza y árboles; teclas absolutas con rosa de teclas; eventos deducidos del snapshot. Evidencias en `.mcp-evidencias/spec18/`.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✔ | `culebra: () => import("./3d/culebra")…` en `ARCADE_SKINS_3D` (`lib/arcade/index.ts`); escena en `lib/arcade/3d/culebra.ts` + `culebra-modelos.ts`, `culebra-rosa.ts`, `culebra-eventos.ts`. |
| A2 Cambio de vista (botón y tecla) | ✔ | VISTA 3D / V y MENÚ 3D en `/juegos/culebra/jugar`; verificado en el navegador (`contextos.js`). |
| A3 Elección recordada | ✔ | `av_view` y `av_camera` al recargar (las capturas cargan la cámara recordada). |
| A4 Fallback sin WebGL | ✔ | Chrome con `--disable-webgl`: "3D NO DISPONIBLE" y la partida en 2D (`14-sin-webgl.png`). |
| A5 Carga diferida | ✔ | En 2D no se pide three ni la escena; tras V, sí. Chunk propio 8,1 kB gzip (`next build`). |
| A6 Misma partida | ✔ | `snapshot()` de getters (`lib/arcade/culebra.ts`); 40 partidas con semilla fija iguales antes y después; cambiar de vista en marcha no pausa ni cambia el estado. |
| A7 Cámaras | ~ | GENERAL, TERCERA y PRIMERA por el menú radial y vuelo en modo libre; general con las cuatro esquinas en ventana y pantalla completa; rosa e indicadores (con hueco) verificados. La órbita LIBRE sigue sin sector (pregunta abierta del spec 17); el deslizamiento del ojo en primera persona no se midió. |
| A8 Ranking en el mundo | ✔ | Monumento al norte con pose propia; fila `USUARIO-TEST` invertida tras guardar (Supabase simulado con `page.route`) y "NO SE PUDO CARGAR" con Supabase bloqueado (`07-fin-guardado.png`, `02-recinto.png`). |
| A9 Ciclo de vida | ✔ | P, H, imán (tras el sector IMÁN), F y "JUGAR DE NUEVO"; 1 contexto WebGL vivo tras 11 cambios de vista, 20 de cámara y 5 reinicios. |
| A10 Rendimiento | ✔ | Cuerpo instanciado con aristas reescritas en sitio solo en cada paso; escenario en geometrías fusionadas; rebaja en 4 escalones verificada (`15-rebaja.png`). Los 55–60 fps con GPU los mide la persona (por software, 12 fps). |
| B1 Paleta cerrada | ~ | 0 % fuera de la paleta en las cuatro cámaras; mezclas de antialias con DPR 1: TERCERA 6,8 %, PRIMERA 3,7 %, LIBRE 11,3 % (> 10 %), GENERAL 9,8 %; con DPR 2, ≤ 5,9 %. |
| B2 Sin neón | ✔ | Solo materiales del kit y `MeshBasicMaterial` de la paleta; sin luces, `emissive`, niebla ni transparencias; `grep` de prohibidos vacío. |
| B3 Lectura en negro | ✔ | Cabeza oscura en cuña, cuerpo claro, cola en rampa; lo que resta oscuro sobre peana y lo que suma claro con sombra (`08-comidas-tercera.png`). |
| B4 HUD | ✔ | Mismos valores y posiciones que el 2D, negro sobre placa `#6e8677` (5,34:1); rosa en la paleta. |
| B5 Capa de televisor | ✔ | La de la cabina encima del canvas 3D; la escena no añade efecto CRT. |
| B6 Movimiento reducido | ✔ | Empieza en GENERAL, comidas quietas mirando al sur, sin anillo, caída ni tetraedros (`24-reducido-1.png`). |
| B7 Juego original | ✔ | Recinto, modelos y rosa propios; ningún modelo de un juego comercial. |
| B8 Portada y textos | ~ | `components/game-cover.tsx` y la ficha sin cambios; la ficha no anuncia la vista 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit`, `npx eslint lib components app` y `next build` limpios el 2026-12-02. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i culebra` vacío en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx`. |
| C3 Juego igual en 2D | ✔ | Semilla fija (40 partidas) y captura 2D; ASTEROIDES 2D sin errores. |
| C4 Verificación en navegador | ✔ | MCP de Playwright (WebGL por software) y `playwright-core` para el fallback; capturas y scripts en `.mcp-evidencias/spec18/`. |

## CRUCE (`cruce`)

Propuesta: `specs/skin-3d/cruce/` (spec-a y spec-b en Borrador, sin elegir; creada el 2026-12-07). El campo se vuelve un cruce que se recorre: muro de refugios con 5 puertas, río con troncos, balsas y losas, carretera con coches, camiones y motos. TERCERA y PRIMERA miran fijas al norte (teclas absolutas, sin `mapKey`) y la ayuda principal es un radar de carriles. Recomienda A, coste M. El juego está en la rama `spec-23-juego-cruce` (SPEC 23 Implementado, sin mergear).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | `ARCADE_SKINS_3D` (`lib/arcade/index.ts` l. 66–68) solo tiene `culebra`: `cruce` no tiene escena en `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ~ | VISTA 3D / V y MENÚ 3D / Q de la cabina (SPEC 16 y 17), verificados con CULEBRA y `?skin3d=prueba`; sin entrada en el registro el botón no aparece para CRUCE. |
| A3 Elección recordada | ~ | `av_view` y `av_camera` (`lib/view-preference.ts`); falta la escena. |
| A4 Fallback sin WebGL | ~ | El de `components/use-view-3d.ts`, verificado en CULEBRA; falta la escena. |
| A5 Carga diferida | ~ | Solo `import()` en el registro; falta la escena. |
| A6 Misma partida | ~ | `snapshot()` existe (`lib/arcade/cruce.ts` l. 79–103 y 540–598: jugadora, carriles, refugios, tiempo, nivel, reloj) pero no expone `score`, `lives`, `ended`, `cartel` ni `textos`, que la escena necesita para el HUD; el spec los añade como getters. |
| A7 Cámaras | ~ | Rig del kit con GENERAL, TERCERA, PRIMERA y vuelo; faltan las poses y ayudas de CRUCE (radar, indicadores huecos). |
| A8 Ranking en el mundo | ~ | Monumento del kit con el top por modalidad (SPEC 19); `game_modes` solo tiene `cruce/2d` (`supabase/migrations/20261206120000_juego_cruce.sql`): sin las filas 3D no se podría guardar una partida en 3D. |
| A9 Ciclo de vida | ~ | Pausa, ayuda, imán apagado en 3D, pantalla completa y liberación del kit verificados en CULEBRA; `pauseOnScreenChange: true` en CRUCE (l. 596). Falta la escena. |
| A10 Rendimiento | ~ | DPR ≤ 2 y rebaja del kit; los fps de CRUCE no se pueden medir sin escena. |
| B1 Paleta cerrada | ~ | El kit solo usa `PALETTE_3D`; sin escena del juego. |
| B2 Sin neón | ~ | Material por caras del kit; sin escena del juego. |
| B3 Lectura en negro | ✘ | Sin modelos todavía (los define el spec: oscuro mata, claro sostiene). |
| B4 HUD | ~ | Capa de HUD del kit; falta el HUD de CRUCE en 3D (barra de tiempo incluida). |
| B5 Capa de televisor | ~ | La de la cabina queda encima del canvas 3D (verificado en CULEBRA); sin escena. |
| B6 Movimiento reducido | ~ | Cámara inicial GENERAL y transiciones instantáneas del kit; faltan las animaciones de CRUCE. |
| B7 Juego original | ✘ | Sin escena del juego. |
| B8 Portada y textos | ✔ | Rama `cruce` de `components/game-cover.tsx` (l. 162) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | `npx tsc --noEmit` y `npx eslint lib components app` limpios el 2026-12-07 en la rama `spec-23-juego-cruce`. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -il cruce` en `engine.ts`, `play-screen.tsx`, `use-view-3d.ts` y `radial-menu.tsx` solo encuentra "cruceta" (comentarios del gamepad), ninguna referencia al juego. |
| C3 Juego igual en 2D | ✔ | CRUCE es nuevo (SPEC 23, Implementado y verificado en 2D, evidencias en `.mcp-evidencias/2026-12-07_00-00-15_spec-23/` y `2026-12-07_00-02-18_spec-23/`); la skin 3D aún no lo toca. |
| C4 Verificación en navegador | ~ | Mecanismo verificado con CULEBRA y la escena de prueba; falta la escena de CRUCE. |

## Pendientes

1. Elegir y aprobar una variante de CRUCE (`specs/skin-3d/cruce/`, recomienda A). Su implementación necesita que la rama `spec-23-juego-cruce` esté en `main` (o saldrá de ella) y aplica una migración de datos (3 filas en `game_modes`, sin cambio de esquema).
2. Medir los fps de CULEBRA 3D con GPU (`/juegos/culebra/jugar`, 1280 × 720, culebra larga, cada cámara) y decidir el tope de mezclas de antialias (la órbita LIBRE que daba 11,3 % se retiró en el SPEC 19).
3. Elegir y aprobar una variante de bloques, ladrillos y asteroides (por este orden de dificultad). Sus specs de carpeta son anteriores al SPEC 19 (aún nombran la órbita LIBRE y el ranking compartido) y piden extensiones del kit: `rig.shift` (asteroides); `CameraRigOptions.pose`, `libre.target`, opciones de `createStage` y umbral 0,34 (bloques); `unproject` fuera del campo (ladrillos). Al aprobar uno, cada juego necesitará también sus filas 3D en `game_modes`.
4. Cuando se añada PASILLOS (`specs/15-juego-pasillos.md`) a `ARCADE_GAMES`, escribir su spec 3D.
