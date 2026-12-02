# Skin 3D inmersiva: estado por juego

> Última auditoría: 2026-12-01 (skin-designer-3d) · Base: carpeta `specs/skin-3d/base/` en Borrador (sin promover) · Dirección inmersiva (espacio 3D low-poly, 4 cámaras, ranking en el mundo), propuestas rehechas el 2026-12-01

## Resumen

| Juego | Carpeta | Propuesta | Spec vivo | Opción 3D (A) | Marca (B) | Calidad (C) | Siguiente paso |
| ----- | ------- | --------- | --------- | ------------- | --------- | ----------- | -------------- |
| (base) | `specs/skin-3d/base/` | Sin elegir (spec único, coste L) | — | — | — | — | Añadir las extensiones que piden los juegos y aprobar `spec.md` |
| CULEBRA (`culebra`) | `specs/skin-3d/culebra/` | Sin elegir (recomienda A, coste M): recinto amurallado | — | ✘ 0/10 | ✘ 1/8 | ~ 3/4 | Aprobar A o B tras la base (primero en implementarse) |
| BLOQUES (`bloques`) | `specs/skin-3d/bloques/` | Sin elegir (recomienda A, coste M): torre en una plaza | — | ✘ 0/10 | ✘ 1/8 | ~ 3/4 | Aprobar tras la base (necesita 4 extensiones del kit) |
| ASTEROIDES (`asteroides`) | `specs/skin-3d/asteroides/` | Sin elegir (recomienda A, coste L): campo espacial con radar | — | ✘ 0/10 | ✘ 1/8 | ~ 3/4 | Aprobar tras la base (necesita `rig.shift`) |
| LADRILLOS (`ladrillos`) | `specs/skin-3d/ladrillos/` | Sin elegir (recomienda A, coste M): patio de una fortaleza | — | ✘ 0/10 | ✘ 1/8 | ~ 3/4 | Aprobar A o B tras la base |

Los criterios A son ahora 10 (se añadieron A7 cámaras y A8 ranking en el mundo); las tablas por juego de abajo son de la auditoría anterior y se rehacen en la próxima vuelta completa de `/skin-3d`.

Nada de la skin 3D está implementado todavía: `three` no está en `package.json`, `lib/arcade/index.ts` no tiene registro de escenas 3D (solo `ARCADE_GAMES`, l. 14, y `GAME_HELP`, l. 22) y la cabina no tiene botón de vista. Los criterios A salen ✘ con "falta implementar el spec base" (el spec base está en `specs/skin-3d/base/`, en `Borrador`). Los criterios B sobre la escena no se pueden cumplir sin escena; B8 (portada y ficha intactas) se cumple. La calidad del proyecto está bien hoy (`npx tsc --noEmit` y `npx eslint lib/arcade components/play-screen.tsx` limpios el 2026-12-01; `engine.ts` y `play-screen.tsx` no nombran ningún juego), pero C4 (verificación en navegador de la vista 3D) no se puede hacer.

## ASTEROIDES (`asteroides`)

Propuesta: `specs/skin-3d/asteroides/` (spec-a y spec-b en Borrador, sin elegir). Campo espacial con plano de vuelo a 48, franja de envoltura y radar de 8 sectores.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | Falta implementar el spec base: no existe `ARCADE_SKINS_3D` en `lib/arcade/index.ts` ni `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ✘ | `components/play-screen.tsx` l. 281–284 solo atiende P, F y H; no hay botón de vista. |
| A3 Elección recordada | ✘ | No existe la clave `av_view` (`grep` en `lib/`, `components/`, `app/`). |
| A4 Fallback sin WebGL | ✘ | Sin vista 3D no hay fallback (el 2D funciona siempre). |
| A5 Carga diferida | ✘ | `three` no está en `package.json`. |
| A6 Misma partida | ✘ | Sin vista 3D; el motor solo llama a `game.draw()` (`lib/arcade/engine.ts` l. 326). |
| A7 Ciclo de vida | ✘ | `destroy()` del motor (l. 342) no conoce ninguna vista; nada que liberar en WebGL. |
| A8 Rendimiento | ✘ | Sin escena 3D que medir. |
| B1 Paleta cerrada | ✘ | Sin escena 3D. (El 2D de `lib/arcade/asteroides.ts` usa solo `#000000`, `#2f3b34`, `#6e8677`.) |
| B2 Sin neón | ✘ | Sin escena 3D. |
| B3 Lectura en negro | ✘ | Sin escena 3D. |
| B4 HUD | ✘ | Sin HUD 3D. |
| B5 Capa de televisor | ✘ | Sin canvas 3D (la viñeta y las scanlines existen sobre el 2D, `play-screen.tsx`). |
| B6 Movimiento reducido | ✘ | Sin escena 3D. |
| B7 Juego original | ✘ | Sin escena 3D. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 57 (rama `asteroides`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | Limpios el 2026-12-01. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i "asteroides"` en `engine.ts` y `play-screen.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Sin cambios en `lib/arcade/asteroides.ts`. |
| C4 Verificación en navegador | ✘ | No hay vista 3D que verificar. |

## BLOQUES (`bloques`)

Propuesta: `specs/skin-3d/bloques/` (spec-a y spec-b en Borrador, sin elegir). El pozo como torre low-poly en una plaza; PLANO en el HUD como ayuda principal.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | Falta implementar el spec base: no existe `ARCADE_SKINS_3D` en `lib/arcade/index.ts` ni `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ✘ | `components/play-screen.tsx` l. 281–284 solo atiende P, F y H; no hay botón de vista. |
| A3 Elección recordada | ✘ | No existe la clave `av_view` (`grep` en `lib/`, `components/`, `app/`). |
| A4 Fallback sin WebGL | ✘ | Sin vista 3D no hay fallback (el 2D funciona siempre). |
| A5 Carga diferida | ✘ | `three` no está en `package.json`. |
| A6 Misma partida | ✘ | Sin vista 3D; el motor solo llama a `game.draw()` (`lib/arcade/engine.ts` l. 326). |
| A7 Ciclo de vida | ✘ | `destroy()` del motor (l. 342) no conoce ninguna vista; nada que liberar en WebGL. |
| A8 Rendimiento | ✘ | Sin escena 3D que medir. |
| B1 Paleta cerrada | ✘ | Sin escena 3D. (El 2D de `lib/arcade/bloques.ts` usa solo `#000000`, `#2f3b34`, `#6e8677`.) |
| B2 Sin neón | ✘ | Sin escena 3D. |
| B3 Lectura en negro | ✘ | Sin escena 3D. |
| B4 HUD | ✘ | Sin HUD 3D. |
| B5 Capa de televisor | ✘ | Sin canvas 3D (la viñeta y las scanlines existen sobre el 2D, `play-screen.tsx`). |
| B6 Movimiento reducido | ✘ | Sin escena 3D. |
| B7 Juego original | ✘ | Sin escena 3D. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 98 (rama `bloques`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | Limpios el 2026-12-01. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i "bloques"` en `engine.ts` y `play-screen.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Sin cambios en `lib/arcade/bloques.ts`. |
| C4 Verificación en navegador | ✘ | No hay vista 3D que verificar. |

## LADRILLOS (`ladrillos`)

Propuesta: `specs/skin-3d/ladrillos/` (spec-a y spec-b en Borrador, sin elegir). Patio de una fortaleza; la pala sigue al puntero con `unproject` (regla lineal en primera persona).

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | Falta implementar el spec base: no existe `ARCADE_SKINS_3D` en `lib/arcade/index.ts` ni `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ✘ | `components/play-screen.tsx` l. 281–284 solo atiende P, F y H; no hay botón de vista. |
| A3 Elección recordada | ✘ | No existe la clave `av_view` (`grep` en `lib/`, `components/`, `app/`). |
| A4 Fallback sin WebGL | ✘ | Sin vista 3D no hay fallback (el 2D funciona siempre). |
| A5 Carga diferida | ✘ | `three` no está en `package.json`. |
| A6 Misma partida | ✘ | Sin vista 3D; el motor solo llama a `game.draw()` (`lib/arcade/engine.ts` l. 326). |
| A7 Ciclo de vida | ✘ | `destroy()` del motor (l. 342) no conoce ninguna vista; nada que liberar en WebGL. LADRILLOS no monta el imán (`usesPointer`). |
| A8 Rendimiento | ✘ | Sin escena 3D que medir. |
| B1 Paleta cerrada | ✘ | Sin escena 3D. (El 2D de `lib/arcade/ladrillos.ts` usa solo `#000000`, `#2f3b34`, `#6e8677`.) |
| B2 Sin neón | ✘ | Sin escena 3D. |
| B3 Lectura en negro | ✘ | Sin escena 3D. |
| B4 HUD | ✘ | Sin HUD 3D. |
| B5 Capa de televisor | ✘ | Sin canvas 3D (la viñeta y las scanlines existen sobre el 2D, `play-screen.tsx`). |
| B6 Movimiento reducido | ✘ | Sin escena 3D. |
| B7 Juego original | ✘ | Sin escena 3D. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 123 (rama `ladrillos`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | Limpios el 2026-12-01. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i "ladrillos"` en `engine.ts` y `play-screen.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Sin cambios en `lib/arcade/ladrillos.ts`. |
| C4 Verificación en navegador | ✘ | No hay vista 3D que verificar. |

## CULEBRA (`culebra`)

Propuesta: `specs/skin-3d/culebra/` (spec-a y spec-b en Borrador, sin elegir). Recinto amurallado; teclas absolutas con rosa de teclas en el HUD. El más sencillo: primero en pasar a 3D.

| Criterio | Estado | Evidencia |
| --- | --- | --- |
| A1 Renderizador 3D registrado | ✘ | Falta implementar el spec base: no existe `ARCADE_SKINS_3D` en `lib/arcade/index.ts` ni `lib/arcade/3d/`. |
| A2 Cambio de vista (botón y tecla) | ✘ | `components/play-screen.tsx` l. 281–284 solo atiende P, F y H; no hay botón de vista. |
| A3 Elección recordada | ✘ | No existe la clave `av_view` (`grep` en `lib/`, `components/`, `app/`). |
| A4 Fallback sin WebGL | ✘ | Sin vista 3D no hay fallback (el 2D funciona siempre). |
| A5 Carga diferida | ✘ | `three` no está en `package.json`. |
| A6 Misma partida | ✘ | Sin vista 3D; el motor solo llama a `game.draw()` (`lib/arcade/engine.ts` l. 326). |
| A7 Ciclo de vida | ✘ | `destroy()` del motor (l. 342) no conoce ninguna vista; nada que liberar en WebGL. |
| A8 Rendimiento | ✘ | Sin escena 3D que medir. |
| B1 Paleta cerrada | ✘ | Sin escena 3D. (El 2D de `lib/arcade/culebra.ts` usa solo `#000000`, `#2f3b34`, `#6e8677`.) |
| B2 Sin neón | ✘ | Sin escena 3D. |
| B3 Lectura en negro | ✘ | Sin escena 3D. |
| B4 HUD | ✘ | Sin HUD 3D. |
| B5 Capa de televisor | ✘ | Sin canvas 3D (la viñeta y las scanlines existen sobre el 2D, `play-screen.tsx`). |
| B6 Movimiento reducido | ✘ | Sin escena 3D. |
| B7 Juego original | ✘ | Sin escena 3D. |
| B8 Portada y textos | ✔ | `components/game-cover.tsx` l. 134 (rama `culebra`) sin cambios; la ficha no anuncia 3D. |
| C1 tsc y eslint | ✔ | Limpios el 2026-12-01. |
| C2 Sin nombres de juego en motor y cabina | ✔ | `grep -i "culebra"` en `engine.ts` y `play-screen.tsx` no devuelve nada. |
| C3 Juego igual en 2D | ✔ | Sin cambios en `lib/arcade/culebra.ts`. |
| C4 Verificación en navegador | ✘ | No hay vista 3D que verificar. |

## Pendientes

1. Añadir al spec base (`specs/skin-3d/base/spec.md`) lo que piden los specs de juego en sus preguntas abiertas, todo genérico y opcional:
   - ASTEROIDES: `rig.shift(dx, dy)` para mover la cámara sin transición al envolver.
   - BLOQUES: `CameraRigOptions.pose` (`fovDeg`, `shiftX` / `setViewOffset`), `CameraRigOptions.libre.target`, `createStage(field, { fieldFloor, lowWall, center })` y `anchor` del monumento en unidades de escena; umbral del material por caras 0,34 en vez de 0,35 (evita parpadeo en caras alineadas con los ejes, afecta a todos).
   - CULEBRA: `pitchDeg` y `ahead` opcionales en la cámara de primera persona; opción `hollow` en `createOffscreenMarkers` (solo B).
   - LADRILLOS: `rig.unproject` que acepte puntos fuera del campo (la escena tiene el suyo mientras tanto).
2. La persona revisa `specs/skin-3d/base/propuesta.md` y aprueba `spec.md` a mano. Sin él no se implementa ningún juego.
3. `/skin-3d` la promueve a `specs/NN-skin-3d-base.md` y la implementa en su rama.
4. Elegir y aprobar una variante de `specs/skin-3d/culebra/` (primer juego); `/skin-3d` la promueve e implementa.
5. Lo mismo con bloques, asteroides y ladrillos.
6. Decidir la equidad del ranking 2D/3D (recomendación del spec base: columna `view` en `scores`); mientras tanto se comparte ranking y el esquema no cambia.
7. Cuando se añada PASILLOS (`specs/15-juego-pasillos.md`, Borrador) a `ARCADE_GAMES`, escribir su spec 3D.
